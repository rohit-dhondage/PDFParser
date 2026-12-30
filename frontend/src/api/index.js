import { API_BASE_URL, USE_MOCK } from './client.js';
import * as realAuth from './auth.js';
import * as realDocuments from './documents.js';
import * as realChat from './chat.js';
import * as mockAuth from './mock/auth.js';
import * as mockDocuments from './mock/documents.js';
import * as mockChat from './mock/chat.js';

const authImpl = USE_MOCK ? mockAuth : realAuth;
const documentsImpl = USE_MOCK ? mockDocuments : realDocuments;
const chatImpl = USE_MOCK ? mockChat : realChat;

export const register = authImpl.register;
export const login = authImpl.login;
export const logout = authImpl.logout;

export const listDocuments = documentsImpl.listDocuments;
export const getDocument = documentsImpl.getDocument;
export const uploadDocument = documentsImpl.uploadDocument;
export const deleteDocument = documentsImpl.deleteDocument;
export const generateMindMap = documentsImpl.generateMindMap;

export const getHistory = chatImpl.getHistory;
export const streamAnswer = chatImpl.streamAnswer;

export { API_BASE_URL, USE_MOCK };
export {
  TOKEN_KEY,
  USER_KEY,
  clearSession,
  createApiError,
  getStoredUser,
  getToken,
  setSession,
  setUnauthorizedHandler,
} from './client.js';
