import { vi } from 'vitest';

export const create = vi.fn();

export const replyText = (content) =>
  create.mockResolvedValueOnce({ choices: [{ message: { content } }] });

export const replyJson = (value) => replyText(JSON.stringify(value));

export const failWith = (status) =>
  create.mockRejectedValueOnce(
    Object.assign(new Error(`Groq ${status}`), { status }),
  );

export default class Groq {
  chat = { completions: { create } };
}
