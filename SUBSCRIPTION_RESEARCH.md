# Subscription Research - February 2026

This document contains verified subscription details for Z.ai and Claude API/Code as of February 7, 2026.

---

## Z.ai Subscription Details

### Pricing Tiers (GLM Coding Plan)

| Plan | Price | Prompts/5hr Cycle | Notes |
|------|-------|------------------|-------|
| **Lite** | $6/month ($3 promo first month) | ~120 prompts | 3× Claude Pro quota |
| **Pro** | $30/month ($15 promo first month) | ~600 prompts | 3× Claude Max (5x) quota, 1K web searches/month |
| **Max** | ~$60/month ($30 promo first month) | ~2,400 prompts | 3× Claude Max (20x) quota, 4K web searches/month |

**Important Notes:**
- Each "prompt" enables 15-20 model calls
- Yields tens of billions of tokens monthly at ~1% of standard API pricing
- Coding Plan ≠ API access (tool-restricted, not direct API)
- Usage limited by 5-hour cycles, not tokens

### Current Model

**GLM-4.7** (Released December 22, 2025)
- Latest version as of February 2026
- Default for both Opus and Sonnet tiers in Coding Plan
- Also available: GLM-4.6, GLM-4.5, GLM-4.5-Air (free)
- GLM-4.7-Flash launched January 19, 2026 (lightweight free-tier)

### API Pricing (Separate from Coding Plan)

| Model | Input | Output |
|-------|-------|--------|
| GLM-4.7 | $0.40/MTok | $1.50/MTok |
| GLM-4.5 | $0.35/MTok | $1.55/MTok |
| GLM-4.5-Air | $0.05/MTok | N/A |

### API Configuration

**Endpoint:** `https://api.z.ai/api/anthropic`
- Anthropic-compatible drop-in replacement
- Accepts same request format as Anthropic API

**Getting API Keys:**
1. Visit https://z.ai/model-api
2. Register/login
3. Navigate to API Keys management
4. Create key (format: `{API Key ID}.{secret}`)

**Security:** Z.ai auto-rotates/revokes publicly exposed keys

### Rate Limits

- **Coding Plan:** Limited by prompts per 5-hour cycle
- **API:** Concurrency-based (in-flight requests)
- View limits at: https://z.ai/manage-apikey/rate-limits

### Official Links

- Subscribe: https://z.ai/subscribe
- Documentation: https://docs.z.ai/guides/overview/pricing
- Claude Code Setup: https://docs.z.ai/scenario-example/develop-tools/claude
- API Keys: https://z.ai/manage-apikey/apikey-list

---

## Claude API & Subscription Details

### API Pricing (Per Million Tokens)

| Model | Input | Output | Cached Input |
|-------|-------|--------|--------------|
| **Claude Haiku 4.5** | $1.00 | $5.00 | $0.10 |
| **Claude Sonnet 4.5** | $3.00 | $15.00 | $0.30 |
| **Claude Opus 4.5** | $5.00 | $25.00 | $0.50 |

**Cost Optimization:**
- **Prompt Caching:** Up to 90% savings on cached input tokens
- **Batch Processing:** 50% savings (e.g., Sonnet 4.5 → $1.50/$7.50)
- **US-only inference:** 1.1x multiplier when using `inference_geo`

### Subscription Tiers

| Plan | Price | Usage vs Free | Features |
|------|-------|--------------|----------|
| **Free** | $0 | 1x | Limited usage |
| **Pro** | $20/month ($17/yr) | 5x | All models, file creation, code execution, projects, Cowork |
| **Max 5x** | $100/month | 25x | Pro + priority access + full Claude Code |
| **Max 20x** | $200/month | 100x | Pro + priority access + full Claude Code |
| **Team** | $150/user/month | Enterprise | Min 5 seats, collaboration features |

### Claude Code Access

- ❌ **Not available:** Free tier
- ✅ **Available:** Pro ($20/month)
- ✅ **Full access:** Max plans ($100-200/month)

**Real-world usage costs:**
- Average: $6/dev/day in API equivalent
- 90% of users: <$12/day
- Implies ~$100-200/month for equivalent Sonnet usage

### Current Model IDs (February 2026)

| Model | ID | Context | Max Output |
|-------|-----|---------|-----------|
| **Claude Opus 4.6** | `claude-opus-4-6` | 1M tokens (beta) | 128K |
| **Claude Sonnet 4.5** | `claude-sonnet-4-5` | Standard | 128K |
| **Claude Haiku 4.5** | `claude-haiku-4-5` | Standard | 128K |

**Characteristics:**
- **Opus 4.6:** Best for coding, enterprise agents, professional work (released Feb 5, 2026)
- **Sonnet 4.5:** Real-world agents, complex long-horizon tasks, speed/cost balance
- **Haiku 4.5:** Near-frontier performance, optimal speed/cost for scaled subagents

### API Rate Limits (Tier-Based System)

| Tier | Deposit | RPM | Example ITPM (Sonnet) | Example OTPM |
|------|---------|-----|----------------------|--------------|
| **Tier 1** | $5 | 50 | 30,000 | 8,000-10,000 |
| **Tier 2** | Higher | Higher | Higher | Higher |
| **Tier 3** | Higher | Higher | Higher | Higher |
| **Tier 4** | $400+ | Highest | Highest | Highest |

**Features:**
- Measures: RPM (Requests), ITPM (Input Tokens), OTPM (Output Tokens)
- Token bucket algorithm (continuous replenishment)
- Tier 4 unlocks 1M context window for Sonnet models
- Auto-upgrades as spending increases

### API Endpoint

**Base:** `https://api.anthropic.com`

**Messages:** `https://api.anthropic.com/v1/messages`

**Required Headers:**
- `x-api-key`: Your API key
- `anthropic-version`: API version
- `content-type`: application/json

### Cost Analysis: Subscription vs API

**Choose Pro ($20/month) if:**
- Heavy user (3+ hours daily professional workflow)
- API equivalent would cost $200-400/month
- Want predictable costs
- **Savings:** $180-380/month vs API

**Choose API (pay-per-use) if:**
- Light: ~$0.32/month (occasional coding)
- Moderate: ~$9.18/month (daily coding)
- Can leverage prompt caching (90% savings) or batching (50% savings)
- Need programmatic access

**Breaking Point:**
- <3M input + 15M output tokens/month: API cheaper
- Above threshold: Pro subscription cost-effective
- Max ($100-200/month) only for extreme heavy users

---

## Value Proposition for claude-proxy

### Cost Comparison

**Scenario: 30M Sonnet input + 10M Sonnet output tokens/month**

| Approach | Monthly Cost | Savings |
|----------|--------------|---------|
| **Direct Claude API** | $90 + $150 = **$240** | Baseline |
| **Claude Pro Subscription** | **$20** | $220 saved (92%) |
| **Z.ai Coding Plan (Lite)** | **$6** | $234 saved (98%) |
| **Proxy (Z.ai for Sonnet)** | $6 + $0 (Opus/Haiku on Claude credits) | $234 saved (98%) |

### Strategic Routing Benefits

**With claude-proxy:**
1. **Routine coding (80% of requests) → Z.ai GLM-4.7**
   - CRUD operations, refactoring, debugging, tests
   - Cost: $6/month (Lite plan)
   - Preserves Claude credits

2. **Complex reasoning (20% of requests) → Claude API**
   - Architecture design, security review, optimization
   - Cost: Uses existing Pro/Max subscription credits
   - Worth the premium quality

**Result:** 98% cost reduction while maintaining quality where it matters

### Why This Works

1. **GLM-4.7 is adequate for coding:** Pattern matching, syntax, refactoring
2. **Claude quality preserved:** For high-value tasks (design, security)
3. **No manual switching:** Proxy routes automatically by model name
4. **Rate limit management:** Preserve Claude quota for critical moments

---

## Recommendations for README Updates

### 1. Update Model Names

**Current (Incorrect):**
```typescript
"claude-sonnet-4"  → Routes to Z.ai
"claude-opus-4"    → Routes to Anthropic
"claude-haiku-4"   → Routes to Anthropic
```

**Correct (February 2026):**
```typescript
"claude-sonnet-4-5" → Routes to Z.ai (GLM-4.7)
"claude-opus-4-6"   → Routes to Anthropic (latest flagship)
"claude-haiku-4-5"  → Routes to Anthropic (fast)
```

### 2. Add Z.ai Pricing Details

Replace placeholder `~$X/month` with:
```markdown
| Provider | Model | Your Cost | Use For |
|----------|-------|-----------|---------|
| **Z.ai** | GLM-4.7 | $6/month (Lite plan) | Coding, refactoring, debugging, tests |
| **Anthropic** | Sonnet 4.5 | $20/month Pro subscription | Complex reasoning, architecture |
| **Anthropic** | Opus 4.6 | $20/month Pro subscription | Critical decisions, security |
```

### 3. Update Cost Example

```markdown
**Real Example (30 days of heavy coding):**
- Without proxy: $240/month in Claude API costs OR hit Pro rate limits
- With proxy: $6/month Z.ai + existing Claude Pro ($20) = $26 total
- **Savings: $214/month (89% reduction) + never hit rate limits**
```

### 4. Clarify Z.ai Model

```markdown
**Z.ai Backend:**
- Model: GLM-4.7 (released December 2025, latest as of Feb 2026)
- Endpoint: https://api.z.ai/api/anthropic (Anthropic-compatible)
- Cost: $6/month for Lite plan (~120 prompts per 5-hour cycle)
- API Key: Obtain from https://z.ai/model-api
```

---

## Testing Recommendations

Update curl examples in README/CLAUDE.md with correct model IDs:

```bash
# Test Sonnet routing (should use Z.ai + GLM-4.7)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-5",
    "max_tokens": 100,
    "messages": [{"role": "user", "content": "Hello"}]
  }'

# Test Opus routing (should use Anthropic + original key)
curl -X POST http://localhost:3001/v1/messages \
  -H "x-api-key: sk-ant-xxx" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-opus-4-6",
    "max_tokens": 100,
    "messages": [{"role": "user", "content": "Hello"}]
  }'
```

---

## Sources

### Z.ai Research Sources
- Z.ai Pricing Documentation: https://docs.z.ai/guides/overview/pricing
- GLM Coding Plan Subscribe: https://z.ai/subscribe
- Claude Code Setup Guide: https://docs.z.ai/scenario-example/develop-tools/claude
- Z.ai FAQ: https://docs.z.ai/devpack/faq
- GLM-4.7 Release: https://z.ai/blog/glm-4.7

### Claude Research Sources
- Anthropic Pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Rate Limits: https://platform.claude.com/docs/en/api/rate-limits
- Models Overview: https://platform.claude.com/docs/en/about-claude/models/overview
- Claude Max Plans: https://support.claude.com/en/articles/11049741-what-is-the-max-plan
- Claude Code Pricing: https://claudelog.com/claude-code-pricing/
- Cost Comparison Analyses: Multiple third-party sources

---

**Research Date:** February 7, 2026
**Next Review:** May 2026 (quarterly refresh recommended)
