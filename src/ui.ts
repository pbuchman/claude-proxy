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
}
