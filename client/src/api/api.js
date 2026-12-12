export class ApiError extends Error {
  constructor(status, { code, message, details = [] }) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const OFFLINE = { code: 'NETWORK', message: "Can't reach the server." };

const request = async (method, path, body) => {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  }).catch(() => null);
  if (!res) throw new ApiError(0, OFFLINE);
  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(res.status, data?.error ?? OFFLINE);
  return data;
};

const at = (id, action = '') => `/incidents/${id}${action}`;

export const getStats = (days = 14) => request('GET', `/stats?days=${days}`);
export const listIncidents = (query) => request('GET', `/incidents?${query}`);
export const getIncident = (id) => request('GET', at(id));
export const analyzeLog = (body) => request('POST', '/incidents/analyze', body);
export const saveIncident = (body) => request('POST', '/incidents', body);
export const linkIncident = (id, body) =>
  request('POST', at(id, '/occurrences'), body);
export const splitOut = (id, occurrence, body) =>
  request('POST', at(id, `/occurrences/${occurrence}/split`), body);
export const editIncident = (id, body) => request('PATCH', at(id), body);
export const resolve = (id, body) => request('PATCH', at(id, '/resolve'), body);
export const reopen = (id, body) => request('PATCH', at(id, '/reopen'), body);
export const removeIncident = (id) => request('DELETE', at(id));
export const draftReport = (id) => request('POST', at(id, '/postmortem'));
export const saveReport = (id, body) =>
  request('PUT', at(id, '/postmortem'), body);
