import { apiRequest, apiUpload } from './client.js';

/**
 * Fetch all documents belonging to the current user.
 * GET /api/documents
 * @returns {Promise<import('./types.js').Document[]>}
 */
export function listDocuments() {
  return apiRequest('/documents', { method: 'GET' });
}

/**
 * Fetch metadata for a single document.
 * GET /api/documents/{id}
 * @param {string} id
 * @returns {Promise<import('./types.js').Document>}
 */
export function getDocument(id) {
  return apiRequest(`/documents/${encodeURIComponent(id)}`, { method: 'GET' });
}

/**
 * Upload a PDF file using multipart/form-data under the field name "file".
 * POST /api/documents
 * @param {File} file
 * @param {(percent: number) => void} [onProgress]
 * @returns {Promise<import('./types.js').Document>}
 */
export function uploadDocument(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);
  return apiUpload('/documents', formData, onProgress);
}

/**
 * Delete a document by ID.
 * DELETE /api/documents/{id} -> 204
 * @param {string} id
 * @returns {Promise<void>}
 */
export function deleteDocument(id) {
  return apiRequest(`/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/**
 * Generate (or retrieve) the hierarchical mind map for a document.
 * POST /api/documents/{id}/mindmap
 * @param {string} id
 * @returns {Promise<import('./types.js').MindMapResponse>}
 */
export function generateMindMap(id) {
  return apiRequest(`/documents/${encodeURIComponent(id)}/mindmap`, {
    method: 'POST',
  });
}
