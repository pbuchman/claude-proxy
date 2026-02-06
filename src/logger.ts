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

function ensureLogDirectory(): void {
  if (!existsSync(config.logDir)) {
    mkdirSync(config.logDir, { recursive: true });
  }
}

export function logRequest(data: RequestLog): void {
  ensureLogDirectory();

  const logFilePath = join(config.logDir, 'requests.jsonl');
  const logLine = JSON.stringify(data) + '\n';

  try {
    appendFileSync(logFilePath, logLine, 'utf8');
  } catch (error) {
    consoleLogger.error({ error }, 'Failed to write to JSONL log file');
  }

  if (data.status === 'success') {
    consoleLogger.info(
      {
        model: data.model,
        backend: data.backend,
        tokens: `${data.input_tokens}→${data.output_tokens}`,
        latency: `${data.latency_ms}ms`,
      },
      'Request completed'
    );
  } else {
    consoleLogger.error(
      {
        model: data.model,
        backend: data.backend,
        error: data.error,
        latency: `${data.latency_ms}ms`,
      },
      'Request failed'
    );
  }
}

export const logger = consoleLogger;
