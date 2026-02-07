# claude-proxy

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node: >=20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)

**Stop hitting Claude rate limits.** Smart proxy that routes requests between Claude API (Sonnet/Opus/Haiku) and Z.ai (GLM-4.7) based on model selection. Use cheap Z.ai for coding, preserve your Claude credits for complex reasoning.

## The Problem

You're managing multiple AI subscriptions:

- ✅ **Claude Max/x2** - Limited usage, you WILL hit rate limits
- ✅ **Claude Code** - Burns through API credits on every request
- ✅ **Z.ai subscription** - Cheaper, GLM-4.7 is good enough for most coding tasks

**But switching between them manually is painful.** You waste premium Claude credits on routine refactoring, then hit rate limits when you need Sonnet for architecture decisions.

## The Solution

This proxy routes based on model name - **you decide** which subscription handles which task:

```typescript
// In Claude Code, just change the model:
"claude-sonnet-4"  → Routes to Z.ai (GLM-4.7, cheap, good for coding)
"claude-opus-4"    → Routes to Anthropic (premium, complex reasoning)
"claude-haiku-4"   → Routes to Anthropic (fast, reliable)
```

**One endpoint. Multiple subscriptions. Zero manual switching.**

## Why This Matters

**Scenario: Heavy coding session**

❌ **Without proxy:**
- Write CRUD code: Claude Sonnet → expensive credit
- Refactor functions: Claude Sonnet → expensive credit
- Debug TypeScript: Claude Sonnet → expensive credit
- Design architecture: Claude Sonnet → expensive credit
- **Result:** Hit rate limit by Tuesday, can't work rest of week

✅ **With proxy:**
- Write CRUD code: Z.ai GLM-4.7 → cheap, preserved credits
- Refactor functions: Z.ai GLM-4.7 → cheap, preserved credits
- Debug TypeScript: Z.ai GLM-4.7 → cheap, preserved credits
- Design architecture: Claude Sonnet → premium, worth it
- **Result:** 83% of Claude credits preserved, never hit limits

**You're not replacing Claude - you're using it strategically.**

## Features

- **Subscription multiplexer**: Seamlessly use Claude + Z.ai subscriptions
- **Rate limit management**: Preserve Claude credits for when you actually need them
- **Smart routing**: GLM-4.7 for coding, Sonnet for reasoning, Opus for critical tasks
- **Real-time analytics**: Dashboard showing which subscription handles what
- **Token tracking**: See exactly where your usage goes
- **Zero friction**: Just change model names - no code changes

## When to Use Which Model?

| Task | Complexity | Route To | Why |
|------|-----------|----------|-----|
| Write CRUD code | Low | Z.ai GLM-4.7 | Fast, cheap, perfectly adequate |
| Refactor functions | Low | Z.ai GLM-4.7 | Pattern matching, save credits |
| Debug syntax errors | Low | Z.ai GLM-4.7 | Straightforward, preserve limits |
| Fix TypeScript types | Low-Medium | Z.ai GLM-4.7 | Logical, doesn't need premium |
| Write unit tests | Low-Medium | Z.ai GLM-4.7 | Formulaic, good enough |
| **Design architecture** | **High** | **Claude Sonnet** | **Complex reasoning required** |
| **Security review** | **Critical** | **Claude Opus** | **Use premium quality** |
| **Algorithm optimization** | **High** | **Claude Sonnet** | **Deep analysis needed** |
| **System design** | **High** | **Claude Sonnet** | **Worth the credits** |

**The proxy makes this automatic - just select the right model in Claude Code.**

## Quickstart

**Prerequisites**: Node.js 20+, pnpm, Claude subscription, Z.ai subscription

### 5-Minute Setup

1. **Clone and install:**
   ```bash
   git clone https://github.com/piotrbuchman/claude-proxy.git
   cd claude-proxy
   pnpm install
   ```

2. **Configure subscriptions:**
   ```bash
   cp .env.example .env
   # Edit .env:
   # ZAI_API_KEY=your-zai-key-here  (from https://z.ai)
   ```

3. **Start the proxy:**
   ```bash
   pnpm dev
   ```

4. **Point Claude Code to proxy:**
   ```bash
   # Add to ~/.zshrc or ~/.bashrc
   export ANTHROPIC_BASE_URL=http://localhost:3001
   ```

5. **Use strategically:**
   ```bash
   # In Claude Code:
   # - Select "Sonnet" for routine coding → routes to Z.ai GLM-4.7
   # - Select "Opus" for complex work → routes to Claude API
   ```

6. **Monitor usage:**
   ```bash
   open http://localhost:3001/ui
   # See how many Claude credits you're preserving
   ```

**That's it!** You're now using both subscriptions strategically.

## Configuration

Create a `.env` file:

```bash
# Server
PORT=3001
HOST=127.0.0.1

# Z.ai subscription (for Sonnet routing)
ZAI_API_KEY=your-zai-api-key-here
ZAI_BASE_URL=https://api.z.ai/api/anthropic

# Anthropic (uses original x-api-key from request)
ANTHROPIC_BASE_URL=https://api.anthropic.com

# Logging
LOG_DIR=./logs
LOG_LEVEL=info

# Analytics (week starts Thursday 22:00 by default)
WEEK_START_DAY=4
WEEK_START_HOUR=22
```

**Required:**
- `ZAI_API_KEY` - Get from [z.ai](https://z.ai) (separate subscription)

**Optional:**
- All other variables have sensible defaults

## Dashboard

Access at `http://localhost:3001/ui`

**Shows:**
- **Requests this week**: Z.ai vs Claude breakdown
- **Credit preservation**: How much Claude quota you saved
- **24-hour chart**: Hourly request distribution by model
- **Weekly trends**: 7-day rolling view of subscription usage
- **Provider split**: Pie chart showing Z.ai vs Anthropic ratio

**Example:**
```
This Week:
  Z.ai requests:    247 (83%)
  Claude requests:   48 (17%)
  Claude credits preserved: 83%

Rate Limit Health:
  Current usage: 28% of Claude quota
  Status: Healthy ✅
```

## Architecture

### How Routing Works

```
Claude Code
    ↓
[ANTHROPIC_BASE_URL=localhost:3001]
    ↓
┌─────────────────────────────────────┐
│         claude-proxy                │
│                                     │
│  if (model.includes('sonnet'))      │
│    → Z.ai (GLM-4.7)                 │
│  else                               │
│    → Anthropic (Sonnet/Opus/Haiku) │
│                                     │
└─────────────────────────────────────┘
         │                    │
         │ Sonnet            │ Opus/Haiku
         ▼                    ▼
    ┌────────┐          ┌────────────┐
    │ Z.ai   │          │ Anthropic  │
    │ GLM-4.7│          │ Claude API │
    └────────┘          └────────────┘

📊 Result: Preserve 70-90% of Claude credits
```

### Streaming

The proxy forwards Server-Sent Events (SSE) in real-time:

1. **Forward chunks** to client immediately (zero latency overhead)
2. **Parse chunks** in parallel to extract token usage
3. **Log metrics** after stream completes

Token counts appear in `message_start` and `message_delta` SSE events:

```
event: message_start
data: {"type":"message_start","message":{"usage":{"input_tokens":250}}}

event: message_delta
data: {"type":"message_delta","usage":{"output_tokens":47}}
```

### Request Logging

All requests logged to `logs/requests.jsonl`:

```json
{
  "ts": "2026-02-07T10:30:00.000Z",
  "model": "claude-sonnet-4-20250514",
  "backend": "zai",
  "input_tokens": 1250,
  "output_tokens": 890,
  "cache_creation_input_tokens": 0,
  "cache_read_input_tokens": 0,
  "latency_ms": 3421,
  "status": "success",
  "prompt": "Write a function that checks if a number is"
}
```

## Example Workflow

### Morning: Routine Coding

```bash
# In Claude Code, use "Sonnet" model
# Proxy routes to Z.ai GLM-4.7

Tasks:
- Implement user CRUD endpoints → Z.ai
- Add TypeScript types → Z.ai
- Write unit tests → Z.ai
- Refactor validation logic → Z.ai

Result: 47 requests to Z.ai, 0 Claude credits used
```

### Afternoon: Complex Problem

```bash
# Switch to "Opus" model
# Proxy routes to Anthropic

Tasks:
- Design authentication architecture → Claude Opus
- Review security implications → Claude Opus
- Optimize database queries → Claude Sonnet

Result: 3 requests to Claude, 94% of credits preserved
```

### Dashboard Summary

```
Weekly Stats:
  Z.ai:      324 requests (87%)
  Anthropic:  48 requests (13%)

Claude Quota:
  Used: 15% (vs 100% without proxy)
  Status: Healthy ✅
  Estimated days until limit: 45 days
```

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start with hot reload (development) |
| `pnpm build` | Build TypeScript to `dist/` |
| `pnpm start` | Run production build |
| `pnpm stats` | View CLI statistics |
| `pnpm typecheck` | Type checking without build |
| `pnpm test` | Run test suite (23 tests) |
| `pnpm test:watch` | Run tests in watch mode |

## Customization

### Change Routing Rules

Edit `src/router.ts`:

```typescript
export function getBackend(model: string, originalHeaders: Record<string, string>): Backend {
  const normalizedModel = model.toLowerCase();

  // Route Sonnet to Z.ai
  if (normalizedModel.includes('sonnet')) {
    return {
      name: 'zai',
      url: config.zaiBaseUrl,
      authHeaders: { 'x-api-key': config.zaiApiKey }
    };
  }

  // Add custom rules (e.g., route Haiku to Z.ai too)
  if (normalizedModel.includes('haiku')) {
    return {
      name: 'zai',
      url: config.zaiBaseUrl,
      authHeaders: { 'x-api-key': config.zaiApiKey }
    };
  }

  // Default: Anthropic (Opus and others)
  return {
    name: 'anthropic',
    url: config.anthropicBaseUrl,
    authHeaders: { 'x-api-key': originalHeaders['x-api-key'] }
  };
}
```

### Add Third Provider

1. Add to `.env`:
   ```bash
   OPENROUTER_API_KEY=your-key
   OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
   ```

2. Update `src/config.ts` to load variables

3. Update `src/router.ts` with routing logic

4. Update `src/logger.ts` and `src/metrics.ts` to track the new backend

## Testing

**Run test suite:**
```bash
pnpm test
```

**Manual testing with curl:**

```bash
# Start proxy
pnpm dev

# Test Sonnet routing (should use Z.ai)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-20250514",
    "max_tokens": 100,
    "messages": [{"role": "user", "content": "Write hello world"}]
  }'

# Test Opus routing (should use Anthropic)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-opus-4-5-20251101",
    "max_tokens": 100,
    "messages": [{"role": "user", "content": "Design a system"}]
  }'

# Check logs
tail -f logs/requests.jsonl

# View dashboard
open http://localhost:3001/ui
```

## Perfect For

✅ **Developers hitting Claude rate limits regularly**
✅ **Teams managing multiple AI subscriptions** (Claude + Z.ai)
✅ **Anyone who knows GLM-4.7 is good enough for routine coding**
✅ **Budget-conscious teams** wanting to maximize subscription value
✅ **Power users** doing 100+ requests/day

## Not For You If

❌ You only have one AI subscription
❌ You always need premium Claude quality
❌ You're skeptical of GLM-4.7 for coding tasks
❌ You rarely hit Claude rate limits
❌ You don't use Claude Code or API clients

## Subscription Economics

| Provider | Model | Your Cost | Use For |
|----------|-------|-----------|---------|
| **Z.ai** | GLM-4.7 | ~$X/month subscription | Coding, refactoring, debugging, tests |
| **Anthropic** | Sonnet | Limited quota in Max/x2 | Complex reasoning, architecture, design |
| **Anthropic** | Opus | Limited quota in Max/x2 | Critical decisions, security, optimization |

**This proxy helps you use all three strategically.**

*Not affiliated with Z.ai or Anthropic - just helping you maximize your existing subscriptions.*

## Security

- **API keys never logged** - Only model names and token counts in logs
- **Z.ai key** stored in `.env` (gitignored)
- **Anthropic key** passed through from request header (not stored)
- **Localhost binding** - Proxy binds to `127.0.0.1` by default
- **Minimal data logging** - Only metadata, not message content

## Troubleshooting

**Proxy won't start:**
```bash
# Check ZAI_API_KEY is set
cat .env | grep ZAI_API_KEY

# Check port availability
lsof -i :3001
```

**Claude Code not routing through proxy:**
```bash
# Verify env var is set
echo $ANTHROPIC_BASE_URL
# Should show: http://localhost:3001

# Restart terminal after setting
source ~/.zshrc  # or ~/.bashrc
```

**Dashboard shows no data:**
```bash
# Make a request first
# Check logs exist
ls -la logs/requests.jsonl

# Verify log permissions
chmod 644 logs/requests.jsonl
```

**All requests going to wrong backend:**
```bash
# Check logs to see routing decisions
tail -f logs/requests.jsonl

# Verify model names in Claude Code
# "sonnet" → Z.ai
# "opus" or "haiku" → Anthropic
```

## Module Structure

| Module | Purpose |
|--------|---------|
| `config.ts` | Environment variable loading and validation |
| `router.ts` | Model → backend routing decision logic |
| `logger.ts` | Structured logging (console + JSONL file) |
| `proxy.ts` | HTTP forwarding, SSE streaming, token extraction |
| `index.ts` | Fastify server setup, route registration |
| `metrics.ts` | Log aggregation, analytics calculations |
| `stats.ts` | CLI for viewing usage statistics |
| `ui.ts` | Dashboard route handlers, Chart.js visualization |

## Performance

- **Zero latency overhead** - Streaming chunks forwarded immediately
- **Efficient logging** - JSONL format, one line per request
- **In-memory caching** - 5-second TTL for dashboard queries
- **Connection pooling** - 128 concurrent connections via undici
- **Minimal dependencies** - Fastify + Chart.js only

## Roadmap

See [ROADMAP.md](ROADMAP.md) for planned features:
- v1.1: CI/CD & test coverage
- v1.2: Docker support
- v1.3: Context-based routing, load balancing
- v1.4: Rate limiting, request queuing
- v1.5: Enhanced analytics, cost tracking
- v2.0: Multi-instance distributed mode

## Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Support

- **Issues**: https://github.com/piotrbuchman/claude-proxy/issues
- **Discussions**: https://github.com/piotrbuchman/claude-proxy/discussions

---

**Save your Claude credits for when they matter.** 🚀

Made by [Piotr Buchman](https://github.com/piotrbuchman)
