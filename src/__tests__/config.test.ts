import { describe, it, expect } from 'vitest';

describe('config', () => {
  it('config module exports expected structure', async () => {
    const { config } = await import('../config.js');

    expect(config).toHaveProperty('port');
    expect(config).toHaveProperty('host');
    expect(config).toHaveProperty('zaiApiKey');
    expect(config).toHaveProperty('zaiBaseUrl');
    expect(config).toHaveProperty('anthropicBaseUrl');
    expect(config).toHaveProperty('logDir');
    expect(config).toHaveProperty('logLevel');
    expect(config).toHaveProperty('weekStartDay');
    expect(config).toHaveProperty('weekStartHour');

    expect(typeof config.port).toBe('number');
    expect(typeof config.host).toBe('string');
    expect(typeof config.zaiApiKey).toBe('string');
    expect(typeof config.zaiBaseUrl).toBe('string');
    expect(typeof config.anthropicBaseUrl).toBe('string');
    expect(config.weekStartDay).toBeGreaterThanOrEqual(0);
    expect(config.weekStartDay).toBeLessThanOrEqual(6);
    expect(config.weekStartHour).toBeGreaterThanOrEqual(0);
    expect(config.weekStartHour).toBeLessThanOrEqual(23);
  });
});
