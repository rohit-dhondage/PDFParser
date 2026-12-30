import { clearSession, createApiError } from '../client.js';
import { SEED_USER, delay, randomLatency } from './data.js';

const mockUsers = [
  {
    ...SEED_USER,
    password: 'password123',
  },
];

function createFakeToken(user) {
  const payload = btoa(
    JSON.stringify({ sub: user.id, email: user.email, iat: Date.now() })
  );
  return `mock.${payload}.sig`;
}

export async function register({ name, email, password }) {
  await delay(randomLatency(420, 820));

  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!name?.trim() || !normalizedEmail || !password || password.length < 6) {
    throw createApiError(
      400,
      'VALIDATION_ERROR',
      'Please provide a valid name, email, and a password of at least 6 characters.'
    );
  }

  if (mockUsers.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw createApiError(
      409,
      'EMAIL_ALREADY_EXISTS',
      'An account with this email already exists. Try signing in instead.'
    );
  }

  const user = {
    id: `usr_${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
  };
  mockUsers.push({ ...user, password });

  return {
    token: createFakeToken(user),
    user,
  };
}

export async function login({ email, password }) {
  await delay(randomLatency(380, 760));

  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw createApiError(
      400,
      'VALIDATION_ERROR',
      'Email and password are required.'
    );
  }

  // Allow any non-empty demo login with password >= 6 unless testing invalid@
  if (normalizedEmail.startsWith('invalid')) {
    throw createApiError(
      401,
      'INVALID_CREDENTIALS',
      'Incorrect email or password. Please try again.'
    );
  }

  const existing = mockUsers.find(
    (u) => u.email.toLowerCase() === normalizedEmail
  );

  const user = existing
    ? { id: existing.id, name: existing.name, email: existing.email }
    : {
        id: `usr_${Math.random().toString(36).slice(2, 9)}`,
        name: normalizedEmail
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase()),
        email: normalizedEmail,
      };

  if (existing && existing.password !== password && normalizedEmail === SEED_USER.email) {
    throw createApiError(
      401,
      'INVALID_CREDENTIALS',
      'Incorrect email or password. Demo password is "password123".'
    );
  }

  return {
    token: createFakeToken(user),
    user,
  };
}

export async function logout() {
  await delay(150);
  clearSession();
}
