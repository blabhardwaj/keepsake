import { env } from '../config/env.js';
import { Incident } from '../models/Incident.js';

const MODEL = 'Xenova/all-MiniLM-L6-v2';
const THREADS = { intraOpNumThreads: 1, interOpNumThreads: 1 };
let loading;

const load = async () => {
  const { pipeline } = await import('@huggingface/transformers');
  return pipeline('feature-extraction', MODEL, {
    dtype: 'q8',
    session_options: THREADS,
  });
};

const start = () => {
  loading = load();
  loading.catch((err) => console.warn(`Meaning search is off: ${err.message}`));
  return loading;
};

export const warmModel = () => loading ?? start();

export const toText = ({ title, analysis = {}, summary, signature }) =>
  [title, summary ?? analysis.summary, signature]
    .filter(Boolean)
    .join('\n')
    .slice(0, 2000);

export const embed = async (text) => {
  if (env.EMBEDDINGS === 'off' || !text.trim()) return null;
  try {
    const run = await (loading ?? start());
    const output = await run(text, { pooling: 'mean', normalize: true });
    return Float32Array.from(output.data);
  } catch {
    return null;
  }
};

export const toBytes = (vector) =>
  vector && Buffer.from(vector.buffer, vector.byteOffset, vector.byteLength);

export const fromBytes = (stored) => {
  const bytes = Uint8Array.from(stored.buffer ?? stored);
  return new Float32Array(bytes.buffer);
};

export const cosine = (a, b) => {
  let sum = 0;
  for (let index = 0; index < a.length; index += 1) {
    sum += a[index] * (b[index] ?? 0);
  }
  return sum;
};

const BATCH = 20;

export const fillVectors = async () => {
  if (env.EMBEDDINGS === 'off') return 0;
  let filled = 0;
  for (;;) {
    const batch = await Incident.find({ vector: { $exists: false } })
      .select('title analysis.summary signature')
      .limit(BATCH)
      .lean();
    for (const incident of batch) {
      const vector = toBytes(await embed(toText(incident)));
      if (!vector) return filled;
      await Incident.updateOne({ _id: incident._id }, { vector });
      filled += 1;
    }
    if (batch.length < BATCH) return filled;
  }
};
