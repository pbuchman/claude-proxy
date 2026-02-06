import { config } from './config.js';

export interface Backend {
  name: 'anthropic' | 'zai';
  url: string;
  apiKey: string;
}

export function getBackend(model: string, originalApiKey: string): Backend {
  const normalizedModel = model.toLowerCase();

  if (normalizedModel.includes('sonnet')) {
    return {
      name: 'zai',
      url: config.zaiBaseUrl,
      apiKey: config.zaiApiKey,
    };
  }

  return {
    name: 'anthropic',
    url: config.anthropicBaseUrl,
    apiKey: originalApiKey,
  };
}
