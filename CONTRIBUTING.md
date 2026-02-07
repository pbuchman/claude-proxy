# Contributing to claude-proxy

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm (recommended) or npm
- TypeScript knowledge (codebase is in TypeScript)
- Familiarity with Fastify, Vitest, and server-side development

### Development Setup

```bash
# Clone the repository
git clone https://github.com/piotrbuchman/claude-proxy.git
cd claude-proxy

# Install dependencies
pnpm install

# Copy environment template
cp .env.example .env

# Edit .env and add your ZAI_API_KEY for testing

# Start development server with hot reload
pnpm dev

# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Type check
pnpm typecheck

# Build for production
pnpm build
```

## Project Structure

```
claude-proxy/
├── src/
│   ├── __tests__/       # Test files
│   ├── config.ts        # Environment configuration
│   ├── router.ts        # Model → backend routing logic
│   ├── proxy.ts         # HTTP forwarding, streaming
│   ├── logger.ts        # Request logging
│   ├── metrics.ts       # Log aggregation, analytics
│   ├── ui.ts            # Dashboard routes
│   ├── stats.ts         # CLI stats viewer
│   └── index.ts         # Server entry point
├── public/
│   └── index.html       # Dashboard UI
├── logs/                # Request logs (gitignored)
└── dist/                # Compiled JavaScript (gitignored)
```

## Making Changes

### Branch Strategy

1. Fork the repository
2. Create a feature branch from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Make your changes
4. Commit with clear messages:
   ```bash
   git commit -m "Add feature: Description of what you added"
   ```
5. Push to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```
6. Create a Pull Request

### Commit Message Guidelines

Use clear, descriptive commit messages:

- **Feature:** `Add feature: Implement health check endpoint`
- **Bug fix:** `Fix: Correct token extraction in SSE parser`
- **Docs:** `Docs: Update README with deployment instructions`
- **Refactor:** `Refactor: Simplify routing logic`
- **Test:** `Test: Add integration tests for proxy module`

### Code Style

- **TypeScript:** Use strict type checking (enabled in tsconfig.json)
- **Formatting:** Consistent with existing code (4-space indentation)
- **Naming:** camelCase for variables/functions, PascalCase for types/classes
- **Comments:** Only for non-obvious logic; avoid code-noise comments

## Testing

### Running Tests

```bash
# Run all tests once
pnpm test

# Run tests in watch mode during development
pnpm test:watch

# Run tests with coverage
pnpm test --coverage
```

### Writing Tests

Tests are located in `src/__tests__/`:

```typescript
import { describe, it, expect } from 'vitest';
import { yourFunction } from '../yourModule.js';

describe('yourModule', () => {
  it('should do something', () => {
    const result = yourFunction('input');
    expect(result).toBe('expected');
  });
});
```

### Test Guidelines

- Write tests for new features
- Update tests for bug fixes
- Aim for meaningful test coverage (not just percentage)
- Test edge cases and error conditions
- Mock external dependencies (config, file system, etc.)

## Pull Request Guidelines

### Before Submitting

- [ ] All tests pass (`pnpm test`)
- [ ] Type check passes (`pnpm typecheck`)
- [ ] Build succeeds (`pnpm build`)
- [ ] Code follows project style guidelines
- [ ] Tests added for new functionality
- [ ] Documentation updated (README, comments)
- [ ] Commits are clean and squashed if needed

### Pull Request Template

```markdown
## Description
Brief description of what this PR does and why.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How did you test this change?

## Checklist
- [ ] Tests pass locally
- [ ] Type check passes
- [ ] Documentation updated
- [ ] No merge conflicts
```

## Reporting Issues

### Bug Reports

Include:
- **Description:** Clear description of the bug
- **Steps to reproduce:** Minimal reproduction steps
- **Expected behavior:** What should happen
- **Actual behavior:** What actually happens
- **Environment:** Node version, OS, proxy version
- **Logs:** Relevant error messages or logs (redact API keys!)

### Feature Requests

Include:
- **Use case:** What problem would this solve?
- **Proposed solution:** How should it work?
- **Alternatives considered:** Other approaches you thought of
- **Context:** Why is this important?

## Development Guidelines

### Core Principles

1. **Strategic routing:** The proxy's purpose is smart delegation, not replacement
2. **Zero overhead:** Streaming should have minimal latency
3. **Transparency:** Log routing decisions clearly
4. **Reliability:** Fail gracefully, log errors, continue if possible

### When Adding Features

Consider:
- Does this align with the project's goal (strategic resource allocation)?
- Does it add complexity without sufficient value?
- Can it be configured rather than hardcoded?
- What are the performance implications?

### Router Logic Changes

The routing logic in `src/router.ts` is the core of the project. Changes here should:

- Maintain the `getBackend(model, headers)` signature
- Return backend info with `name`, `url`, and `authHeaders`
- Route Sonnet → Z.ai, Opus/Haiku → Anthropic (default behavior)
- Be well-tested with unit tests

### Adding New Backends

To add a new backend provider:

1. Add environment variables to `.env.example`
2. Update `src/config.ts` to load new variables
3. Update `src/router.ts` to include routing logic
4. Update `src/logger.ts` if backend name needs tracking
5. Update `src/metrics.ts` if backend needs separate tracking
6. Add tests for the new routing
7. Update README with configuration instructions

## Questions?

- **GitHub Issues:** https://github.com/piotrbuchman/claude-proxy/issues
- **GitHub Discussions:** https://github.com/piotrbuchman/claude-proxy/discussions

Thank you for contributing! 🚀
