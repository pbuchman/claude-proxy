import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logRequest } from '../logger.js';
import { existsSync, readFileSync, rmSync, mkdirSync } from 'fs';
import { join } from 'path';

vi.mock('../config.js', () => ({
  config: {
    logDir: '/tmp/claude-proxy-test-logs',
    logLevel: 'info',
  },
}));

describe('logger', () => {
  const testLogDir = '/tmp/claude-proxy-test-logs';
  const testLogFile = join(testLogDir, 'requests.jsonl');

  beforeEach(() => {
    if (existsSync(testLogDir)) {
      rmSync(testLogDir, { recursive: true, force: true });
    }
  });

  afterEach(() => {
    if (existsSync(testLogDir)) {
      rmSync(testLogDir, { recursive: true, force: true });
    }
    vi.clearAllMocks();
  });

  describe('logRequest', () => {
    it('creates log directory if it does not exist', () => {
      expect(existsSync(testLogDir)).toBe(false);

      logRequest({
        ts: '2026-02-07T10:00:00.000Z',
        model: 'claude-sonnet-4-5',
        backend: 'zai',
        input_tokens: 100,
        output_tokens: 50,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: 1000,
        status: 'success',
      });

      expect(existsSync(testLogDir)).toBe(true);
    });

    it('writes JSONL format to file', () => {
      const logData = {
        ts: '2026-02-07T10:00:00.000Z',
        model: 'claude-sonnet-4-5',
        backend: 'zai' as const,
        input_tokens: 100,
        output_tokens: 50,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: 1000,
        status: 'success' as const,
      };

      logRequest(logData);

      const content = readFileSync(testLogFile, 'utf8');
      const parsed = JSON.parse(content.trim());

      expect(parsed).toEqual(logData);
    });

    it('includes prompt field if provided', () => {
      const logData = {
        ts: '2026-02-07T10:00:00.000Z',
        model: 'claude-opus-4-6',
        backend: 'anthropic' as const,
        input_tokens: 200,
        output_tokens: 100,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: 2000,
        status: 'success' as const,
        prompt: 'Hello, how are you?',
      };

      logRequest(logData);

      const content = readFileSync(testLogFile, 'utf8');
      const lines = content.trim().split('\n');
      const parsed = JSON.parse(lines[lines.length - 1]);

      expect(parsed.prompt).toBe('Hello, how are you?');
    });

    it('logs error status with error message', () => {
      const logData = {
        ts: '2026-02-07T10:00:00.000Z',
        model: 'claude-sonnet-4-5',
        backend: 'zai' as const,
        input_tokens: 0,
        output_tokens: 0,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: 500,
        status: 'error' as const,
        error: 'Connection timeout',
      };

      logRequest(logData);

      const content = readFileSync(testLogFile, 'utf8');
      const lines = content.trim().split('\n');
      const parsed = JSON.parse(lines[lines.length - 1]);

      expect(parsed.status).toBe('error');
      expect(parsed.error).toBe('Connection timeout');
    });

    it('appends multiple log entries', () => {
      logRequest({
        ts: '2026-02-07T10:00:00.000Z',
        model: 'claude-sonnet-4-5',
        backend: 'zai',
        input_tokens: 100,
        output_tokens: 50,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: 1000,
        status: 'success',
      });

      logRequest({
        ts: '2026-02-07T10:05:00.000Z',
        model: 'claude-opus-4-6',
        backend: 'anthropic',
        input_tokens: 200,
        output_tokens: 100,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: 2000,
        status: 'success',
      });

      const content = readFileSync(testLogFile, 'utf8');
      const lines = content.trim().split('\n');

      expect(lines.length).toBe(2);
      expect(JSON.parse(lines[0]).model).toBe('claude-sonnet-4-5');
      expect(JSON.parse(lines[1]).model).toBe('claude-opus-4-6');
    });
  });
});
