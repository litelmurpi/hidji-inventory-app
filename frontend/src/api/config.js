const configuredUrl = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000'
).trim().replace(/\/+$/, '');

export const apiBaseUrl = configuredUrl.endsWith('/api/v1')
  ? configuredUrl
  : configuredUrl.endsWith('/api') ? configuredUrl + '/v1' : configuredUrl + '/api/v1';
