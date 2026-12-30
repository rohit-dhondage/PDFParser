import * as appConfig from '../config.js';

/**
 * Runtime configuration.
 * Reads from src/config.js if populated; otherwise falls back to Vite env vars.
 * This keeps src/config.js untouched while letting VITE_USE_MOCK=false switch
 * directly to the real Spring Boot backend.
 */
// Access through a dynamic object so Vite/Rolldown stays warning-free while
// src/config.js is empty, yet picks up exports automatically once populated.
const cfg = Object(appConfig);

export const API_BASE_URL = (
  cfg['API_BASE_URL'] ??
  import.meta.env.VITE_API_BASE_URL ??
  '/api'
).replace(/\/+$/, '');

export const USE_MOCK =
  cfg['USE_MOCK'] !== undefined
    ? Boolean(cfg['USE_MOCK'])
    : import.meta.env.VITE_USE_MOCK !== 'false';

export const TOKEN_KEY = 'insightpdf_token';
export const USER_KEY = 'insightpdf_user';

let unauthorizedHandler = null;

/**
 * Register a callback (e.g. from AuthContext) invoked when any request gets 401.
 * @param {(() => void) | null} handler
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota/privacy-mode errors cleanly.
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage errors cleanly.
  }
}

/**
 * Build a normalized ApiError matching { status, code, message }.
 * @param {number} status
 * @param {string} code
 * @param {string} message
 * @returns {import('./types.js').ApiError}
 */
export function createApiError(status, code, message) {
  return {
    status: typeof status === 'number' ? status : 0,
    code: code || 'UNKNOWN_ERROR',
    message: message || 'Something went wrong. Please try again.',
  };
}

/**
 * Handle HTTP 401 consistently: clear token/user and navigate to /login.
 */
export function handleUnauthorized() {
  clearSession();
  if (typeof unauthorizedHandler === 'function') {
    unauthorizedHandler();
  }
  if (
    typeof window !== 'undefined' &&
    window.location.pathname !== '/login' &&
    window.location.pathname !== '/register'
  ) {
    window.location.assign('/login');
  }
}

/**
 * Build Authorization + default headers for requests.
 * @param {Record<string, string>} [extraHeaders]
 * @param {boolean} [includeAuth=true]
 * @returns {Record<string, string>}
 */
export function buildHeaders(extraHeaders = {}, includeAuth = true) {
  const headers = { ...extraHeaders };
  if (includeAuth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  return headers;
}

/**
 * Convert any HTTP Response error body into a normalized ApiError.
 * @param {Response} response
 * @returns {Promise<import('./types.js').ApiError>}
 */
export async function parseErrorResponse(response) {
  let payload = null;
  try {
    const text = await response.text();
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  return createApiError(
    payload?.status ?? response.status,
    payload?.code ?? `HTTP_${response.status}`,
    payload?.message ??
      response.statusText ??
      'The server returned an unexpected error.'
  );
}

/**
 * Configured HTTP client using fetch().
 * Adds Authorization header automatically, normalizes errors to
 * { status, code, message }, and redirects to /login on HTTP 401.
 *
 * @template T
 * @param {string} path - Relative path under API_BASE_URL (e.g. "/documents")
 * @param {RequestInit & { auth?: boolean }} [options]
 * @returns {Promise<T>}
 */
export async function apiRequest(path, options = {}) {
  const { auth = true, headers: customHeaders, body, ...rest } = options;

  const isJsonBody =
    body !== undefined &&
    body !== null &&
    !(body instanceof FormData) &&
    typeof body !== 'string';

  const headers = buildHeaders(
    isJsonBody
      ? { 'Content-Type': 'application/json', ...customHeaders }
      : customHeaders,
    auth
  );

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
      body: isJsonBody ? JSON.stringify(body) : body,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw createApiError(0, 'ABORTED', 'Request was cancelled.');
    }
    throw createApiError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the server. Please check your connection and try again.'
    );
  }

  if (response.status === 401 && auth) {
    const error = await parseErrorResponse(response);
    handleUnauthorized();
    throw error;
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();
  if (!text) return undefined;

  try {
    return JSON.parse(text);
  } catch {
    throw createApiError(
      response.status,
      'INVALID_RESPONSE',
      'Received an invalid response from the server.'
    );
  }
}

/**
 * Upload multipart FormData with real upload progress via XMLHttpRequest.
 * Normalized to the same { status, code, message } error contract.
 *
 * @template T
 * @param {string} path
 * @param {FormData} formData
 * @param {(percent: number) => void} [onProgress]
 * @returns {Promise<T>}
 */
export function apiUpload(path, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}${path}`);

    const token = getToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    if (typeof onProgress === 'function') {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      let payload = null;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        payload = null;
      }

      if (xhr.status === 401) {
        handleUnauthorized();
        reject(
          createApiError(
            401,
            payload?.code ?? 'UNAUTHORIZED',
            payload?.message ?? 'Your session has expired. Please sign in again.'
          )
        );
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload);
        return;
      }

      reject(
        createApiError(
          payload?.status ?? xhr.status,
          payload?.code ?? `HTTP_${xhr.status}`,
          payload?.message ?? 'Upload failed. Please try again.'
        )
      );
    };

    xhr.onerror = () => {
      reject(
        createApiError(
          0,
          'NETWORK_ERROR',
          'Network error while uploading the file. Please try again.'
        )
      );
    };

    xhr.onabort = () => {
      reject(createApiError(0, 'ABORTED', 'Upload was cancelled.'));
    };

    xhr.send(formData);
  });
}
