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
  forceCloseConnections: true,
  bodyLimit: 100 * 1024 * 1024,
});

registerUiRoutes(fastify);

function extractPromptSnippet(body: any, maxLen = 80): string {
  if (!body?.messages?.length) return '';

  for (let i = body.messages.length - 1; i >= 0; i--) {
    if (body.messages[i].role !== 'user') continue;

    const content = body.messages[i].content;
    let text = '';

    if (typeof content === 'string') {
      text = content;
    } else if (Array.isArray(content)) {
      const block = content.find((b: any) => b.type === 'text');
      text = block?.text || '';
    }

    text = text.replace(/\s+/g, ' ').trim();
    if (!text) continue;

    return text.length > maxLen ? text.substring(0, maxLen) + '...' : text;
  }

  return '';
}

function hasAuth(headers: Record<string, any>): boolean {
  return !!(headers['x-api-key'] || headers['authorization']);
}

// Proxy all /v1/* routes (messages, count_tokens, etc.)
fastify.all('/v1/*', async (request, reply) => {
  const startTime = Date.now();
  const headers = request.headers as Record<string, string>;

  if (!hasAuth(headers)) {
    logger.warn({ headers: Object.keys(headers) }, '401: no auth header');
    return reply.code(401).send({
      error: 'Missing authentication',
      message: 'Required header "x-api-key" or "authorization" not found. Include your API key in the request.',
    });
  }

  const body = request.body as any;
  const model = body?.model || '';

  if (!model) {
    logger.debug(
      { path: request.url, hasBody: !!body },
      'No model specified in request - using default routing'
    );
    // No model in body (e.g. count_tokens) - will use anthropic passthrough
  }

  const backend = getBackend(model, headers);
  const prompt = extractPromptSnippet(body);
  const apiKey = backend.name === 'anthropic' ? (headers['x-api-key'] || '') : '';

  try {
    const usage = await proxyRequest(
      {
        backend,
        path: request.url,
        body,
        headers,
      },
      reply
    );

    const latency = Date.now() - startTime;

    if (model) {
      logRequest({
        ts: new Date().toISOString(),
        model,
        backend: backend.name,
        input_tokens: usage.input_tokens,
        output_tokens: usage.output_tokens,
        cache_creation_input_tokens: usage.cache_creation_input_tokens,
        cache_read_input_tokens: usage.cache_read_input_tokens,
        latency_ms: latency,
        status: 'success',
        prompt,
        api_key: apiKey,
      });
    }
  } catch (error: any) {
    const latency = Date.now() - startTime;

    if (model) {
      logRequest({
        ts: new Date().toISOString(),
        model,
        backend: backend.name,
        input_tokens: 0,
        output_tokens: 0,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        latency_ms: latency,
        status: 'error',
        error: error.message || 'Unknown error',
        prompt,
        api_key: apiKey,
      });
    }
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

let shuttingDown = false;

function shutdown(signal: string) {
  if (shuttingDown) {
    process.exit(1);
  }
  shuttingDown = true;

  logger.info(`Shutting down (${signal})...`);

  setTimeout(() => process.exit(1), 2000).unref();

  fastify.close().then(
    () => process.exit(0),
    () => process.exit(1),
  );
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGHUP', () => shutdown('SIGHUP'));

start();
