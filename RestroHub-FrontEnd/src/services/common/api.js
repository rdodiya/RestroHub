import axios from 'axios';
import { clearAuthSession, getAccessToken } from './authStorage';
import { spamHeaders, isGuardedRequest, consumeTurnstileToken } from '../../utils/spamState';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8181/restroly',
});

// Add interceptor
api.interceptors.request.use(
  (config) => {
    const accessToken = getAccessToken();
    // Add token only for secure APIs
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    if (isGuardedRequest(config)) {
      Object.assign(
        config.headers,
        spamHeaders(import.meta.env.VITE_SPAM_PROTECTION_MODE || 'honeypot')
      );
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const SPAM_MODE = import.meta.env.VITE_SPAM_PROTECTION_MODE || 'honeypot';

api.interceptors.response.use(
  (response) => {
    if (isGuardedRequest(response.config)) consumeTurnstileToken(SPAM_MODE, window);
    return response;
  },
  (error) => {
    if (isGuardedRequest(error.config)) consumeTurnstileToken(SPAM_MODE, window);
    if (error.response?.status === 401) {
      // Log out only when the session is really gone (empty body or "Authentication required").
      // Any other 401 carries a specific message (e.g. wrong current password) and is shown to the
      // user instead of silently sending them to /login.
      const msg = error.response?.data?.message;
      const sessionLost = !msg || /^Authentication required/i.test(msg);
      if (sessionLost && !error.config?.url?.includes('/public/')) {
        clearAuthSession();
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';

/** One user-facing message for any failed API call: server message for 4xx, generic otherwise. */
export const getApiErrorMessage = (error) => {
  const status = error?.response?.status;
  const msg = error?.response?.data?.message;
  return status && status < 500 && msg ? msg : GENERIC_ERROR_MESSAGE;
};

export default api;
