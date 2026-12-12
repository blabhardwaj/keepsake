import { env } from '../config/env.js';

const MODEL = 'Xenova/all-MiniLM-L6-v2';
let loading;

const load = async () => {
  const { pipeline } = await import('@huggingface/transformers');
  return pipeline('feature-extraction', MODEL, { dtype: 'q8' });
};

const start = () => {
  loading = load();
  loading.catch((err) => console.warn(`Meaning search is off: ${err.message}`));
  return loading;
};

export const toText = ({ title, summary, signature }) =>
  [title, summary, signature].filter(Boolean).join('\n').slice(0, 2000);

export const embed = async (text) => {
  if (env.EMBEDDINGS === 'off' || !text.trim()) return null;
  try {
    const run = await (loading ?? start());
    const output = await run(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
  } catch {
    return null;
  }
};

export const cosine = (a, b) =>
  a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0);
