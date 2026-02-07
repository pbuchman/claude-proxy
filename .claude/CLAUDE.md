# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Status: ✅ Implementation Complete**

An API proxy that intercepts Claude API requests and intelligently routes them to different backends based on model
selection:

- **Sonnet models** → Z.ai (GLM-4.7) backend with API key swap (cost optimization)
- **Haiku models** → Z.ai (GLM-4.5-Air) backend with model remapping + API key swap
- **Opus models** → Anthropic API with original key passthrough

The proxy is transparent to Claude Code - it simply points `ANTHROPIC_BASE_URL` to `http://localhost:3001` and the proxy
handles routing, key management, model remapping, streaming, and metrics collection.

**Implemented features:**

- ✅ Smart routing (Sonnet/Haiku → Z.ai, Opus → Anthropic)
- ✅ Model remapping (Haiku → GLM-4.5-Air)
- ✅ Thinking block stripping (prevents cross-backend signature errors)
- ✅ Real-time SSE streaming with token extraction
- ✅ JSONL usage logging (tokens + cache metrics only, no secrets)
- ✅ Analytics dashboard with Chart.js
- ✅ CLI stats viewer
- ✅ Custom week boundary calculations
- ✅ Comprehensive error handling
- ✅ Test suite (`pnpm test`)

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

# Run tests
pnpm test

# View usage statistics (CLI)
pnpm stats
```

## Architecture

### Core Routing Logic

The routing decision happens in the `router` module based on model string matching:

- If `model.toLowerCase().includes('sonnet')` → route to Z.ai, swap to `ZAI_API_KEY`
- If `model.toLowerCase().includes('haiku')` → route to Z.ai, swap to `ZAI_API_KEY`, remap model to `GLM-4.5-Air`
- Otherwise → route to Anthropic, preserve original `x-api-key` from request header

The router returns a `Backend` object with an optional `targetModel` field. When set, the proxy rewrites the request
body's `model` field before forwarding.

### Thinking Block Stripping

When switching between backends (e.g. Sonnet/Z.ai → Opus/Anthropic), thinking blocks in conversation history carry
cryptographic signatures that are only valid for the originating backend. The proxy strips all `thinking` blocks from
assistant messages before forwarding to prevent `400 Invalid signature` errors.

### Streaming + Token Extraction

Claude API responses are Server-Sent Events (SSE). The proxy must:

1. Forward chunks to client in real-time (no buffering delay)
2. Internally parse chunks to extract token usage
3. Log usage metrics after stream ends

Token usage location differs by backend:

- **Anthropic**: `input_tokens` + cache tokens in `message_start.message.usage`, `output_tokens` in
  `message_delta.usage`
- **Z.ai**: All tokens in `message_delta.usage` (`message_start` contains zeros)

The parser merges both `data.message.usage` and `data.usage` from every event, taking the latest non-zero value.
Non-streaming responses are also parsed for usage.

### Request Logging

Logging is split between file and console:

**JSONL file** (`logs/requests.jsonl`) — usage data only:

- `ts`, `model`, `backend`, `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`,
  `status`

**Console** (pino) — full operational context:

- Model, backend, tokens, cache read, latency, prompt snippet, API key (Anthropic only)

API keys are never written to the JSONL file. For Z.ai requests, API keys are not logged to console either (since the
client's key is not used).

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

# Z.ai (for Sonnet + Haiku routing)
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

| Module       | Purpose                                                                |
|--------------|------------------------------------------------------------------------|
| `index.ts`   | Fastify server setup, route registration                               |
| `config.ts`  | Environment variable loading and validation                            |
| `router.ts`  | Model → backend routing + model remapping logic                        |
| `proxy.ts`   | HTTP forwarding, streaming, token extraction, thinking block stripping |
| `logger.ts`  | Console logging (pino) + JSONL usage file                              |
| `metrics.ts` | Log aggregation, week boundary calculations                            |
| `ui.ts`      | Dashboard route handlers, static HTML serving                          |
| `stats.ts`   | CLI for viewing usage statistics                                       |

## Testing the Proxy

```bash
# Start proxy
pnpm dev

# Test Sonnet routing (should use Z.ai + ZAI_API_KEY)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{"model":"claude-sonnet-4-5","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}'

# Test Haiku routing (should use Z.ai + ZAI_API_KEY, model remapped to GLM-4.5-Air)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{"model":"claude-haiku-4-5","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}'

# Test Opus routing (should use Anthropic + original key)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{"model":"claude-opus-4-6","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}'

# Run test suite
pnpm test

# Check logs
tail -f logs/requests.jsonl

# View CLI stats
pnpm stats

# Open dashboard
open http://localhost:3001/ui
```

## Key Implementation Patterns

### API Key Handling

Never log or expose API keys to file. The `router` returns a swapped key (for Z.ai) or passes through the original key (
for Anthropic). API keys are only shown in console output for Anthropic requests (masked).

### Error Handling

Upstream errors (timeout, 429, 500, etc.) should be logged and forwarded to the client as-is. The proxy is transparent -
it doesn't retry or transform errors.

### Week Boundary Logic

Week starts Thursday 22:00 by default. The `getWeekStart()` function in `metrics.ts` handles the date math to determine
which week a timestamp belongs to.
