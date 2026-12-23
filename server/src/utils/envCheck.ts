import { env } from '../config/env.js';

export interface RuntimeReadiness {
  nodeVersion: string;
  environment: string;
  aiMode: 'openai-live' | 'deterministic-demo';
  databaseConfigured: boolean;
}

/**
 * Inspect runtime environment configuration without exposing sensitive secret values.
 */
export function getRuntimeReadiness(): RuntimeReadiness {
  return {
    nodeVersion: process.version,
    environment: env.NODE_ENV,
    aiMode: env.hasOpenAI ? 'openai-live' : 'deterministic-demo',
    databaseConfigured: Boolean(env.DATABASE_URL),
  };
}
