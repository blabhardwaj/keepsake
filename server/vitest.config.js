import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    globalSetup: ['tests/globalDb.js'],
    hookTimeout: 120_000,
    testTimeout: 15_000,
    maxWorkers: 4,
    alias: {
      'groq-sdk': new URL('./tests/helpers/groqMock.js', import.meta.url)
        .pathname,
      '@huggingface/transformers': new URL(
        './tests/helpers/embedMock.js',
        import.meta.url,
      ).pathname,
    },
    env: {
      MONGODB_URI: 'mongodb://127.0.0.1:27017/unused',
      GROQ_API_KEY: 'test',
      GROQ_MODEL: 'test-model',
      CLIENT_ORIGIN: 'http://localhost:5173',
      AI_RATE_LIMIT: '1000',
      LOGIN_RATE_LIMIT: '1000',
      EMBEDDINGS: 'off',
      SESSION_SECRET: 'test-session-secret-at-least-32-chars',
    },
  },
});
