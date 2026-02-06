# Claude API Proxy - Implementation Plan

## Goal

Route Claude API requests based on model selection:
- `sonnet` → Z.ai (GLM) - cheap, swap API key
- `opus`, `haiku` → Anthropic - passthrough, preserve original API key

**Enforcement at network layer.** Claude cannot bypass this.

---

## Architecture

```
Claude Code (ANTHROPIC_BASE_URL=http://localhost:3001)
    │
    │  x-api-key: sk-ant-xxx (original)
    ▼
┌──────────────────────────────────────────────────────┐
│                   claude-proxy                        │
│                                                      │
│  POST /v1/messages                                   │
│    ├─ Parse body.model                               │
│    ├─ if model contains "sonnet"                     │
│    │     → forward to https://api.z.ai/api/anthropic │
│    │     → SWAP x-api-key to ZAI_API_KEY             │
│    └─ else                                           │
│          → forward to https://api.anthropic.com      │
│          → PRESERVE original x-api-key               │
│                                                      │
│  Log: request, response, tokens, latency             │
│                                                      │
│  GET /ui → Dashboard with charts                     │
└──────────────────────────────────────────────────────┘
    │
    ▼
  GLM (via Z.ai) or Anthropic
```

---

## Tech Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Runtime | Node.js + TypeScript | Matches existing ecosystem |
| HTTP Server | Fastify | Fast, streaming support, familiar |
| HTTP Client | undici | Native fetch, streaming support |
| Config | dotenv | Simple env var management |
| Logging | pino + JSONL file | Structured logs, easy to query |
| UI | Static HTML + Chart.js | Simple, no build step |

---

## File Structure

```
claude-proxy/
├── src/
│   ├── index.ts          # Entry point, server setup
│   ├── proxy.ts          # Core proxy logic
│   ├── router.ts         # Model → backend routing decisions
│   ├── config.ts         # Environment configuration
│   ├── logger.ts         # Console + file logging
│   ├── metrics.ts        # Token tracking, aggregation
│   ├── ui.ts             # Dashboard route handler
│   └── stats.ts          # CLI to view stats
├── public/
│   ├── index.html        # Dashboard UI
│   └── chart.js          # Chart rendering logic
├── logs/                 # JSONL request logs (gitignored)
│   └── requests.jsonl
├── package.json
├── tsconfig.json
├── .env.example
├── .env                  # (gitignored)
└── README.md
```

---

## Implementation Steps

### Phase 1: MVP

- [ ] **1.1** Project setup (package.json, tsconfig, dependencies)
- [ ] **1.2** Config module - load env vars, validate required keys
- [ ] **1.3** Router module - model → backend + API key logic
      - sonnet → Z.ai URL + ZAI_API_KEY
      - others → Anthropic URL + original API key (passthrough)
- [ ] **1.4** Proxy module - forward requests, handle streaming
- [ ] **1.5** Logging module - JSONL file with full request/response tracking
- [ ] **1.6** Token extraction - parse usage from streaming responses
- [ ] **1.7** Server entry point - Fastify setup, /v1/messages route
- [ ] **1.8** Stats CLI - `pnpm stats` to view aggregated token data
- [ ] **1.9** Manual testing with curl

### Phase 2: Dashboard UI

- [ ] **2.1** Metrics aggregation - daily/weekly token breakdown
- [ ] **2.2** Dashboard HTML + Chart.js
- [ ] **2.3** API endpoints for chart data (/api/stats/daily, /api/stats/weekly)
- [ ] **2.4** Configurable week boundary (default: Thursday 22:00)

### Phase 3: Production & Integration

- [ ] **3.1** Error handling - upstream failures, timeouts
- [ ] **3.2** Health check endpoint - /health
- [ ] **3.3** Create launch script (or add to ecosystem.config.cjs)
- [ ] **3.4** Update Claude Code config to use proxy
- [ ] **3.5** End-to-end testing with Claude Code
- [ ] **3.6** Documentation

---

## Configuration

### Environment Variables

```bash
# .env.example

# Server
PORT=3001
HOST=127.0.0.1

# Z.ai (GLM backend) - only need this key
ZAI_API_KEY=zai-...
ZAI_BASE_URL=https://api.z.ai/api/anthropic

# Anthropic (passthrough) - uses original key from request
ANTHROPIC_BASE_URL=https://api.anthropic.com

# Logging
LOG_DIR=./logs
LOG_LEVEL=info

# Week boundary for stats (day 0-6 where 0=Sunday, hour 0-23)
WEEK_START_DAY=4
WEEK_START_HOUR=22
```

### Claude Code Setup

```bash
# In shell profile or before running claude
export ANTHROPIC_BASE_URL=http://localhost:3001
```

---

## Key Implementation Details

### API Key Handling

```typescript
type Backend = {
  url: string;
  apiKey: string | 'passthrough';  // 'passthrough' = use original
  name: 'anthropic' | 'zai';
};

function getBackend(model: string, originalApiKey: string): Backend {
  const modelLower = model.toLowerCase();

  if (modelLower.includes('sonnet')) {
    return {
      url: config.ZAI_BASE_URL,
      apiKey: config.ZAI_API_KEY,  // Swap key
      name: 'zai',
    };
  }

  // Default: passthrough to Anthropic with original key
  return {
    url: config.ANTHROPIC_BASE_URL,
    apiKey: originalApiKey,  // Preserve original
    name: 'anthropic',
  };
}
```

### Streaming + Token Extraction

Claude API returns token usage in the final `message_delta` event:

```
event: message_delta
data: {"type":"message_delta","usage":{"output_tokens":47}}

event: message_stop
data: {"type":"message_stop"}
```

The proxy must:
1. Stream chunks to client in real-time
2. Buffer chunks internally to extract usage data
3. Log complete request after stream ends

```typescript
let usage = { input_tokens: 0, output_tokens: 0 };

for await (const chunk of upstreamResponse.body) {
  // Forward immediately
  reply.raw.write(chunk);

  // Also parse for usage (non-blocking)
  const text = chunk.toString();
  if (text.includes('"usage"')) {
    const match = text.match(/"input_tokens":(\d+)/);
    if (match) usage.input_tokens = parseInt(match[1]);
    const match2 = text.match(/"output_tokens":(\d+)/);
    if (match2) usage.output_tokens = parseInt(match2[1]);
  }
}

// Log after stream complete
logRequest({ model, backend, usage, latencyMs, timestamp });
```

### Request Log Format (JSONL)

```jsonl
{"ts":"2026-02-06T20:15:30.123Z","model":"claude-opus-4-5-20251101","backend":"anthropic","input_tokens":1523,"output_tokens":847,"latency_ms":3420}
{"ts":"2026-02-06T20:15:45.456Z","model":"claude-sonnet-4-20250514","backend":"zai","input_tokens":892,"output_tokens":1204,"latency_ms":1890}
```

### Week Boundary Calculation

Week starts Thursday 22:00 (configurable):

```typescript
function getWeekStart(date: Date, startDay: number, startHour: number): Date {
  const d = new Date(date);
  const currentDay = d.getDay();
  const currentHour = d.getHours();

  // Days since week start
  let daysDiff = currentDay - startDay;
  if (daysDiff < 0) daysDiff += 7;
  if (daysDiff === 0 && currentHour < startHour) daysDiff = 7;

  d.setDate(d.getDate() - daysDiff);
  d.setHours(startHour, 0, 0, 0);
  return d;
}

// Example: Thursday 22:00
// WEEK_START_DAY=4 (Thursday, where Sunday=0)
// WEEK_START_HOUR=22
```

---

## Dashboard UI

### Routes

| Route | Purpose |
|-------|---------|
| `GET /ui` | Dashboard HTML |
| `GET /api/stats/daily` | Daily token breakdown (last 14 days) |
| `GET /api/stats/weekly` | Weekly token breakdown (last 8 weeks) |
| `GET /api/stats/summary` | Current day/week totals |

### Charts

1. **Daily Bar Chart** - Stacked bars showing input/output tokens by backend
2. **Weekly Bar Chart** - Same, aggregated by week (Thursday-Wednesday)
3. **Backend Pie Chart** - Token distribution by backend

### UI Wireframe

```
┌─────────────────────────────────────────────────────────────┐
│  Claude Proxy Dashboard                    [Refresh]        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Today                    This Week (Thu 22:00 - Wed 21:59) │
│  ┌─────────────────┐      ┌─────────────────┐               │
│  │ Requests: 47    │      │ Requests: 312   │               │
│  │ Input: 124K     │      │ Input: 1.2M     │               │
│  │ Output: 89K     │      │ Output: 534K    │               │
│  └─────────────────┘      └─────────────────┘               │
│                                                             │
│  Daily Tokens (Last 14 Days)                                │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  ████                                               │    │
│  │  ████  ██                                           │    │
│  │  ████  ████  ██                                     │    │
│  │  ████  ████  ████  ████  ...                        │    │
│  └─────────────────────────────────────────────────────┘    │
│  [■ anthropic] [■ zai]                                      │
│                                                             │
│  Weekly Tokens (Last 8 Weeks)                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  ████████                                           │    │
│  │  ████████  ████████                                 │    │
│  │  ████████  ████████  ████████  ...                  │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  Backend Distribution                                       │
│  ┌───────────┐                                              │
│  │   ██████  │  anthropic: 35%                              │
│  │ ██████████│  zai: 65%                                    │
│  └───────────┘                                              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Request Flow

1. Receive POST /v1/messages
2. Extract original `x-api-key` header
3. Parse JSON body to get `model`
4. Determine backend:
   - sonnet → Z.ai URL, swap to ZAI_API_KEY
   - others → Anthropic URL, keep original key
5. Forward request with appropriate headers
6. Stream response back to client
7. Extract token usage from stream
8. Write log entry to JSONL file

---

## Testing Strategy

### Manual Testing

```bash
# Start proxy
pnpm dev

# Test sonnet → Z.ai (key swapped)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-original-key" \
  -H "content-type: application/json" \
  -d '{"model": "claude-sonnet-4-20250514", "max_tokens": 100, "messages": [{"role": "user", "content": "Say hello"}]}'
# → Should route to Z.ai with ZAI_API_KEY

# Test opus → Anthropic (key preserved)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-original-key" \
  -H "content-type: application/json" \
  -d '{"model": "claude-opus-4-5-20251101", "max_tokens": 100, "messages": [{"role": "user", "content": "Say hello"}]}'
# → Should route to Anthropic with sk-ant-original-key

# Check logs
tail -f logs/requests.jsonl

# View stats CLI
pnpm stats

# Open dashboard
open http://localhost:3001/ui
```

---

## MVP Success Criteria

1. **Routing works** - sonnet → Z.ai, others → Anthropic
2. **Key handling correct** - Z.ai gets ZAI_KEY, Anthropic gets original
3. **Streaming works** - No buffering delays
4. **Logging works** - Every request logged to JSONL with tokens
5. **Stats CLI works** - Can see aggregated usage
6. **Dashboard works** - Charts show daily/weekly breakdown
7. **Transparent** - Claude Code works normally

---

## MVP Scope Summary

| Feature | Included | Notes |
|---------|----------|-------|
| Model-based routing | ✅ | Core feature |
| API key swap (Z.ai only) | ✅ | Passthrough for Anthropic |
| Streaming support | ✅ | SSE passthrough |
| Request/response logging | ✅ | JSONL with tokens + latency |
| Token extraction | ✅ | From stream events |
| Stats CLI | ✅ | Aggregated view |
| Dashboard UI | ✅ | Charts with daily/weekly breakdown |
| Configurable week start | ✅ | Default: Thursday 22:00 |
| Error handling | ⚠️ | Basic (log + forward error) |

