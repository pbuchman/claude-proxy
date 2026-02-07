import { FastifyInstance } from 'fastify';
import fastifyStatic from '@fastify/static';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { readLogs, aggregateDaily, aggregateWeekly, getSummary } from './metrics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export function registerUiRoutes(fastify: FastifyInstance) {
  const publicDir = join(__dirname, '..', 'public');

  fastify.register(fastifyStatic, {
    root: publicDir,
    prefix: '/ui/',
  });

  fastify.get('/ui', async (request, reply) => {
    return reply.redirect('/ui/');
  });

  fastify.get('/api/stats/summary', async (request, reply) => {
    const logs = readLogs();
    const summary = getSummary(logs);
    return summary;
  });

  fastify.get('/api/stats/daily', async (request, reply) => {
    const query = request.query as { days?: string };
    const days = parseInt(query.days || '14', 10);
    const logs = readLogs();
    const daily = aggregateDaily(logs, days);
    return { days: daily };
  });

  fastify.get('/api/stats/weekly', async (request, reply) => {
    const query = request.query as { weeks?: string };
    const weeks = parseInt(query.weeks || '8', 10);
    const logs = readLogs();
    const weekly = aggregateWeekly(logs, weeks);
    return { weeks: weekly };
  });

  fastify.get('/api/stats/backend-distribution', async (request, reply) => {
    const logs = readLogs();
    const summary = getSummary(logs);

    const anthropicTotal = summary.thisWeek.backends.anthropic.total_tokens;
    const zaiTotal = summary.thisWeek.backends.zai.total_tokens;
    const total = anthropicTotal + zaiTotal;

    if (total === 0) {
      return {
        anthropic: { tokens: 0, percentage: 0 },
        zai: { tokens: 0, percentage: 0 },
      };
    }

    return {
      anthropic: {
        tokens: anthropicTotal,
        percentage: (anthropicTotal / total) * 100,
      },
      zai: {
        tokens: zaiTotal,
        percentage: (zaiTotal / total) * 100,
      },
    };
  });

  fastify.get('/api/stats/last-24h', async (request, reply) => {
    const logs = readLogs();
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    let inputTokens = 0;
    let outputTokens = 0;
    let cacheCreationTokens = 0;
    let cacheReadTokens = 0;

    for (const log of logs) {
      const logDate = new Date(log.ts);
      if (logDate >= twentyFourHoursAgo) {
        inputTokens += log.input_tokens;
        outputTokens += log.output_tokens;
        cacheCreationTokens += log.cache_creation_input_tokens || 0;
        cacheReadTokens += log.cache_read_input_tokens || 0;
      }
    }

    const totalTokens = inputTokens + outputTokens + cacheCreationTokens + cacheReadTokens;

    return {
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cache_creation_tokens: cacheCreationTokens,
      cache_read_tokens: cacheReadTokens,
      total_tokens: totalTokens,
      input_percentage: totalTokens > 0 ? (inputTokens / totalTokens) * 100 : 0,
      output_percentage: totalTokens > 0 ? (outputTokens / totalTokens) * 100 : 0,
      cache_creation_percentage: totalTokens > 0 ? (cacheCreationTokens / totalTokens) * 100 : 0,
      cache_read_percentage: totalTokens > 0 ? (cacheReadTokens / totalTokens) * 100 : 0,
    };
  });

  fastify.get('/api/stats/last-24h-by-model', async (request, reply) => {
    const logs = readLogs();
    const now = new Date();
    const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const models: Record<string, { requests: number; input_tokens: number; output_tokens: number }> = {};

    for (const log of logs) {
      if (new Date(log.ts) < cutoff) continue;

      const m = log.model.toLowerCase();
      const key = m.includes('sonnet') ? 'sonnet'
        : m.includes('opus') ? 'opus'
        : m.includes('haiku') ? 'haiku'
        : 'other';

      if (!models[key]) models[key] = { requests: 0, input_tokens: 0, output_tokens: 0 };
      models[key].requests++;
      models[key].input_tokens += log.input_tokens;
      models[key].output_tokens += log.output_tokens;
    }

    return { models };
  });
}
