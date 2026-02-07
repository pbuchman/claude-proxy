import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getBackend } from '../router.js';

vi.mock('../config.js', () => ({
  config: {
    zaiApiKey: 'test-zai-key',
    zaiBaseUrl: 'https://api.z.ai/api/anthropic',
    anthropicBaseUrl: 'https://api.anthropic.com',
  },
}));

describe('router', () => {
  describe('getBackend', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('routes sonnet models to Z.ai backend', () => {
      const result = getBackend('claude-sonnet-4-5', {});

      expect(result.name).toBe('zai');
      expect(result.url).toBe('https://api.z.ai/api/anthropic');
      expect(result.authHeaders).toEqual({ 'x-api-key': 'test-zai-key' });
    });

    it('routes opus models to anthropic backend', () => {
      const originalHeaders = { 'x-api-key': 'original-key' };
      const result = getBackend('claude-opus-4-6', originalHeaders);

      expect(result.name).toBe('anthropic');
      expect(result.url).toBe('https://api.anthropic.com');
      expect(result.authHeaders).toEqual({ 'x-api-key': 'original-key' });
    });

    it('routes haiku models to Z.ai with GLM-4.5-Air target model', () => {
      const originalHeaders = { 'x-api-key': 'original-key' };
      const result = getBackend('claude-haiku-4-5', originalHeaders);

      expect(result.name).toBe('zai');
      expect(result.url).toBe('https://api.z.ai/api/anthropic');
      expect(result.authHeaders).toEqual({ 'x-api-key': 'test-zai-key' });
      expect(result.targetModel).toBe('GLM-4.5-Air');
    });

    it('routes unknown models to anthropic backend', () => {
      const originalHeaders = { 'x-api-key': 'original-key' };
      const result = getBackend('claude-unknown-1-0', originalHeaders);

      expect(result.name).toBe('anthropic');
      expect(result.url).toBe('https://api.anthropic.com');
      expect(result.authHeaders).toEqual({ 'x-api-key': 'original-key' });
    });

    it('handles case insensitive model names', () => {
      const result1 = getBackend('CLAUDE-SONNET-4-20250514', {});
      const result2 = getBackend('Claude-Sonnet-4-20250514', {});
      const result3 = getBackend('claude-sonnet-4-5', {});

      expect(result1.name).toBe('zai');
      expect(result2.name).toBe('zai');
      expect(result3.name).toBe('zai');
    });

    it('preserves authorization header for anthropic backend', () => {
      const originalHeaders = {
        'authorization': 'Bearer token123',
        'x-api-key': 'key123'
      };
      const result = getBackend('claude-opus-4-6', originalHeaders);

      expect(result.authHeaders).toEqual({
        'authorization': 'Bearer token123',
        'x-api-key': 'key123'
      });
    });

    it('returns empty auth headers for anthropic when no auth provided', () => {
      const result = getBackend('claude-opus-4-6', {});

      expect(result.name).toBe('anthropic');
      expect(result.authHeaders).toEqual({});
    });

    it('substitutes Z.ai key for sonnet models regardless of original headers', () => {
      const originalHeaders = {
        'x-api-key': 'original-anthropic-key',
        'authorization': 'Bearer original-token'
      };
      const result = getBackend('claude-sonnet-4-5', originalHeaders);

      expect(result.authHeaders).toEqual({ 'x-api-key': 'test-zai-key' });
    });
  });
});
