#!/usr/bin/env node

import { readLogs, getSummary } from './metrics.js';
import { config } from './config.js';

function formatNumber(num: number): string {
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(1) + 'M';
  } else if (num >= 1_000) {
    return (num / 1_000).toFixed(1) + 'K';
  }
  return num.toString();
}

function main() {
  console.log('=== Claude Proxy Stats ===\n');

  const logs = readLogs();

  if (logs.length === 0) {
    console.log('No requests logged yet.\n');
    console.log(`Start the proxy: pnpm dev`);
    console.log(`View dashboard: http://${config.host}:${config.port}/ui`);
    return;
  }

  const summary = getSummary(logs);

  console.log('Today:');
  console.log(`  Requests: ${summary.today.requests}`);
  console.log(
    `  Input tokens: ${formatNumber(summary.today.backends.anthropic.input_tokens + summary.today.backends.zai.input_tokens)}`
  );
  console.log(
    `  Output tokens: ${formatNumber(summary.today.backends.anthropic.output_tokens + summary.today.backends.zai.output_tokens)}`
  );
  console.log(
    `  Total tokens: ${formatNumber(summary.today.backends.anthropic.total_tokens + summary.today.backends.zai.total_tokens)}`
  );
  console.log(`    anthropic: ${formatNumber(summary.today.backends.anthropic.total_tokens)}`);
  console.log(`    zai: ${formatNumber(summary.today.backends.zai.total_tokens)}`);

  console.log('\nThis Week:');
  console.log(`  Requests: ${summary.thisWeek.requests}`);
  console.log(
    `  Input tokens: ${formatNumber(summary.thisWeek.backends.anthropic.input_tokens + summary.thisWeek.backends.zai.input_tokens)}`
  );
  console.log(
    `  Output tokens: ${formatNumber(summary.thisWeek.backends.anthropic.output_tokens + summary.thisWeek.backends.zai.output_tokens)}`
  );
  console.log(
    `  Total tokens: ${formatNumber(summary.thisWeek.backends.anthropic.total_tokens + summary.thisWeek.backends.zai.total_tokens)}`
  );
  console.log(`    anthropic: ${formatNumber(summary.thisWeek.backends.anthropic.total_tokens)}`);
  console.log(`    zai: ${formatNumber(summary.thisWeek.backends.zai.total_tokens)}`);

  console.log(`\nTotal requests logged: ${summary.totalRequests.toLocaleString()}`);
  console.log(`\nView detailed charts: http://${config.host}:${config.port}/ui`);
}

main();
