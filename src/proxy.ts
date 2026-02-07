import { FastifyReply } from 'fastify';
import { Agent } from 'undici';
import { Backend } from './router.js';
import { logger } from './logger.js';

const dispatcher = new Agent({
  connections: 128,
  pipelining: 1,
  keepAliveTimeout: 60_000,
});

export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
}

interface ProxyOptions {
  backend: Backend;
  path: string;
  body: any;
  headers: Record<string, string>;
}

const TIMEOUT_MS = 900_000;

const FORWARDED_HEADERS = [
  'anthropic-version',
  'anthropic-beta',
  'anthropic-dangerous-direct-browser-access',
];

const STRIPPED_RESPONSE_HEADERS = new Set([
  'content-encoding',
  'content-length',
  'transfer-encoding',
]);

export async function proxyRequest(
  options: ProxyOptions,
  reply: FastifyReply
): Promise<TokenUsage> {
  const { backend, path, body, headers } = options;

  const upstreamHeaders: Record<string, string> = {
    'content-type': 'application/json',
    ...backend.authHeaders,
  };

  for (const header of FORWARDED_HEADERS) {
    if (headers[header]) {
      upstreamHeaders[header] = headers[header];
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const upstreamUrl = `${backend.url}${path}`;

    logger.debug(
      { backend: backend.name, url: upstreamUrl, model: body?.model },
      'Proxying request'
    );

    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'POST',
      headers: upstreamHeaders,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      dispatcher,
    } as any);

    clearTimeout(timeoutId);

    if (!upstreamResponse.ok) {
      const errorBody = await upstreamResponse.text();

      reply.code(upstreamResponse.status);
      for (const [key, value] of upstreamResponse.headers.entries()) {
        if (!STRIPPED_RESPONSE_HEADERS.has(key)) reply.header(key, value);
      }
      reply.send(errorBody);

      let detail = '';
      try { detail = JSON.parse(errorBody)?.error?.message || errorBody.slice(0, 200); } catch { detail = errorBody.slice(0, 200); }

      logger.error(
        {
          backend: backend.name,
          url: upstreamUrl,
          status: upstreamResponse.status,
          model: body?.model,
          error: detail,
        },
        'Upstream request failed'
      );

      throw new Error(`${upstreamResponse.status}: ${detail}`);
    }

    const contentType = upstreamResponse.headers.get('content-type') || '';
    const isStreaming = contentType.includes('text/event-stream');

    const usage: TokenUsage = {
      input_tokens: 0,
      output_tokens: 0,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
    };

    if (!isStreaming) {
      const responseBody = await upstreamResponse.text();
      reply.code(200);
      for (const [key, value] of upstreamResponse.headers.entries()) {
        if (!STRIPPED_RESPONSE_HEADERS.has(key)) reply.header(key, value);
      }
      reply.send(responseBody);
      return usage;
    }

    reply.hijack();
    reply.raw.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      'connection': 'keep-alive',
    });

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
      return usage;
    } catch (streamError) {
      throw streamError;
    }
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error.name === 'AbortError') {
      if (!reply.sent) {
        reply.code(504).send({ error: 'Gateway Timeout' });
      }
      throw new Error('Gateway Timeout');
    }

    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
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
