import { config } from './config.js';

export interface Backend {
  name: 'anthropic' | 'zai';
  url: string;
  authHeaders: Record<string, string>;
}

export function getBackend(model: string, originalHeaders: Record<string, string>): Backend {
  const normalizedModel = model.toLowerCase();

  if (normalizedModel.includes('sonnet')) {
    return {
      name: 'zai',
      url: config.zaiBaseUrl,
      authHeaders: { 'x-api-key': config.zaiApiKey },
    };
  }

  // Anthropic: pass through the original auth headers as-is
  const authHeaders: Record<string, string> = {};
  if (originalHeaders['x-api-key']) {
    authHeaders['x-api-key'] = originalHeaders['x-api-key'];
  }
  if (originalHeaders['authorization']) {
    authHeaders['authorization'] = originalHeaders['authorization'];
  }

  return {
    name: 'anthropic',
    url: config.anthropicBaseUrl,
    authHeaders,
  };
}
