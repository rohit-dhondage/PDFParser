import { apiRequest, clearSession } from './client.js';

/**
 * Register a new user account.
 * POST /api/auth/register
 * @param {{ name: string, email: string, password: string }} credentials
 * @returns {Promise<import('./types.js').AuthResponse>}
 */
export function register({ name, email, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    auth: false,
    body: { name, email, password },
  });
}

/**
 * Sign in an existing user.
 * POST /api/auth/login
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<import('./types.js').AuthResponse>}
 */
export function login({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
}

/**
 * Clear local authentication session.
 * JWT auth is stateless on the Spring Boot backend.
 */
export async function logout() {
  clearSession();
}
