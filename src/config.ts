import { config as dotenvConfig } from 'dotenv';
import { resolve } from 'path';

dotenvConfig({ override: true });

export interface Config {
  port: number;
  host: string;
  zaiApiKey: string;
  zaiBaseUrl: string;
  anthropicBaseUrl: string;
  logDir: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  weekStartDay: number;
  weekStartHour: number;
}

function validateUrl(url: string, name: string): void {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error(`${name} must use HTTP or HTTPS protocol`);
    }
  } catch (_error) {
    throw new Error(`${name} is not a valid URL: ${url}`);
  }
}

function validatePort(port: number): void {
  if (port < 1024 || port > 65535) {
    throw new Error(`PORT must be between 1024 and 65535, got ${port}`);
  }
}

function validateWeekConfig(day: number, hour: number): void {
  if (day < 0 || day > 6) {
    throw new Error(`WEEK_START_DAY must be 0-6 (Sunday=0), got ${day}`);
  }
  if (hour < 0 || hour > 23) {
    throw new Error(`WEEK_START_HOUR must be 0-23, got ${hour}`);
  }
}

function loadConfig(): Config {
  const port = parseInt(process.env.PORT || '3001', 10);
  const host = process.env.HOST || '127.0.0.1';
  const zaiApiKey = process.env.ZAI_API_KEY;
  const zaiBaseUrl = process.env.ZAI_BASE_URL || 'https://api.z.ai/api/anthropic';
  const anthropicBaseUrl = process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com';
  const logDir = resolve(process.env.LOG_DIR || './logs');
  const logLevel = (process.env.LOG_LEVEL || 'info') as Config['logLevel'];
  const weekStartDay = parseInt(process.env.WEEK_START_DAY || '4', 10);
  const weekStartHour = parseInt(process.env.WEEK_START_HOUR || '22', 10);

  if (!zaiApiKey) {
    throw new Error('ZAI_API_KEY environment variable is required');
  }

  validatePort(port);
  validateUrl(zaiBaseUrl, 'ZAI_BASE_URL');
  validateUrl(anthropicBaseUrl, 'ANTHROPIC_BASE_URL');
  validateWeekConfig(weekStartDay, weekStartHour);

  if (!['debug', 'info', 'warn', 'error'].includes(logLevel)) {
    throw new Error(`LOG_LEVEL must be one of: debug, info, warn, error`);
  }

  return {
    port,
    host,
    zaiApiKey,
    zaiBaseUrl,
    anthropicBaseUrl,
    logDir,
    logLevel,
    weekStartDay,
    weekStartHour,
  };
}

export const config: Config = loadConfig();
