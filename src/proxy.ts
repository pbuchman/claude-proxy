import { FastifyReply } from 'fastify';
import { Backend } from './router.js';
import { logger } from './logger.js';

export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
}

interface ProxyOptions {
  backend: Backend;
  body: any;
  headers: Record<string, string>;
}

const TIMEOUT_MS = 30000;

const FORWARDED_HEADERS = [
  'anthropic-version',
  'anthropic-beta',
  'anthropic-dangerous-direct-browser-access',
];

export async function proxyRequest(
  options: ProxyOptions,
  reply: FastifyReply
): Promise<TokenUsage> {
  const { backend, body, headers } = options;

  const upstreamHeaders: Record<string, string> = {
    'content-type': 'application/json',
    'x-api-key': backend.apiKey,
  };

  for (const header of FORWARDED_HEADERS) {
    if (headers[header]) {
      upstreamHeaders[header] = headers[header];
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const upstreamUrl = `${backend.url}/v1/messages`;

    logger.debug(
      { backend: backend.name, url: upstreamUrl, model: body.model },
      'Proxying request'
    );

    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'POST',
      headers: upstreamHeaders,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!upstreamResponse.ok) {
      const errorBody = await upstreamResponse.text();
      logger.warn(
        {
          backend: backend.name,
          status: upstreamResponse.status,
          error: errorBody,
        },
        'Upstream error response'
      );

      reply.code(upstreamResponse.status);
      reply.headers(Object.fromEntries(upstreamResponse.headers.entries()));
      reply.send(errorBody);

      throw new Error(`Upstream returned ${upstreamResponse.status}`);
    }

    reply.hijack();
    reply.raw.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      'connection': 'keep-alive',
    });

    const usage: TokenUsage = {
      input_tokens: 0,
      output_tokens: 0,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
    };
    let buffer = '';

    if (!upstreamResponse.body) {
      throw new Error('Upstream response has no body');
    }

    const reader = upstreamResponse.body.getReader();
    const decoder = new TextDecoder();

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        const chunk = decoder.decode(value, { stream: true });

        reply.raw.write(chunk);

        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const dataStr = line.substring(6).trim();
              if (dataStr === '[DONE]') continue;

              const data = JSON.parse(dataStr);

              if (data.type === 'message_start') {
                usage.input_tokens = data.message?.usage?.input_tokens || 0;
                usage.cache_creation_input_tokens = data.message?.usage?.cache_creation_input_tokens || 0;
                usage.cache_read_input_tokens = data.message?.usage?.cache_read_input_tokens || 0;
              } else if (data.type === 'message_delta') {
                usage.output_tokens = data.usage?.output_tokens || 0;
              }
            } catch (parseError) {
              logger.debug({ line }, 'Failed to parse SSE data line');
            }
          }
        }
      }

      reply.raw.end();

      if (usage.input_tokens === 0 && usage.output_tokens === 0) {
        logger.warn('No token usage found in stream');
      }

      return usage;
    } catch (streamError) {
      logger.error({ error: streamError }, 'Error during stream processing');
      throw streamError;
    }
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error.name === 'AbortError') {
      logger.error({ backend: backend.name }, 'Request timeout');
      if (!reply.sent) {
        reply.code(504).send({ error: 'Gateway Timeout' });
      }
      throw new Error('Gateway Timeout');
    }

    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      logger.error({ backend: backend.name, error: error.message }, 'Connection failed');
      if (!reply.sent) {
        reply.code(502).send({ error: 'Bad Gateway' });
      }
      throw new Error('Bad Gateway');
    }

    if (!reply.sent) {
      reply.code(500).send({ error: 'Internal Server Error' });
    }

    throw error;
  }
}
