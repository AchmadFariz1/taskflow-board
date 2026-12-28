import axios from 'axios';

import { createDemoAdapter } from './demoApi';

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
export const isDemoMode =
  !configuredApiUrl && !import.meta.env.DEV;

const axiosClient = axios.create({
  baseURL:
    configuredApiUrl ||
    (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api'),
  headers: {
    'Content-Type': 'application/json',
  },
});

if (isDemoMode) {
  axiosClient.defaults.adapter = createDemoAdapter();
}

// Sisipkan JWT token pada setiap request jika tersedia
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('taskflow_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Tangani respons 401 (token kedaluwarsa / tidak valid)
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
      const currentPath = window.location.pathname;
      const normalizedPath =
        basePath && currentPath.startsWith(basePath)
          ? currentPath.slice(basePath.length) || '/'
          : currentPath;
      const isAuthRoute =
        normalizedPath === '/login' || normalizedPath === '/register';

      if (!isAuthRoute) {
        localStorage.removeItem('taskflow_token');
        localStorage.removeItem('taskflow_user');
        window.dispatchEvent(new Event('taskflow:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
