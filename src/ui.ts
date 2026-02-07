import { FastifyInstance } from 'fastify';
import fastifyStatic from '@fastify/static';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { readLogs, getWeekStart } from './metrics.js';
import { config } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const MODELS = ['sonnet', 'opus', 'haiku'] as const;
const PROVIDERS = ['ant', 'zai'] as const;

function classifyModel(model: string): string {
  const m = model.toLowerCase();
  if (m.includes('sonnet')) return 'sonnet';
  if (m.includes('opus')) return 'opus';
  if (m.includes('haiku')) return 'haiku';
  return 'other';
}

function emptyTimeSeries(len: number) {
  return {
    requests: new Array(len).fill(0),
    input_tokens: new Array(len).fill(0),
    output_tokens: new Array(len).fill(0),
    cache_creation_input_tokens: new Array(len).fill(0),
    cache_read_input_tokens: new Array(len).fill(0),
  };
}

function emptyTotals() {
  return {
    requests: 0,
    input_tokens: 0,
    output_tokens: 0,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
  };
}

export function registerUiRoutes(fastify: FastifyInstance) {
  const publicDir = join(__dirname, '..', 'public');

  fastify.register(fastifyStatic, {
    root: publicDir,
    prefix: '/ui/',
  });

  fastify.get('/ui', async (request, reply) => {
    return reply.redirect('/ui/');
  });

  fastify.get('/api/stats/timeseries', async (request, _reply) => {
    const query = request.query as { period?: string };
    const period = query.period === 'week' ? 'week' : query.period === '3h' ? '3h' : '24h';
    const logs = readLogs();
    const now = new Date();

    interface Bucket {
      start: Date;
      end: Date;
      label: string;
    }
    const buckets: Bucket[] = [];

    if (period === '3h') {
      for (let i = 59; i >= 0; i--) {
        const start = new Date(now);
        start.setSeconds(0, 0);
        start.setMinutes(Math.floor(now.getMinutes() / 3) * 3 - i * 3);
        const end = new Date(start.getTime() + 3 * 60 * 1000);
        buckets.push({
          start,
          end,
          label: `${start.getHours().toString().padStart(2, '0')}:${start.getMinutes().toString().padStart(2, '0')}`,
        });
      }
    } else if (period === '24h') {
      for (let i = 23; i >= 0; i--) {
        const start = new Date(now);
        start.setMinutes(0, 0, 0);
        start.setHours(now.getHours() - i);
        const end = new Date(start.getTime() + 60 * 60 * 1000);
        buckets.push({ start, end, label: `${start.getHours().toString().padStart(2, '0')}:00` });
      }
    } else {
      const weekStart = getWeekStart(now, config.weekStartDay, config.weekStartHour);
      const firstDay = new Date(weekStart);
      firstDay.setHours(0, 0, 0, 0);
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      for (let i = 0; i < 7; i++) {
        const start = new Date(firstDay);
        start.setDate(start.getDate() + i);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        buckets.push({ start, end, label: `${days[start.getDay()]} ${start.getDate()}` });
      }
    }

    const n = buckets.length;
    const cutoff = buckets[0].start;

    const byModel: Record<string, ReturnType<typeof emptyTimeSeries>> = {};
    for (const m of MODELS) byModel[m] = emptyTimeSeries(n);

    const byProvider: Record<string, ReturnType<typeof emptyTimeSeries>> = {};
    for (const p of PROVIDERS) byProvider[p] = emptyTimeSeries(n);

    const totalsByModel: Record<string, ReturnType<typeof emptyTotals>> = {};
    for (const m of MODELS) totalsByModel[m] = emptyTotals();

    const totalsByProvider: Record<string, ReturnType<typeof emptyTotals>> = {};
    for (const p of PROVIDERS) totalsByProvider[p] = emptyTotals();

    for (const log of logs) {
      const logDate = new Date(log.ts);
      if (logDate < cutoff) continue;

      const model = classifyModel(log.model);
      if (!MODELS.includes(model as any)) continue;
      const provider = log.backend === 'anthropic' ? 'ant' : 'zai';

      const idx = buckets.findIndex((b) => logDate >= b.start && logDate < b.end);
      if (idx === -1) continue;

      byModel[model].requests[idx]++;
      byModel[model].input_tokens[idx] += log.input_tokens || 0;
      byModel[model].output_tokens[idx] += log.output_tokens || 0;
      byModel[model].cache_creation_input_tokens[idx] += log.cache_creation_input_tokens || 0;
      byModel[model].cache_read_input_tokens[idx] += log.cache_read_input_tokens || 0;

      byProvider[provider].requests[idx]++;
      byProvider[provider].input_tokens[idx] += log.input_tokens || 0;
      byProvider[provider].output_tokens[idx] += log.output_tokens || 0;
      byProvider[provider].cache_creation_input_tokens[idx] += log.cache_creation_input_tokens || 0;
      byProvider[provider].cache_read_input_tokens[idx] += log.cache_read_input_tokens || 0;

      totalsByModel[model].requests++;
      totalsByModel[model].input_tokens += log.input_tokens || 0;
      totalsByModel[model].output_tokens += log.output_tokens || 0;
      totalsByModel[model].cache_creation_input_tokens += log.cache_creation_input_tokens || 0;
      totalsByModel[model].cache_read_input_tokens += log.cache_read_input_tokens || 0;

      totalsByProvider[provider].requests++;
      totalsByProvider[provider].input_tokens += log.input_tokens || 0;
      totalsByProvider[provider].output_tokens += log.output_tokens || 0;
      totalsByProvider[provider].cache_creation_input_tokens +=
        log.cache_creation_input_tokens || 0;
      totalsByProvider[provider].cache_read_input_tokens += log.cache_read_input_tokens || 0;
    }

    return {
      labels: buckets.map((b) => b.label),
      byModel,
      byProvider,
      totals: { byModel: totalsByModel, byProvider: totalsByProvider },
    };
  });
}
