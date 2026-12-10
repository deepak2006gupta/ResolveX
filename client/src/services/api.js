import axios from 'axios';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api', timeout: 15000, headers: { 'Content-Type': 'application/json' } });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('resolvex-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) window.dispatchEvent(new Event('resolvex:unauthorized'));
  return Promise.reject(error);
});

export function messageFromError(error) {
  return error.response?.data?.error || error.response?.data?.message || (error.code === 'ECONNABORTED' ? 'The request took too long. Try again.' : 'Unable to connect. Check your connection and retry.');
}
