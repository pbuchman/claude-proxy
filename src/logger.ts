import pino from 'pino';
import { appendFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { config } from './config.js';

export interface RequestLog {
  ts: string;
  model: string;
  backend: 'anthropic' | 'zai';
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
  latency_ms: number;
  status: 'success' | 'error';
  error?: string;
  prompt?: string;
  api_key?: string;
}

const consoleLogger = pino({
  level: config.logLevel,
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss',
      ignore: 'pid,hostname',
      customLevels: 'trace:10,debug:20,info:30,warn:40,error:50,fatal:60',
      customColors: 'trace:gray,debug:blue,info:green,warn:yellow,error:red,fatal:red',
      levelFirst: false,
      messageFormat: '{msg}',
    },
  },
});

function shortModel(model: string): string {
  const m = model.toLowerCase();
  if (m.includes('sonnet')) return 'sonnet';
  if (m.includes('opus')) return 'opus';
  if (m.includes('haiku')) return 'haiku';
  return 'other';
}

function fmtTokens(n: number): string {
  if (n >= 10000) return (n / 1000).toFixed(0) + 'k';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

function ensureLogDirectory(): void {
  if (!existsSync(config.logDir)) {
    mkdirSync(config.logDir, { recursive: true });
  }
}

export function logRequest(data: RequestLog): void {
  ensureLogDirectory();

  const fileRecord: Record<string, any> = {
    ts: data.ts,
    model: data.model,
    backend: data.backend,
    input_tokens: data.input_tokens,
    output_tokens: data.output_tokens,
    cache_creation_input_tokens: data.cache_creation_input_tokens || 0,
    cache_read_input_tokens: data.cache_read_input_tokens || 0,
    status: data.status,
  };

  const logFilePath = join(config.logDir, 'requests.jsonl');
  try {
    appendFileSync(logFilePath, JSON.stringify(fileRecord) + '\n', 'utf8');
  } catch (error) {
    consoleLogger.error({ error }, 'Failed to write to JSONL log file');
  }

  const model = shortModel(data.model).padEnd(6);
  const backend = data.backend === 'anthropic' ? 'ant' : 'zai';
  const latency = `${data.latency_ms}ms`.padStart(7);
  const prompt = data.prompt ? `  "${data.prompt}"` : '';

  const key = data.api_key ? ` key:${data.api_key.substring(0, 5)}…${data.api_key.slice(-5)}` : '';

  if (data.status === 'success') {
    const cache =
      data.cache_read_input_tokens > 0 ? `,${fmtTokens(data.cache_read_input_tokens)}` : '';
    const tokens =
      `${fmtTokens(data.input_tokens)}→${fmtTokens(data.output_tokens)}${cache}`.padEnd(11);
    consoleLogger.info(`[${model}|${backend}]${key} ${tokens} ${latency}${prompt}`);
  } else {
    consoleLogger.error(
      `[${model}|${backend}]${key} ${'ERROR'.padEnd(11)} ${latency}  ${data.error}${prompt}`
    );
  }
}

export const logger = consoleLogger;
