import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_URL } from './config';
import { getSession, clearSession } from './session';

let onUnauthorizedCallback: (() => void) | null = null;

export function setOnUnauthorizedCallback(cb: () => void) {
  onUnauthorizedCallback = cb;
}

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 15000
});

// In-memory token cache for faster synchronous header attachment
let cachedToken: string | null = null;

export function setCachedToken(token: string | null) {
  cachedToken = token;
}

// Request Interceptor: attach token
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    let token = cachedToken;
    if (!token) {
      const session = await getSession();
      token = session.token;
      if (token) cachedToken = token;
    }

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: handle 401 logout
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response && error.response.status === 401) {
      cachedToken = null;
      await clearSession();
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
