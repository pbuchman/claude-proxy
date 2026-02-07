import { config } from './config.js';

export interface Backend {
  name: 'anthropic' | 'zai';
  url: string;
  authHeaders: Record<string, string>;
  targetModel?: string;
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

  if (normalizedModel.includes('haiku')) {
    return {
      name: 'zai',
      url: config.zaiBaseUrl,
      authHeaders: { 'x-api-key': config.zaiApiKey },
      targetModel: 'GLM-4.5-Air',
    };
  }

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
