# Claude API Proxy

An intelligent API proxy that routes Claude requests to different backends based on model selection, with comprehensive
usage tracking and analytics.

## Features

- **Smart Routing**: Automatically routes Sonnet models to Z.ai (cost optimization) and Opus/Haiku to Anthropic (full
  features)
- **Transparent Operation**: Works seamlessly with Claude Code - just set `ANTHROPIC_BASE_URL`
- **Real-time Streaming**: SSE streaming with zero latency overhead
- **Token Tracking**: Automatic extraction and logging of token usage
- **Analytics Dashboard**: Beautiful web UI with charts powered by Chart.js
- **CLI Stats**: Quick terminal-based statistics viewer
- **Custom Week Boundaries**: Configurable week start (default: Thursday 22:00)

## Quick Start

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env and set ZAI_API_KEY
   ```

3. **Start the proxy:**
   ```bash
   pnpm dev
   ```

4. **Configure Claude Code:**
   ```bash
   export ANTHROPIC_BASE_URL=http://localhost:3001
   ```

5. **View dashboard:**
   ```bash
   open http://localhost:3001/ui
   ```

## Architecture

### Routing Logic

```typescript
if (model.toLowerCase().includes('sonnet')) {
    // Route to Z.ai with ZAI_API_KEY
} else {
    // Route to Anthropic with original x-api-key
}
```

### Streaming + Token Extraction

The proxy implements a dual-purpose pattern:

1. Forward SSE chunks to client immediately (no buffering)
2. Parse chunks in parallel to extract token usage from `message_delta` events
3. Log complete metrics after stream ends

### Request Logging

All requests are logged to `logs/requests.jsonl` in JSONL format:

```json
{
  "ts": "2026-02-06T21:30:00.000Z",
  "model": "claude-sonnet-4-20250514",
  "backend": "zai",
  "input_tokens": 1250,
  "output_tokens": 890,
  "latency_ms": 3421,
  "status": "success"
}
```

## Configuration

Edit `.env` to configure:

```bash
# Server
PORT=3001
HOST=127.0.0.1

# Z.ai (for Sonnet routing)
ZAI_API_KEY=zai-...
ZAI_BASE_URL=https://api.z.ai/api/anthropic

# Anthropic (passthrough)
ANTHROPIC_BASE_URL=https://api.anthropic.com

# Logging
LOG_DIR=./logs
LOG_LEVEL=info

# Week boundary (Thursday 22:00)
WEEK_START_DAY=4
WEEK_START_HOUR=22
```

## Commands

| Command      | Description           |
|--------------|-----------------------|
| `pnpm dev`   | Start with hot reload |
| `pnpm build` | Build TypeScript      |
| `pnpm start` | Run production build  |
| `pnpm stats` | View CLI statistics   |

## API Endpoints

| Method | Path                              | Description               |
|--------|-----------------------------------|---------------------------|
| POST   | `/v1/messages`                    | Claude API proxy endpoint |
| GET    | `/health`                         | Health check              |
| GET    | `/ui`                             | Analytics dashboard       |
| GET    | `/api/stats/summary`              | Current day/week totals   |
| GET    | `/api/stats/daily?days=14`        | Daily breakdown           |
| GET    | `/api/stats/weekly?weeks=8`       | Weekly breakdown          |
| GET    | `/api/stats/backend-distribution` | Token % by backend        |

## Dashboard

The dashboard provides:

- **Summary Cards**: Today, this week, and total request counts
- **Daily Chart**: Stacked bar chart showing last 14 days
- **Weekly Chart**: Stacked bar chart showing last 8 weeks
- **Distribution Pie**: Backend usage breakdown for current week
- **Auto-refresh**: Updates every 30 seconds

Access at: `http://localhost:3001/ui`

## Week Boundary Logic

Week starts Thursday 22:00 by default. The algorithm finds the most recent Thursday 22:00 that occurred before or at the
given timestamp.

Configure via:

- `WEEK_START_DAY`: 0-6 (Sunday=0, Thursday=4)
- `WEEK_START_HOUR`: 0-23

## Testing

### Manual Testing with curl

Test Sonnet routing (should use Z.ai):

```bash
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{"model":"claude-sonnet-4-20250514","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}'
```

Test Opus routing (should use Anthropic):

```bash
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{"model":"claude-opus-4-5-20251101","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}'
```

Check logs:

```bash
tail -f logs/requests.jsonl
```

### Testing with Claude Code

1. Set environment variable:
   ```bash
   export ANTHROPIC_BASE_URL=http://localhost:3001
   ```

2. Use Claude Code normally - all requests flow through proxy

3. View metrics:
   ```bash
   pnpm stats
   # or
   open http://localhost:3001/ui
   ```

## Module Structure

| Module       | Purpose                                       |
|--------------|-----------------------------------------------|
| `config.ts`  | Environment variable loading and validation   |
| `router.ts`  | Model → backend routing decision logic        |
| `logger.ts`  | Structured logging (console + JSONL file)     |
| `proxy.ts`   | HTTP forwarding, streaming, token extraction  |
| `index.ts`   | Fastify server setup, route registration      |
| `metrics.ts` | Log aggregation, week boundary calculations   |
| `stats.ts`   | CLI for viewing usage statistics              |
| `ui.ts`      | Dashboard route handlers, static HTML serving |

## Error Handling

The proxy handles:

- **Missing API key**: Returns 401 Unauthorized
- **Invalid request**: Returns 400 Bad Request
- **Upstream connection failure**: Returns 502 Bad Gateway
- **Timeout (30s)**: Returns 504 Gateway Timeout
- **Upstream errors**: Forwarded transparently with original status code

## Security

- API keys are never logged or exposed
- Z.ai key stored in `.env` file (gitignored)
- Anthropic key passed through from request header (not stored)
- Proxy binds to `127.0.0.1` by default (localhost only)

## Performance

- Zero latency overhead for streaming
- In-memory log parsing (fast for MVP)
- Efficient JSONL format for logs
- Minimal dependencies (Fastify + Chart.js)

## Future Enhancements

Potential improvements:

1. **Pre-aggregated summaries**: Daily rollups for large log files
2. **Streaming log parser**: Handle multi-GB log files efficiently
3. **Cost calculations**: Estimate savings from Z.ai routing
4. **Rate limiting**: Optional per-backend rate limits
5. **Health monitoring**: Track backend availability
6. **Export data**: CSV/JSON export for external analysis

## License

MIT
