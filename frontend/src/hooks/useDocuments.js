import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteDocument,
  listDocuments,
  uploadDocument,
} from '../api/index.js';

const POLL_INTERVAL_MS = 3000;

/**
 * Manages the user's documents list, upload/delete operations, and smart polling.
 * Polls GET /documents every 3 s ONLY while at least one document is PROCESSING,
 * and stops automatically once none remain in PROCESSING state.
 */
export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const list = await listDocuments();
      if (!mountedRef.current) return;
      setDocuments(Array.isArray(list) ? list : []);
      setError(null);
    } catch (err) {
      if (!mountedRef.current) return;
      if (!silent) {
        setError(err);
      }
    } finally {
      if (mountedRef.current && !silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    listDocuments()
      .then((list) => {
        if (!active) return;
        setDocuments(Array.isArray(list) ? list : []);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const hasProcessing = useMemo(
    () => documents.some((doc) => doc.status === 'PROCESSING'),
    [documents]
  );

  // Conditional polling: only active while at least one document is PROCESSING.
  useEffect(() => {
    if (!hasProcessing) return;

    const timer = setInterval(() => {
      refresh({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [hasProcessing, refresh]);

  const upload = useCallback(async (file, onProgress) => {
    const created = await uploadDocument(file, onProgress);
    if (mountedRef.current && created) {
      setDocuments((prev) => [
        created,
        ...prev.filter((d) => d.id !== created.id),
      ]);
    }
    return created;
  }, []);

  const remove = useCallback(async (id) => {
    await deleteDocument(id);
    if (mountedRef.current) {
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    }
  }, []);

  return {
    documents,
    loading,
    error,
    isPolling: hasProcessing,
    refresh,
    upload,
    remove,
  };
}

export default useDocuments;
