import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logRequest } from '../logger.js';
import { existsSync, readFileSync, rmSync } from 'fs';
import { join } from 'path';

const testLogDir = `/tmp/claude-proxy-test-logs-${process.pid}`;

vi.mock('../config.js', async () => ({
  config: {
    logDir: `/tmp/claude-proxy-test-logs-${process.pid}`,
    logLevel: 'info',
  },
}));

function lastLogEntry(): any {
  const content = readFileSync(join(testLogDir, 'requests.jsonl'), 'utf8');
  const lines = content.trim().split('\n');
  return JSON.parse(lines[lines.length - 1]);
}

describe('logger', () => {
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

    it('writes only usage fields to JSONL file', () => {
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

      expect(lastLogEntry()).toEqual({
        ts: '2026-02-07T10:00:00.000Z',
        model: 'claude-sonnet-4-5',
        backend: 'zai',
        input_tokens: 100,
        output_tokens: 50,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        status: 'success',
      });
    });

    it('does not write prompt, api_key, or latency to file', () => {
      logRequest({
        ts: '2026-02-07T10:00:00.000Z',
        model: 'claude-opus-4-6',
        backend: 'anthropic',
        input_tokens: 200,
        output_tokens: 100,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: 2000,
        status: 'success',
        prompt: 'Hello, how are you?',
        api_key: 'sk-ant-secret',
      });

      const parsed = lastLogEntry();

      expect(parsed.prompt).toBeUndefined();
      expect(parsed.api_key).toBeUndefined();
      expect(parsed.latency_ms).toBeUndefined();
    });

    it('logs error status to file', () => {
      logRequest({
        ts: '2026-02-07T10:00:00.000Z',
        model: 'claude-sonnet-4-5',
        backend: 'zai',
        input_tokens: 0,
        output_tokens: 0,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: 500,
        status: 'error',
        error: 'Connection timeout',
      });

      const parsed = lastLogEntry();

      expect(parsed.status).toBe('error');
      expect(parsed.error).toBeUndefined();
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
