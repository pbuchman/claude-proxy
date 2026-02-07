# claude-proxy

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node: >=20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)

**Stop panicking about Claude Max rate limits.** Smart proxy that delegates implementation work to Z.ai GLM-4.7, eliminating expensive pay-as-you-go overages while preserving your Claude subscription for thinking and reasoning.

## The Problem

You're paying $200/month for Claude Max x20 - that's large volume, but it's not unlimited. When you hit the limit mid-week, you face two bad options:

1. **Pay expensive overages** - $3/$15 per million tokens adds $200-400/month in unexpected costs
2. **Stop working** - Wait for quota refresh and lose days of productivity

**Neither is acceptable when you're trying to ship.**

## The Solution

This proxy routes strategically based on task complexity:

```typescript
// In Claude Code, choose the right tool for the job:
"claude-opus-4-6"    → Thinking, architecture, security (Claude API)
"claude-haiku-4-5"   → Internals, fast operations (Claude API)
"claude-sonnet-4-5"  → Execution, implementation (Z.ai GLM-4.7)
```

**The three-tier strategy:**
- **Opus:** Thinks through problems and designs architecture
- **Haiku:** Handles internals and quick operations
- **GLM-4.7:** Executes implementation work

**Result:** Continuous productivity without expensive overages.

## Why This Matters

**Without proxy:**
- Hit limits mid-week
- Pay $200-400 in monthly overages OR stop working
- Stressful quota management
- **Total cost:** $400-600/month

**With proxy:**
- Strategic delegation throughout your work cycle
- Opus/Haiku for critical thinking
- GLM-4.7 for execution
- Never hit expensive pay-as-you-go
- **Total cost:** $230/month ($200 Max + $30 Z.ai)

**Savings:** $170-370/month by avoiding overages

## User Story: Real-World Usage

> **Example workflow** - This is how I use it personally:
>
> My Claude Max x20 quota resets **Thursday 22:00** each week. Here's how the proxy changed my workflow:

### Before Proxy (Manual Switching)

**Thursday 22:00 - Fresh Quota:**
- Productive, shipping features with Claude Code
- Using Claude Sonnet heavily

**Sunday/Monday:**
- Still going strong, quota holding up

**Tuesday:**
- Starting to feel the pressure
- Watching quota nervously

**Wednesday:**
- **Hit the wall** - rate limited
- Manually switch entirely to Z.ai Claude Code instance
- Lose Claude quality even for critical decisions
- Work with GLM-4.7 until Thursday 22:00 reset

**Problems with manual approach:**
- All-or-nothing switching
- Constant quota monitoring
- Context switching mental overhead
- Lose premium quality when needed most

### After Proxy (Strategic Delegation)

**Thursday 22:00 - Quota Refresh:**
- Use Opus to plan architecture for new features
- Route implementation work to GLM-4.7 proactively
- Quota preserved from day one

**Friday - Monday:**
- Critical decisions: Claude Opus/Sonnet
- Implementation: GLM-4.7 via proxy
- Smooth workflow, no quota anxiety

**Tuesday - Wednesday:**
- Still using Claude for architecture and thinking
- GLM handling execution work
- No panic, no expensive overages
- Continuous productivity

**Wednesday 23:59:**
- Quota still available for emergencies
- Never triggered pay-as-you-go
- Ready for next cycle

**The difference:** Instead of hitting limits and switching entirely, I **delegate strategically from the start**. The proxy makes this automatic - I just select the right model for each task.

## The Goal

**Where I started:** Manually switching to Z.ai when hitting limits (all-or-nothing)

**With this proxy:** Automatic routing by task complexity (strategic mix)

**End goal:** Use Claude Code without caring about limits - just select the right model for the task at hand

## When to Use Which Model?

| Task Type | Model | Backend | Why |
|-----------|-------|---------|-----|
| System architecture | Opus 4.6 | Claude | Deep reasoning required |
| Security review | Opus 4.6 | Claude | Critical decisions need premium quality |
| Algorithm optimization | Opus 4.6 | Claude | Complex analysis worth the quota |
| API endpoint implementation | Sonnet 4.5 | Z.ai GLM-4.7 | Execution work, good enough |
| Refactoring functions | Sonnet 4.5 | Z.ai GLM-4.7 | Pattern matching, saves quota |
| Writing unit tests | Sonnet 4.5 | Z.ai GLM-4.7 | Formulaic, preserves limits |
| Debugging syntax errors | Sonnet 4.5 | Z.ai GLM-4.7 | Straightforward, adequate |
| Quick file operations | Haiku 4.5 | Claude | Fast, low quota cost |
| Reading/analyzing code | Haiku 4.5 | Claude | Efficient scanning |

**The proxy handles routing automatically** - you just pick the model that matches your task complexity.

## Features

- **Strategic routing**: Delegate by task complexity, not by subscription limits
- **Overage prevention**: Avoid expensive pay-as-you-go charges
- **Seamless integration**: Just change `ANTHROPIC_BASE_URL`
- **Real-time dashboard**: See routing decisions and usage patterns
- **Zero latency overhead**: Streaming responses forwarded immediately
- **Request logging**: Track what goes where and why

## Quickstart

**Prerequisites:** Node.js 20+, pnpm, Claude Max subscription, Z.ai subscription

### 5-Minute Setup

1. **Clone and install:**
   ```bash
   git clone https://github.com/piotrbuchman/claude-proxy.git
   cd claude-proxy
   pnpm install
   ```

2. **Configure backends:**
   ```bash
   cp .env.example .env
   # Edit .env and add your Z.ai API key:
   # ZAI_API_KEY=your-zai-key-here
   ```

3. **Start the proxy:**

   **Development Mode** (with hot reload):
   ```bash
   pnpm dev
   ```

   **Production Mode** (optimized build):
   ```bash
   pnpm build
   pnpm start
   ```

4. **Point Claude Code to proxy:**
   ```bash
   # Add to ~/.zshrc or ~/.bashrc:
   export ANTHROPIC_BASE_URL=http://localhost:3001
   ```

5. **Use strategically:**
   - Select **Opus** for architecture and critical thinking
   - Select **Haiku** for fast operations
   - Select **Sonnet** for implementation (routes to GLM-4.7)

6. **Monitor routing:**
   ```bash
   open http://localhost:3001/ui
   ```

**That's it!** The proxy now handles strategic delegation automatically.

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

# Week boundary (customize for your quota cycle)
# Example: Thursday 22:00 = day 4, hour 22
WEEK_START_DAY=4
WEEK_START_HOUR=22
```

**Required:**
- `ZAI_API_KEY` - Get from [z.ai/model-api](https://z.ai/model-api)

**Optional:**
- `WEEK_START_DAY` - Day your quota resets (0=Sunday, 4=Thursday)
- `WEEK_START_HOUR` - Hour your quota resets (0-23)

## Cost Breakdown

| Subscription | Monthly Cost | Purpose |
|--------------|--------------|---------|
| **Claude Max x20** | $200 | Thinking (Opus), fast operations (Haiku), critical reasoning |
| **Z.ai GLM Coding Plan** | $30 ($90/quarter) | Execution and implementation (GLM-4.7 via Sonnet) |
| **Total** | **$230** | Predictable cost, no overages |

**Without proxy:** $400-600/month (Max subscription + overages when hitting limits)

**Savings:** $170-370/month

## Join Z.ai GLM Coding Plan

🚀 Full support for Claude Code, Cline, and 10+ coding tools starting at $3/month.

**Subscribe:** https://z.ai/subscribe?ic=VXWLCPDLML

**Why GLM-4.7 for execution work:**
- #1 open-source on LMArena Code Arena
- 73.8% on SWE-bench Verified
- 200K context, 128K max output
- Built for task-oriented development and agent workflows
- Good enough for implementation while preserving Claude quota

**Pricing:** $90/quarter - saves you $170-370/month in Claude overages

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
│    → Z.ai GLM-4.7                   │
│  else                               │
│    → Anthropic (Opus/Haiku)         │
│                                     │
└─────────────────────────────────────┘
         │                    │
         │ Sonnet            │ Opus/Haiku
         ▼                    ▼
    ┌────────┐          ┌────────────┐
    │ Z.ai   │          │ Anthropic  │
    │ GLM-4.7│          │ Claude API │
    └────────┘          └────────────┘

📊 Result: Eliminate $200-400/month in overages
```

### Streaming

The proxy forwards Server-Sent Events (SSE) in real-time:

1. **Forward chunks** to client immediately (zero latency overhead)
2. **Parse chunks** in parallel to extract token usage
3. **Log metrics** after stream completes

No buffering, no delays - responses stream exactly as if you connected directly to the backend.

### Request Logging

All requests logged to `logs/requests.jsonl`:

```json
{
  "ts": "2026-02-07T10:30:00.000Z",
  "model": "claude-sonnet-4-5",
  "backend": "zai",
  "input_tokens": 1250,
  "output_tokens": 890,
  "latency_ms": 3421,
  "status": "success"
}
```

API keys are never logged - only model names and token counts.

## Dashboard

Access at `http://localhost:3001/ui`

**Shows:**
- **Current week requests**: Z.ai vs Claude breakdown
- **Routing decisions**: Which backend handled what
- **24-hour chart**: Hourly request distribution by model
- **Weekly trends**: Custom week boundary (e.g., Thursday 22:00 start)
- **Provider split**: Pie chart showing delegation strategy

**Example:**
```
This Week (since Thu 22:00):
  Z.ai requests:    247 (strategic execution work)
  Claude requests:   48 (thinking and reasoning)

Overages Avoided:
  Would have cost: $180 in pay-as-you-go
  Actual Z.ai cost: $30/month subscription
  Savings this week: $150
```

## Commands

### Development
| Command | Description |
|---------|-------------|
| `pnpm dev` | Start with hot reload (for development) |
| `pnpm typecheck` | Type checking without build |
| `pnpm test` | Run test suite |
| `pnpm test:watch` | Run tests in watch mode |

### Production
| Command | Description |
|---------|-------------|
| `pnpm build` | Build TypeScript to `dist/` |
| `pnpm start` | Run production build |
| `pnpm stats` | View CLI statistics |

**Future:** Once published to npm, you'll be able to run with `npx claude-proxy` without cloning.

## Customization

### Adjust Routing Logic

Edit `src/router.ts` to change which models route where:

```typescript
export function getBackend(model: string, originalHeaders: Record<string, string>): Backend {
  const normalizedModel = model.toLowerCase();

  // Route Sonnet to Z.ai for execution work
  if (normalizedModel.includes('sonnet')) {
    return {
      name: 'zai',
      url: config.zaiBaseUrl,
      authHeaders: { 'x-api-key': config.zaiApiKey }
    };
  }

  // Route Opus and Haiku to Claude
  return {
    name: 'anthropic',
    url: config.anthropicBaseUrl,
    authHeaders: { 'x-api-key': originalHeaders['x-api-key'] }
  };
}
```

### Change Week Boundary

If your quota resets at a different time, update `.env`:

```bash
# Sunday midnight
WEEK_START_DAY=0
WEEK_START_HOUR=0

# Monday 9am
WEEK_START_DAY=1
WEEK_START_HOUR=9

# Thursday 22:00 (default)
WEEK_START_DAY=4
WEEK_START_HOUR=22
```

## Testing

**Run test suite:**
```bash
pnpm test
```

**Manual testing:**

```bash
# Start proxy
pnpm dev

# Test Sonnet routing (should use Z.ai GLM-4.7)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-5",
    "max_tokens": 100,
    "messages": [{"role": "user", "content": "Write hello world in Python"}]
  }'

# Test Opus routing (should use Claude)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-opus-4-6",
    "max_tokens": 100,
    "messages": [{"role": "user", "content": "Design a distributed system"}]
  }'

# Check logs
tail -f logs/requests.jsonl

# View dashboard
open http://localhost:3001/ui
```

## Perfect For

✅ **Claude Max users hitting rate limits** - Avoid expensive overages
✅ **High-volume developers** - Strategic delegation for continuous productivity
✅ **Teams managing subscription costs** - Predictable monthly budget
✅ **Anyone who knows when good-enough is good enough** - GLM-4.7 for execution, Claude for thinking

## Not For You If

❌ You rarely hit Claude subscription limits
❌ You only have Free or Pro tier (no overage risk)
❌ You always need premium Claude quality for everything
❌ You don't use Claude Code or API clients

## Security

- **API keys never logged** - Only model names and token counts
- **Z.ai key** stored in `.env` (gitignored)
- **Claude key** passed through from request header (not stored)
- **Localhost binding** - Proxy binds to `127.0.0.1` by default
- **Minimal logging** - Metadata only, no message content

## Troubleshooting

**Proxy won't start:**
```bash
# Check Z.ai API key is set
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

**All requests going to wrong backend:**
```bash
# Check logs to see routing decisions
tail -f logs/requests.jsonl

# Model names matter:
# "sonnet" anywhere in name → Z.ai
# "opus" or "haiku" → Claude
```

**Dashboard shows no data:**
```bash
# Make at least one request first
# Check logs exist
ls -la logs/requests.jsonl

# Verify format
head -1 logs/requests.jsonl | jq
```

## Module Structure

| Module | Purpose |
|--------|---------|
| `config.ts` | Environment variable loading and validation |
| `router.ts` | Model → backend routing decision logic |
| `logger.ts` | Structured logging (console + JSONL file) |
| `proxy.ts` | HTTP forwarding, SSE streaming, token extraction |
| `index.ts` | Fastify server setup, route registration |
| `metrics.ts` | Log aggregation, custom week boundary calculations |
| `stats.ts` | CLI for viewing usage statistics |
| `ui.ts` | Dashboard route handlers, Chart.js visualization |

## Performance

- **Zero latency overhead** - Streaming chunks forwarded immediately
- **Efficient logging** - JSONL format, one line per request
- **Connection pooling** - 128 concurrent connections via undici
- **Minimal dependencies** - Fastify + Chart.js + pino only

## Roadmap

See [ROADMAP.md](ROADMAP.md) for planned features:
- v1.1: CI/CD, test coverage badges
- v1.2: Docker support, container registry
- v1.3: Context-based routing, load balancing, fallback chains
- v1.4: Rate limiting, request queuing, cost budgets
- v1.5: Enhanced analytics, cost estimation, data export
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

**Stop worrying about rate limits. Start shipping continuously.** 🚀

Made by [Piotr Buchman](https://github.com/piotrbuchman)
