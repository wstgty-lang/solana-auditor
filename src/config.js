import 'dotenv/config';

export const config = {
  githubToken: process.env.GITHUB_TOKEN || '',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
  limits: {
    maxFiles: 250,
    maxFileBytes: 750_000,
    maxTotalBytes: 20_000_000,
    maxFindings: 250,
    maxLlmFindings: 25,
    timeoutMs: 30_000,
  },
  cache: {
    dir: 'cache',
    ttlMs: 24 * 60 * 60 * 1000,
  },
  exclusions: [
    'node_modules/', 'target/', 'vendor/', 'test/', 'tests/',
    '.git/', 'fixtures/', 'examples/', 'dist/', 'build/',
  ],
  rustExtensions: ['.rs'],
};
