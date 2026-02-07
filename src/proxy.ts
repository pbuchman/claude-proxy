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

function stripThinkingBlocks(body: any): any {
  if (!body?.messages?.length) return body;

  const messages = body.messages.map((msg: any) => {
    if (msg.role !== 'assistant' || !Array.isArray(msg.content)) return msg;

    const filtered = msg.content.filter((block: any) => {
      if (block.type === 'thinking') return false;

      // Remove text blocks that are empty or contain only whitespace
      if (block.type === 'text') {
        return block.text && block.text.trim().length > 0;
      }

      return true;
    });

    if (filtered.length === msg.content.length) return msg;

    return { ...msg, content: filtered };
  });

  return { ...body, messages };
}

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

    const cleaned = stripThinkingBlocks(body);
    const upstreamBody =
      cleaned && backend.targetModel ? { ...cleaned, model: backend.targetModel } : cleaned;

    logger.debug(
      { backend: backend.name, url: upstreamUrl, model: upstreamBody?.model },
      'Proxying request'
    );

    const upstreamResponse = await fetch(upstreamUrl, {
      method: 'POST',
      headers: upstreamHeaders,
      body: upstreamBody ? JSON.stringify(upstreamBody) : undefined,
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
      try {
        detail = JSON.parse(errorBody)?.error?.message || errorBody.slice(0, 200);
      } catch {
        detail = errorBody.slice(0, 200);
      }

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

      try {
        const parsed = JSON.parse(responseBody);
        if (parsed.usage) {
          usage.input_tokens = parsed.usage.input_tokens || 0;
          usage.output_tokens = parsed.usage.output_tokens || 0;
          usage.cache_creation_input_tokens = parsed.usage.cache_creation_input_tokens || 0;
          usage.cache_read_input_tokens = parsed.usage.cache_read_input_tokens || 0;
        }
      } catch {
        // non-JSON response, skip usage extraction
      }

      return usage;
    }

    reply.hijack();
    reply.raw.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      connection: 'keep-alive',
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

              // Anthropic: cache tokens in message_start.message.usage,
              //            input/output tokens split across message_start + message_delta
              // Z.ai:     all tokens in message_delta.usage (message_start has zeros)
              // Merge both sources, latest non-zero wins.
              for (const u of [data.message?.usage, data.usage]) {
                if (!u) continue;
                if (u.input_tokens) usage.input_tokens = u.input_tokens;
                if (u.output_tokens) usage.output_tokens = u.output_tokens;
                if (u.cache_creation_input_tokens)
                  usage.cache_creation_input_tokens = u.cache_creation_input_tokens;
                if (u.cache_read_input_tokens)
                  usage.cache_read_input_tokens = u.cache_read_input_tokens;
              }
            } catch {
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
