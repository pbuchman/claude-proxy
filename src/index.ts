import Fastify from 'fastify';
import { config } from './config.js';
import { getBackend } from './router.js';
import { proxyRequest } from './proxy.js';
import { logRequest } from './logger.js';
import { logger } from './logger.js';
import { registerUiRoutes } from './ui.js';

const fastify = Fastify({
  logger: false,
  disableRequestLogging: true,
});

registerUiRoutes(fastify);

// Log all responses in one line with fixed-width columns
fastify.addHook('onResponse', async (request, reply) => {
  const time = reply.elapsedTime.toFixed(0);
  const method = request.method.padEnd(4);

  let modelName = '---';
  if (request.url === '/v1/messages' && request.body) {
    const body = request.body as any;
    const fullModel = body.model || '';

    // Extract short model name (sonnet, opus, haiku)
    if (fullModel.includes('sonnet')) modelName = 'sonnet';
    else if (fullModel.includes('opus')) modelName = 'opus';
    else if (fullModel.includes('haiku')) modelName = 'haiku';
    else if (fullModel) modelName = 'other';
  }

  const model = `[${modelName.padEnd(6)}]`;

  logger.info(`${model} ${method} ${request.url} - ${reply.statusCode} (${time}ms)`);
});

fastify.post('/v1/messages', async (request, reply) => {
  const startTime = Date.now();
  const apiKey = request.headers['x-api-key'] as string;

  if (!apiKey) {
    return reply.code(401).send({ error: 'Missing x-api-key header' });
  }

  const body = request.body as any;

  if (!body || !body.model) {
    return reply.code(400).send({ error: 'Missing model field in request body' });
  }

  const backend = getBackend(body.model, apiKey);

  try {
    const usage = await proxyRequest(
      {
        backend,
        body,
        headers: request.headers as Record<string, string>,
      },
      reply
    );

    const latency = Date.now() - startTime;

    logRequest({
      ts: new Date().toISOString(),
      model: body.model,
      backend: backend.name,
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
      cache_creation_input_tokens: usage.cache_creation_input_tokens,
      cache_read_input_tokens: usage.cache_read_input_tokens,
      latency_ms: latency,
      status: 'success',
    });
  } catch (error: any) {
    const latency = Date.now() - startTime;

    logRequest({
      ts: new Date().toISOString(),
      model: body.model,
      backend: backend.name,
      input_tokens: 0,
      output_tokens: 0,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
      latency_ms: latency,
      status: 'error',
      error: error.message || 'Unknown error',
    });
  }
});

fastify.get('/health', async (request, reply) => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
  };
});

fastify.setNotFoundHandler((request, reply) => {
  reply.code(404).send({
    error: 'Not Found',
    message: `Route ${request.method} ${request.url} not found`,
  });
});

async function start() {
  try {
    await fastify.listen({ port: config.port, host: config.host });

    const maskedKey = config.zaiApiKey.substring(0, 5) + '***';

    logger.info(
      { host: config.host, port: config.port },
      'Claude API Proxy server started'
    );
    logger.info(`Health check: http://${config.host}:${config.port}/health`);
    logger.info(`Dashboard: http://${config.host}:${config.port}/ui`);
    logger.info(`ZAI API key: ${maskedKey} (loaded)`);
  } catch (error) {
    logger.error({ error }, 'Failed to start server');
    process.exit(1);
  }
}

function shutdown() {
  logger.info('Shutting down server...');
  fastify.close().then(
    () => {
      logger.info('Server closed');
      process.exit(0);
    },
    (err) => {
      logger.error({ error: err }, 'Error during shutdown, forcing exit');
      process.exit(1);
    }
  );

  // Force exit after 2 seconds if graceful shutdown fails
  setTimeout(() => {
    logger.warn('Forcing shutdown after timeout');
    process.exit(1);
  }, 2000);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.on('SIGHUP', shutdown); // Handle tsx watch restarts

start();
