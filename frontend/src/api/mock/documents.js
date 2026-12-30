import { createApiError } from '../client.js';
import {
  GENERIC_MINDMAP,
  SEED_DOCUMENTS,
  SEED_MINDMAPS,
  delay,
  randomLatency,
} from './data.js';

// In-memory store mutated by mock upload/delete so polling sees transitions.
let documents = SEED_DOCUMENTS.map((doc) => ({ ...doc }));
const processingTimers = new Map();

function scheduleProcessingTransition(docId, delayMs = 6500) {
  if (processingTimers.has(docId)) return;
  const timer = setTimeout(() => {
    documents = documents.map((doc) =>
      doc.id === docId && doc.status === 'PROCESSING'
        ? {
            ...doc,
            status: 'READY',
            pages: doc.pages || Math.floor(Math.random() * 24) + 8,
            errorMessage: null,
          }
        : doc
    );
    processingTimers.delete(docId);
  }, delayMs);
  processingTimers.set(docId, timer);
}

// Transition the initial seeded PROCESSING document after ~8s so polling is visible.
scheduleProcessingTransition('doc_104', 8000);

export async function listDocuments() {
  await delay(randomLatency(300, 620));
  return documents.map((doc) => ({ ...doc }));
}

export async function getDocument(id) {
  await delay(randomLatency(260, 480));
  const found = documents.find((doc) => doc.id === id);
  if (!found) {
    throw createApiError(
      404,
      'DOCUMENT_NOT_FOUND',
      'We could not find that document. It may have been deleted.'
    );
  }
  return { ...found };
}

export async function uploadDocument(file, onProgress) {
  if (!file) {
    throw createApiError(400, 'FILE_REQUIRED', 'Please choose a PDF file to upload.');
  }
  if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw createApiError(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Only PDF files are supported.'
    );
  }
  if (file.size > 20 * 1024 * 1024) {
    throw createApiError(
      413,
      'FILE_TOO_LARGE',
      'File exceeds the 20 MB maximum upload size.'
    );
  }

  // Smooth simulated upload progress from 0 -> 100%
  const steps = [14, 32, 54, 72, 88, 100];
  for (const pct of steps) {
    await delay(140 + Math.random() * 120);
    onProgress?.(pct);
  }

  const newDoc = {
    id: `doc_${Date.now()}`,
    filename: file.name,
    pages: Math.max(4, Math.min(86, Math.round(file.size / 42000) || 12)),
    status: 'PROCESSING',
    errorMessage: null,
    createdAt: new Date().toISOString(),
  };

  documents = [newDoc, ...documents];
  scheduleProcessingTransition(newDoc.id, 6000);

  return { ...newDoc };
}

export async function deleteDocument(id) {
  await delay(randomLatency(300, 560));
  const exists = documents.some((doc) => doc.id === id);
  if (!exists) {
    throw createApiError(
      404,
      'DOCUMENT_NOT_FOUND',
      'This document has already been deleted.'
    );
  }
  const timer = processingTimers.get(id);
  if (timer) {
    clearTimeout(timer);
    processingTimers.delete(id);
  }
  documents = documents.filter((doc) => doc.id !== id);
}

export async function generateMindMap(id) {
  await delay(randomLatency(600, 1050));
  const doc = documents.find((d) => d.id === id);
  if (!doc) {
    throw createApiError(
      404,
      'DOCUMENT_NOT_FOUND',
      'Document not found when generating mind map.'
    );
  }
  if (doc.status !== 'READY') {
    throw createApiError(
      409,
      'DOCUMENT_NOT_READY',
      'The document is still processing. Please wait until it is ready.'
    );
  }

  const root = SEED_MINDMAPS[id] ?? GENERIC_MINDMAP(doc.filename);
  return { root: structuredClone(root) };
}
