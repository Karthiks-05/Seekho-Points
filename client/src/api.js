async function req(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || res.statusText);
  }
  return res.json();
}

export const api = {
  signup: (name, password) =>
    req('/api/users', { method: 'POST', body: JSON.stringify({ name, password }) }),
  login: (name, password) =>
    req('/api/login', { method: 'POST', body: JSON.stringify({ name, password }) }),
  summary: (userId) => req(`/api/users/${userId}/summary`),
  videos: (userId) => req(`/api/videos?userId=${userId}`),
  heartbeat: (userId, videoId, bucket) =>
    req('/api/heartbeat', { method: 'POST', body: JSON.stringify({ userId, videoId, bucket }) }),
  rewards: (userId) => req(`/api/rewards?userId=${userId}`),
  demoAdvance: (days = 1) =>
    req('/api/demo/advance', { method: 'POST', body: JSON.stringify({ days }) }),
  demoReset: () => req('/api/demo/reset', { method: 'POST' }),
};
