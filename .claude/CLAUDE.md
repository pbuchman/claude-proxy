# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Status: ✅ Implementation Complete**

An API proxy that intercepts Claude API requests and intelligently routes them to different backends based on model selection:
- **Sonnet models** → Z.ai (GLM) backend with API key swap (cost optimization)
- **Opus/Haiku models** → Anthropic API with original key passthrough

The proxy is transparent to Claude Code - it simply points `ANTHROPIC_BASE_URL` to `http://localhost:3001` and the proxy handles routing, key management, streaming, and metrics collection.

**Implemented features:**
- ✅ Smart routing (Sonnet → Z.ai, Opus/Haiku → Anthropic)
- ✅ Real-time SSE streaming with token extraction
- ✅ JSONL request logging
- ✅ Analytics dashboard with Chart.js
- ✅ CLI stats viewer
- ✅ Custom week boundary calculations
- ✅ Comprehensive error handling
- ✅ Test suite (`./test-proxy.sh`)

## Development Commands

```bash
# Development with hot reload
pnpm dev

# Type checking
pnpm typecheck

# Build for production
pnpm build

# Run production build
pnpm start

# View usage statistics (CLI)
pnpm stats
```

## Architecture

### Core Routing Logic

The routing decision happens in the `router` module based on model string matching:
- If `model.toLowerCase().includes('sonnet')` → route to Z.ai backend, swap to `ZAI_API_KEY`
- Otherwise → route to Anthropic, preserve original `x-api-key` from request header

This is the **passthrough pattern**: Z.ai gets a swapped key, Anthropic gets the original key untouched.

### Streaming + Token Extraction

Claude API responses are Server-Sent Events (SSE). The proxy must:
1. Forward chunks to client in real-time (no buffering delay)
2. Internally parse chunks to extract token usage from `message_delta` events
3. Log complete request metadata after stream ends

Token usage appears in the final `message_delta` event:
```
event: message_delta
data: {"type":"message_delta","usage":{"output_tokens":47}}
```

The `proxy` module handles this dual forwarding/parsing concern.

### Request Logging

All requests are logged to `logs/requests.jsonl` in JSONL format with:
- Timestamp, model, backend (anthropic/zai)
- Input/output token counts
- Latency in milliseconds

The `logger` module handles structured logging to both console (pino) and file.

### Metrics & Dashboard

The `metrics` module aggregates JSONL logs into:
- Daily token counts (last 14 days)
- Weekly token counts (last 8 weeks, custom week boundary)
- Backend distribution

Week boundary is configurable (default: Thursday 22:00) via `WEEK_START_DAY` and `WEEK_START_HOUR` env vars.

The `ui` module serves:
- `GET /ui` - Dashboard HTML
- `GET /api/stats/daily` - Daily breakdown
- `GET /api/stats/weekly` - Weekly breakdown
- `GET /api/stats/summary` - Current totals

## Environment Configuration

Copy `.env.example` to `.env` and configure:

```bash
# Server
PORT=3001                  # Proxy listens here
HOST=127.0.0.1

# Z.ai (only need this key - for Sonnet routing)
ZAI_API_KEY=zai-...
ZAI_BASE_URL=https://api.z.ai/api/anthropic

# Anthropic (passthrough - uses original key from request)
ANTHROPIC_BASE_URL=https://api.anthropic.com

# Logging
LOG_DIR=./logs
LOG_LEVEL=info

# Week boundary (Thursday 22:00)
WEEK_START_DAY=4
WEEK_START_HOUR=22
```

**Critical**: The proxy only needs `ZAI_API_KEY`. Anthropic requests use the original key from the `x-api-key` header.

## Integration with Claude Code

Set this in shell profile:
```bash
export ANTHROPIC_BASE_URL=http://localhost:3001
```

Claude Code will then route all requests through the proxy transparently.

## Module Responsibilities

| Module | Purpose |
|--------|---------|
| `index.ts` | Fastify server setup, route registration |
| `config.ts` | Environment variable loading and validation |
| `router.ts` | Model → backend routing decision logic |
| `proxy.ts` | HTTP forwarding, streaming, token extraction |
| `logger.ts` | Structured logging (console + JSONL file) |
| `metrics.ts` | Log aggregation, week boundary calculations |
| `ui.ts` | Dashboard route handlers, static HTML serving |
| `stats.ts` | CLI for viewing usage statistics |

## Testing the Proxy

```bash
# Start proxy
pnpm dev

# Test Sonnet routing (should use Z.ai + ZAI_API_KEY)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{"model":"claude-sonnet-4-20250514","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}'

# Test Opus routing (should use Anthropic + original key)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{"model":"claude-opus-4-5-20251101","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}'

# Check logs
tail -f logs/requests.jsonl

# View CLI stats
pnpm stats

# Open dashboard
open http://localhost:3001/ui
```

## Key Implementation Patterns

### API Key Handling
Never log or expose API keys. The `router` returns either a swapped key (for Z.ai) or the string `'passthrough'` to signal using the original key.

### Error Handling
Upstream errors (timeout, 429, 500, etc.) should be logged and forwarded to the client as-is. The proxy is transparent - it doesn't retry or transform errors.

### Week Boundary Logic
Week starts Thursday 22:00 by default. The `getWeekStart()` function in `metrics.ts` handles the date math to determine which week a timestamp belongs to.
