import axios from 'axios';

// localhost-first: same-origin /api via Vite proxy. Works with zero internet.
const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function backendFileUrl(filePath) {
  if (!filePath) return '';
  if (/^https?:\/\//.test(filePath) || filePath.startsWith('data:') || filePath.startsWith('blob:')) return filePath;
  // Backend serves uploads at http://<host>:5000/uploads — derive host dynamically.
  const host = window.location.hostname || 'localhost';
  const base = `${window.location.protocol}//${host}:5000`;
  return `${base}${filePath.startsWith('/') ? '' : '/'}${filePath}`;
}

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only force logout on a REAL 401 from the server — not on network/offline errors.
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
