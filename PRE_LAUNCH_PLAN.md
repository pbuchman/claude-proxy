# Pre-Launch Plan

Comprehensive checklist of all improvements needed before public release.

**Status:** Ready for review after README approval

---

## Phase 1: Critical Fixes (Block Launch)

### 1.1 Documentation Updates

- [ ] **Replace current README.md with README_NEW.md**
  - Review README_NEW.md for accuracy
  - Make final edits based on feedback
  - `mv README_NEW.md README.md`

- [ ] **Update model names in all code examples**
  - ❌ Old: `claude-sonnet-4`, `claude-opus-4-5-20251101`
  - ✅ New: `claude-sonnet-4-5`, `claude-opus-4-6`, `claude-haiku-4-5`

  Files to update:
  - `.claude/CLAUDE.md` (lines 152, 158)
  - `src/__tests__/logger.test.ts` (lines 36, 52, 73, 96, 120, 132, 146-147)
  - `src/__tests__/router.test.ts` (lines 19, 28, 37, 56, 68, 77, 88)
  - `src/__tests__/metrics.test.ts` (line 74)

- [ ] **Create CONTRIBUTING.md**
  - Referenced in ROADMAP.md but doesn't exist
  - Basic guidelines for PRs and issues

- [ ] **Update SUBSCRIPTION_RESEARCH.md**
  - Add "overage avoidance" framing
  - Clarify Max x20 + Z.ai combination strategy
  - Note Thursday 22:00 as example user story

### 1.2 Code Fixes

- [ ] **Fix failing test**
  - `dist/__tests__/logger.test.js > appends multiple log entries`
  - Expected 2 lines, got 3
  - Likely timing/cleanup issue in compiled version

- [ ] **Verify routing logic**
  - Confirm `model.includes('sonnet')` catches all Sonnet variants
  - Test with: `claude-sonnet-4-5`, `claude-sonnet-4-5-20250929`

### 1.3 Configuration

- [ ] **Update .env.example with new comments**
  ```bash
  # Week boundary (customize for your quota reset time)
  # Example: Thursday 22:00 = day 4, hour 22
  # Day 0=Sunday, 1=Monday, ..., 6=Saturday
  WEEK_START_DAY=4
  WEEK_START_HOUR=22
  ```

---

## Phase 2: Important Additions (Should Have)

### 2.1 Production Readiness

- [ ] **Add graceful shutdown handling**
  ```typescript
  // in src/index.ts
  process.on('SIGTERM', async () => {
    await app.close();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    await app.close();
    process.exit(0);
  });
  ```

- [ ] **Add health check endpoint**
  ```typescript
  // GET /health
  app.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });
  ```

- [ ] **Add readiness check endpoint**
  ```typescript
  // GET /ready
  app.get('/ready', async () => {
    // Could check backend connectivity here
    return { ready: true };
  });
  ```

### 2.2 Documentation

- [ ] **Create DEPLOYMENT.md**
  - PM2 setup example
  - systemd service example
  - Docker deployment (future)
  - Reverse proxy config (nginx/caddy)
  - Log rotation setup

- [ ] **Add to README:**
  - Production deployment section
  - Environment variables reference table
  - Troubleshooting: "How do I know which backend handled my request?"

### 2.3 Error Handling

- [ ] **Improve error logging**
  - Log backend errors with context
  - Add retry logic documentation (or why we don't retry)

- [ ] **Add request validation**
  - Validate required headers before forwarding
  - Return helpful errors for missing x-api-key

---

## Phase 3: Nice to Have (Quality of Life)

### 3.1 Developer Experience

- [ ] **Add example config files**
  - `examples/pm2.config.js`
  - `examples/claude-proxy.service` (systemd)
  - `examples/nginx.conf`

- [ ] **Improve CLI stats output**
  - Color coding for backends
  - Show current week boundary in output
  - Add `--week` flag to see specific week

- [ ] **Add verbose logging mode**
  - `LOG_VERBOSE=true` to see routing decisions in console
  - Helpful for debugging without tailing JSONL

### 3.2 Dashboard Enhancements

- [ ] **Add week boundary indicator**
  - Show "Week started: Thu Feb 1, 22:00"
  - Show "Next reset: Thu Feb 8, 22:00"

- [ ] **Add model breakdown chart**
  - Not just backend (zai/anthropic)
  - Show Opus vs Sonnet vs Haiku usage

- [ ] **Add cost estimation**
  - Calculate what pay-as-you-go would have cost
  - Show "Overages avoided this week: $X"

### 3.3 Testing

- [ ] **Add integration test for routing**
  - Mock both backends
  - Verify Sonnet → Z.ai
  - Verify Opus → Anthropic

- [ ] **Add dashboard tests**
  - Verify stats endpoints return correct data
  - Test week boundary calculations

- [ ] **Increase test coverage to 80%+**
  - Current: unknown (need to add coverage reporting)

---

## Phase 4: Future Enhancements (Post v1.0)

### 4.1 CI/CD (v1.1 per ROADMAP)

- [ ] **GitHub Actions workflow**
  ```yaml
  - Run pnpm test
  - Run pnpm typecheck
  - Run pnpm build
  - Upload coverage
  ```

- [ ] **Add badges to README**
  - Build status
  - Test coverage
  - npm version (if published)

### 4.2 Docker Support (v1.2 per ROADMAP)

- [ ] **Create Dockerfile**
  - Multi-stage build
  - Non-root user
  - Health check

- [ ] **Create docker-compose.yml**
  - Easy one-command setup
  - Volume mounts for logs

### 4.3 Advanced Features (v1.3+ per ROADMAP)

See ROADMAP.md for full list:
- Context size-based routing
- Load balancing across backends
- Fallback chains
- Rate limiting
- Cost budgets
- And much more...

---

## Pre-Launch Checklist

Run through this before announcing/sharing:

### Documentation
- [ ] README_NEW.md reviewed and approved
- [ ] README_NEW.md renamed to README.md
- [ ] CONTRIBUTING.md created
- [ ] All model names updated to Feb 2026 versions
- [ ] Thursday 22:00 clearly marked as example user story
- [ ] Z.ai referral link verified: https://z.ai/subscribe?ic=VXWLCPDLML

### Code Quality
- [ ] All tests passing (46/46)
- [ ] `pnpm typecheck` passes with no errors
- [ ] `pnpm build` completes successfully
- [ ] Production build tested (`pnpm start`)

### Functionality
- [ ] Proxy starts without errors
- [ ] Sonnet requests route to Z.ai (verify in logs)
- [ ] Opus requests route to Anthropic (verify in logs)
- [ ] Dashboard loads at http://localhost:3001/ui
- [ ] Stats CLI works: `pnpm stats`
- [ ] Week boundary reflects correct custom time

### Configuration
- [ ] .env.example has all required variables
- [ ] .env.example has helpful comments
- [ ] .gitignore covers sensitive files (.env, logs/, etc.)
- [ ] LICENSE file is correct (MIT, 2026, Piotr Buchman)

### Repository
- [ ] All staged changes committed
- [ ] Commit messages follow conventions
- [ ] No sensitive data in git history
- [ ] README renders correctly on GitHub
- [ ] Links in README work (Z.ai subscribe, issues, discussions)

---

## Launch Sequence

1. **Review & Polish**
   - Get feedback on README_NEW.md
   - Make final edits
   - Proofread all documentation

2. **Apply Critical Fixes**
   - Update model names
   - Fix failing test
   - Create CONTRIBUTING.md

3. **Test Everything**
   - Run full test suite
   - Manual smoke tests
   - Verify dashboard works

4. **Commit & Push**
   ```bash
   git add .
   git commit -m "Prepare for v1.0 release"
   git push origin main
   ```

5. **Tag Release**
   ```bash
   git tag -a v1.0.0 -m "Initial public release"
   git push origin v1.0.0
   ```

6. **Announce**
   - Create GitHub release with changelog
   - Share Z.ai referral link
   - Post on social media (if desired)

---

## Post-Launch Monitoring

### Week 1
- [ ] Monitor GitHub issues
- [ ] Check for confusion in documentation
- [ ] Gather feedback on routing logic

### Week 2-4
- [ ] Address common issues
- [ ] Create FAQ from questions
- [ ] Plan v1.1 based on feedback

---

## Estimated Timeline

| Phase | Time | Priority |
|-------|------|----------|
| **Phase 1 (Critical)** | 2-4 hours | **Must complete** |
| **Phase 2 (Important)** | 4-6 hours | **Should complete** |
| **Phase 3 (Nice to have)** | 6-8 hours | Optional pre-launch |
| **Phase 4 (Future)** | Ongoing | Post v1.0 |

**Minimum viable launch:** Complete Phase 1 only
**Recommended launch:** Complete Phase 1 + Phase 2
**Polished launch:** Complete Phase 1 + Phase 2 + Phase 3

---

## Current Status

- [x] README_NEW.md written and ready for review
- [x] PRE_LAUNCH_PLAN.md created
- [x] SUBSCRIPTION_RESEARCH.md contains verified data
- [ ] Awaiting README approval to proceed with Phase 1

**Next Step:** Review README_NEW.md and provide feedback for final polish.
