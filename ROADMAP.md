# Roadmap

Post-launch enhancements and future features for claude-proxy.

## v1.1 - CI/CD & Quality

- [ ] **GitHub Actions CI**
  - Run `pnpm test` on every PR
  - Run `pnpm typecheck` on every PR
  - Run `pnpm build` to verify production artifacts
  - Badge in README showing build status

- [ ] **Code Coverage**
  - Add vitest coverage reporting
  - Target 80%+ coverage
  - Coverage badge in README

## v1.2 - Docker Support

- [ ] **Dockerfile**
  - Multi-stage build (build → runtime)
  - Minimal alpine-based image
  - Non-root user
  - Health check endpoint

- [ ] **Docker Compose**
  - Single-command setup
  - Volume mounts for logs
  - Environment variable templating
  - Example docker-compose.yml

- [ ] **Container Registry**
  - Publish to Docker Hub
  - Automated builds on tag push
  - Version tagging (latest, v1.2.0, etc.)

## v1.3 - Advanced Routing

- [ ] **Context Size-Based Routing**
  - Route small requests (<10k tokens) to cheaper backends
  - Route large requests to specialized high-context backends
  - Configurable thresholds

- [ ] **User-Based Routing**
  - Route by API key prefix or custom header
  - Per-user backend configuration
  - Team/organization routing rules

- [ ] **Load Balancing**
  - Round-robin across multiple backend instances
  - Health-check based routing (skip unhealthy backends)
  - Weighted routing (prefer certain backends)

- [ ] **Fallback Chains**
  - Primary → secondary → tertiary backend fallback
  - Automatic retry on 5xx errors
  - Circuit breaker pattern

## v1.4 - Rate Limiting & Throttling

- [ ] **Per-Backend Rate Limits**
  - Configurable requests/minute per backend
  - Token-based rate limiting (tokens/minute)
  - Graceful degradation (queue or reject)

- [ ] **Request Queuing**
  - FIFO queue for rate-limited requests
  - Configurable queue size and timeout
  - Queue metrics in dashboard

- [ ] **Cost Budgets**
  - Daily/weekly token budgets per backend
  - Alert when approaching limit
  - Auto-disable backend when budget exceeded

## v1.5 - Enhanced Analytics

- [ ] **Cost Estimation**
  - Per-request cost calculation
  - Backend pricing configuration
  - Estimated savings vs all-Anthropic

- [ ] **Advanced Charts**
  - Latency histogram (p50, p95, p99)
  - Error rate over time
  - Cache hit rate visualization
  - Model popularity breakdown

- [ ] **Data Export**
  - CSV export for log data
  - JSON export for custom analysis
  - Webhook notifications (daily summary)

- [ ] **Retention Policies**
  - Configurable log retention (days)
  - Automatic log rotation
  - Compressed archives for old logs

## v1.6 - Monitoring & Observability

- [ ] **Health Monitoring**
  - Backend availability tracking
  - Automatic health checks
  - Alert on backend downtime

- [ ] **Metrics Export**
  - Prometheus metrics endpoint
  - Grafana dashboard template
  - OpenTelemetry tracing support

- [ ] **Alerting**
  - Slack/Discord webhook integration
  - Email alerts for errors
  - Configurable thresholds

## v1.7 - Developer Experience

- [ ] **Web Configuration UI**
  - Edit routing rules via web UI
  - Backend management (add/remove/edit)
  - Live config reload (no restart)

- [ ] **Plugin System**
  - Custom routing logic via plugins
  - Request/response middleware hooks
  - Example plugins (logging, caching, etc.)

- [ ] **CLI Improvements**
  - Interactive setup wizard
  - Config validation command
  - Log analysis commands

## v2.0 - Distributed Mode

- [ ] **Multi-Instance Support**
  - Shared state via Redis
  - Distributed rate limiting
  - Leader election for cron jobs

- [ ] **Horizontal Scaling**
  - Stateless proxy instances
  - Load balancer configuration
  - Session affinity (optional)

- [ ] **Database Backend**
  - PostgreSQL for persistent logs
  - Optimized queries for analytics
  - Migration from JSONL to DB

## Community Requests

Post GitHub Issues for feature requests and they may be added here.

## Contributing

Want to work on any of these features? See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.
