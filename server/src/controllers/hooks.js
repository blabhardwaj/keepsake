import { takeHook } from '../services/hook.js';

export const intake = async ({ space, params, body }, res) => {
  const result = await takeHook(space, params.kind ?? 'sentry', body ?? {});
  res.status(result.saved.some((item) => item.created) ? 201 : 200);
  res.json(result);
};
