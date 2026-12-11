import Groq from 'groq-sdk';
import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { errorLine } from '../utils/fingerprint.js';
import { analysisReply, postmortemReply } from '../validators/groq.js';
import { ANALYZE, POSTMORTEM } from './prompts.js';

const client = new Groq({
  apiKey: env.GROQ_API_KEY,
  timeout: 15_000,
  maxRetries: 0,
});

const complete = async (messages, maxTokens) => {
  try {
    const reply = await client.chat.completions.create({
      model: env.GROQ_MODEL,
      messages,
      response_format: { type: 'json_object' },
      temperature: 0.2,
      max_completion_tokens: maxTokens,
      reasoning_effort: 'low',
    });
    return reply.choices[0]?.message?.content ?? '';
  } catch (err) {
    if (err.error?.error?.code === 'json_validate_failed') return '';
    throw err;
  }
};

const parseReply = (content, schema) => {
  try {
    const result = schema.safeParse(JSON.parse(content));
    return result.success
      ? { data: result.data }
      : { problem: z.prettifyError(result.error) };
  } catch {
    return { problem: 'It was not valid JSON.' };
  }
};

const askJson = async (system, user, schema, maxTokens) => {
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
  const first = parseReply(await complete(messages, maxTokens), schema);
  if (first.data) return first.data;

  const content = `Your last reply was rejected: ${first.problem}\nReply again with the complete JSON object.`;
  const retry = [...messages, { role: 'user', content }];
  const second = parseReply(await complete(retry, maxTokens), schema);
  if (second.data) return second.data;
  throw new Error(`Invalid reply after one retry: ${second.problem}`);
};

const shorten = (log) =>
  log.length > 6000 ? `${log.slice(0, 4000)}\n...\n${log.slice(-2000)}` : log;

const wrap = (tag, content) =>
  `<${tag}>\n${content.replaceAll(`</${tag}>`, '')}\n</${tag}>`;

const toFallback = (log) => ({
  title: errorLine(log).slice(0, 120),
  service: 'unknown',
  errorType: '',
  severity: 'medium',
  summary: '',
  likelyCauses: [],
  suggestedChecks: [],
  keywords: [],
  aiStatus: 'fallback',
});

export const analyze = async ({ log, environment, source }) => {
  const context = `Environment: ${environment}\nSource: ${source}`;
  const prompt = `${context}\n${wrap('log', shorten(log))}`;
  try {
    const data = await askJson(ANALYZE, prompt, analysisReply, 1500);
    return { ...data, aiStatus: 'ok', model: env.GROQ_MODEL };
  } catch (err) {
    console.error(`Groq analysis failed: ${err.message}`);
    return toFallback(log);
  }
};

export const draftPostmortem = async (facts) => {
  const prompt = wrap('facts', JSON.stringify(facts, null, 2));
  try {
    return await askJson(POSTMORTEM, prompt, postmortemReply, 3000);
  } catch (err) {
    console.error(`Groq postmortem failed: ${err.message}`);
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      'The AI draft is unavailable right now. You can write the postmortem yourself.',
    );
  }
};
