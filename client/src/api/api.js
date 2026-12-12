export class ApiError extends Error {
  constructor(status, { code, message, details = [] }) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const OFFLINE = { code: 'NETWORK', message: "Can't reach the server." };
const TOKEN = 'keepsake-token';
export const LOCKED = 'keepsake-locked';

const toHeaders = (body) => {
  const token = localStorage.getItem(TOKEN);
  return {
    ...(body && { 'Content-Type': 'application/json' }),
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

const request = async (method, path, body) => {
  const res = await fetch(`/api${path}`, {
    method,
    headers: toHeaders(body),
    body: body && JSON.stringify(body),
  }).catch(() => null);
  if (!res) throw new ApiError(0, OFFLINE);
  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  const code = data?.error?.code;
  if (code === 'AUTH_REQUIRED' || code === 'PASSWORD_CHANGE') {
    if (code === 'AUTH_REQUIRED') localStorage.removeItem(TOKEN);
    window.dispatchEvent(new Event(LOCKED));
  }
  if (!res.ok || !data) throw new ApiError(res.status, data?.error ?? OFFLINE);
  return data;
};

const keep = (session) => {
  localStorage.setItem(TOKEN, session.token);
  return session.user;
};

export const hasToken = () => Boolean(localStorage.getItem(TOKEN));
export const logOut = () => localStorage.removeItem(TOKEN);
export const logIn = async (body) =>
  keep(await request('POST', '/login', body));
export const signUp = async (body) =>
  keep(await request('POST', '/signup', body));
export const getMe = async () => (await request('GET', '/me')).user;
export const changePassword = async (body) =>
  keep(await request('PUT', '/me/password', body));
export const getTeam = () => request('GET', '/team');
export const resetMember = (id) => request('POST', `/team/members/${id}/reset`);
export const removeMember = (id) => request('DELETE', `/team/members/${id}`);
export const newInvite = () => request('POST', '/team/invite');
export const newHookToken = () => request('POST', '/team/hook-token');
export const setSentry = (secret) => request('PUT', '/team/sentry', { secret });

const at = (id, action = '') => `/incidents/${id}${action}`;

export const getStats = (days = 14) => request('GET', `/stats?days=${days}`);
export const listIncidents = (query) => request('GET', `/incidents?${query}`);
export const getIncident = (id) => request('GET', at(id));
export const analyzeLog = (body) => request('POST', '/incidents/analyze', body);
export const saveIncident = (body) => request('POST', '/incidents', body);
export const linkIncident = (id, body) =>
  request('POST', at(id, '/occurrences'), body);
export const splitOut = (id, occurrence) =>
  request('POST', at(id, `/occurrences/${occurrence}/split`), {});
export const editIncident = (id, body) => request('PATCH', at(id), body);
export const resolve = (id, body) => request('PATCH', at(id, '/resolve'), body);
export const reopen = (id, body) => request('PATCH', at(id, '/reopen'), body);
export const removeIncident = (id) => request('DELETE', at(id));
export const draftReport = (id) => request('POST', at(id, '/postmortem'));
export const saveReport = (id, body) =>
  request('PUT', at(id, '/postmortem'), body);
