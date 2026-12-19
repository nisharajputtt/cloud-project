const RAW_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const API_BASE = RAW_BASE.endsWith('/api') ? RAW_BASE : `${RAW_BASE}/api`;
export const HEALTH_URL = RAW_BASE.endsWith('/api') ? RAW_BASE.replace(/\/api$/, '/health') : `${RAW_BASE}/health`;

async function request(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
  } catch {
    throw new Error(`Could not reach the CloudZen backend at ${RAW_BASE}. Verify the server is running.`);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error || `Request failed with status ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    err.details = data?.details || null;
    throw err;
  }

  return data;
}

export const api = {
  checkHealth: () => request(HEALTH_URL),
  getRateCard: () => request(`${API_BASE}/rate-card`),
  getPresets: () => request(`${API_BASE}/presets`),
  recommend: (payload) => request(`${API_BASE}/advisor/recommend`, { method: 'POST', body: JSON.stringify(payload) }),
  estimateCost: (payload) => request(`${API_BASE}/cost/estimate`, { method: 'POST', body: JSON.stringify(payload) }),
  simulateAutoscale: (payload) => request(`${API_BASE}/autoscale/simulate`, { method: 'POST', body: JSON.stringify(payload) }),
  getScenarios: () => request(`${API_BASE}/scenarios`),
  createScenario: (payload) => request(`${API_BASE}/scenarios`, { method: 'POST', body: JSON.stringify(payload) }),
  updateScenario: (id, payload) => request(`${API_BASE}/scenarios/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteScenario: (id) => request(`${API_BASE}/scenarios/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
