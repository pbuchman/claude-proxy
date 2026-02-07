import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getWeekStart, aggregateDaily, aggregateWeekly, getSummary } from '../metrics.js';
import { existsSync, rmSync, mkdirSync } from 'fs';
import { join } from 'path';

vi.mock('../config.js', () => ({
  config: {
    logDir: '/tmp/claude-proxy-test-logs',
    weekStartDay: 4, // Thursday
    weekStartHour: 22,
  },
}));

describe('metrics', () => {
  const testLogDir = '/tmp/claude-proxy-test-logs';

  beforeEach(() => {
    if (existsSync(testLogDir)) {
      rmSync(testLogDir, { recursive: true, force: true });
    }
    mkdirSync(testLogDir, { recursive: true });
    vi.resetModules();
  });

  afterEach(() => {
    if (existsSync(testLogDir)) {
      rmSync(testLogDir, { recursive: true, force: true });
    }
    vi.clearAllMocks();
  });

  describe('getWeekStart', () => {
    it('returns the most recent week boundary before the date', () => {
      const friday = new Date('2026-02-06T23:00:00.000Z');
      const weekStart = getWeekStart(friday, 4, 22);

      expect(weekStart.getDay()).toBe(4);
      expect(weekStart.getHours()).toBe(22);
      expect(weekStart < friday).toBe(true);
    });

    it('handles exact boundary time', () => {
      const thursdayAt22 = new Date('2026-02-05T22:00:00.000Z');
      const weekStart = getWeekStart(thursdayAt22, 4, 22);

      expect(weekStart.getDay()).toBe(4);
      expect(weekStart.getHours()).toBe(22);
      expect(weekStart.getMinutes()).toBe(0);
      expect(weekStart.getSeconds()).toBe(0);
    });

    it('handles week boundary crossing different days', () => {
      const monday = new Date('2026-02-02T10:00:00.000Z');
      const weekStart = getWeekStart(monday, 4, 22);

      expect(weekStart.getDay()).toBe(4);
      expect(weekStart < monday).toBe(true);
    });
  });

  describe('aggregateDaily', () => {
    it('returns empty stats for days without logs', () => {
      const daily = aggregateDaily([], 7);

      expect(daily.length).toBe(7);
      expect(daily[0].backends.zai.input_tokens).toBe(0);
      expect(daily[0].backends.anthropic.input_tokens).toBe(0);
    });

    it('calculates total_tokens correctly', () => {
      const logs = [
        {
          ts: new Date().toISOString(),
          model: 'claude-sonnet-4-5',
          backend: 'zai' as const,
          input_tokens: 100,
          output_tokens: 50,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          latency_ms: 1000,
          status: 'success' as const,
        },
      ];

      const daily = aggregateDaily(logs, 1);
      expect(daily[0].backends.zai.total_tokens).toBe(150);
    });
  });

  describe('aggregateWeekly', () => {
    it('returns empty stats for weeks without logs', () => {
      const weekly = aggregateWeekly([], 4);

      expect(weekly.length).toBe(4);
      expect(weekly[0].backends.zai.input_tokens).toBe(0);
      expect(weekly[0].backends.anthropic.input_tokens).toBe(0);
    });
  });

  describe('getSummary', () => {
    it('returns zero counts for empty logs', () => {
      const summary = getSummary([]);

      expect(summary.today.requests).toBe(0);
      expect(summary.thisWeek.requests).toBe(0);
      expect(summary.totalRequests).toBe(0);
    });
  });
});
