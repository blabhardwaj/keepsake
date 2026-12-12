import * as account from '../services/account.js';
import * as team from '../services/team.js';

export const signUp = async ({ valid: { body } }, res) =>
  res.status(201).json(await account.signUp(body));

export const logIn = async ({ valid: { body } }, res) =>
  res.json(await account.logIn(body));

export const me = ({ user }, res) => res.json({ user: account.toUser(user) });

export const password = async ({ user, valid: { body } }, res) =>
  res.json(await account.changePassword(user, body));

export const getTeam = async ({ user }, res) =>
  res.json(await team.getTeam(user));

export const reset = async ({ user, valid: { params } }, res) =>
  res.json(await team.resetMember(user, params.id));

export const remove = async ({ user, valid: { params } }, res) => {
  await team.removeMember(user, params.id);
  res.status(204).end();
};

export const invite = async ({ user }, res) =>
  res.json(await team.newInvite(user));

export const hookToken = async ({ user }, res) =>
  res.json(await team.newHookToken(user));

export const sentry = async ({ user, valid: { body } }, res) =>
  res.json(await team.setSentry(user, body));
