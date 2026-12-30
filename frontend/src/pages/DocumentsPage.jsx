import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, RefreshCw, Search, X } from 'lucide-react';
import Button from '../components/Button.jsx';
import DocumentCard from '../components/DocumentCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import IconButton from '../components/IconButton.jsx';
import Input from '../components/Input.jsx';
import Layout from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import Skeleton from '../components/Skeleton.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';
import UploadDropzone from '../components/UploadDropzone.jsx';
import { useDocuments } from '../hooks/useDocuments.js';
import './DocumentsPage.css';

function EmptyDocsIllustration() {
  return (
    <svg
      width="124"
      height="96"
      viewBox="0 0 124 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="18"
        y="18"
        width="54"
        height="68"
        rx="8"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <rect
        x="42"
        y="8"
        width="60"
        height="76"
        rx="10"
        fill="var(--color-surface)"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.75"
      />
      <rect x="54" y="24" width="36" height="6" rx="3" fill="currentColor" fillOpacity="0.25" />
      <rect x="54" y="36" width="28" height="5" rx="2.5" fill="currentColor" fillOpacity="0.16" />
      <rect x="54" y="47" width="34" height="5" rx="2.5" fill="currentColor" fillOpacity="0.16" />
      <rect x="54" y="58" width="22" height="5" rx="2.5" fill="currentColor" fillOpacity="0.16" />
      <circle cx="94" cy="70" r="14" fill="currentColor" />
      <path
        d="M94 64v12M88 70h12"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DocumentsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { documents, loading, error, isPolling, refresh, upload, remove } =
    useDocuments();

  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFile, setUploadingFile] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredDocuments = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (doc) =>
        doc.filename.toLowerCase().includes(q) ||
        doc.status.toLowerCase().includes(q)
    );
  }, [documents, query]);

  const handleUpload = async (file) => {
    setUploading(true);
    setUploadProgress(0);
    setUploadingFile(file.name);
    try {
      await upload(file, (pct) => setUploadProgress(pct));
      toast.success(
        `${file.name} uploaded and queued for indexing.`,
        'Upload complete'
      );
    } catch (err) {
      toast.error(
        err?.message || 'Upload failed. Please try again.',
        'Upload failed'
      );
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setUploadingFile('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await remove(pendingDelete.id);
      toast.success(
        `${pendingDelete.filename} has been removed.`,
        'Document deleted'
      );
      setPendingDelete(null);
    } catch (err) {
      toast.error(
        err?.message || 'Unable to delete document. Please try again.',
        'Delete failed'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout>
      <div className="ipdf-docs">
        <header className="ipdf-docs__header">
          <div>
            <div className="ipdf-docs__title-row">
              <h1 className="ipdf-docs__title">Documents</h1>
              {isPolling && (
                <span className="ipdf-docs__polling-pill">
                  <Spinner size="xs" label="Syncing document status" />
                  <span>Indexing in progress</span>
                </span>
              )}
            </div>
            <p className="ipdf-docs__subtitle">
              Upload PDFs, track processing status, and launch AI chats with
              cited answers.
            </p>
          </div>

          <div className="ipdf-docs__search">
            <Input
              type="search"
              placeholder="Search documents…"
              aria-label="Search documents"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              iconLeft={<Search size={15} />}
              actionRight={
                query ? (
                  <IconButton
                    label="Clear search"
                    size="sm"
                    onClick={() => setQuery('')}
                  >
                    <X size={14} />
                  </IconButton>
                ) : null
              }
            />
          </div>
        </header>

        <UploadDropzone
          onUpload={handleUpload}
          uploading={uploading}
          progress={uploadProgress}
          uploadingFile={uploadingFile}
        />

        {error && (
          <div className="ipdf-docs__error-banner" role="alert">
            <div className="ipdf-docs__error-info">
              <AlertCircle size={18} aria-hidden="true" />
              <div>
                <strong>Could not load documents</strong>
                <div>
                  {error.message || 'Please check your connection and retry.'}
                </div>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => refresh()}
              iconLeft={<RefreshCw size={14} aria-hidden="true" />}
            >
              Retry
            </Button>
          </div>
        )}

        <section aria-label="Uploaded PDF documents">
          {loading ? (
            <div className="ipdf-docs__grid" aria-busy="true" aria-label="Loading documents">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="ipdf-docs__skeleton-card">
                  <div className="ipdf-docs__skeleton-row">
                    <Skeleton width={42} height={42} variant="rect" />
                    <Skeleton width={82} height={24} variant="circle" />
                  </div>
                  <Skeleton width="82%" height={18} />
                  <Skeleton width="54%" height={14} />
                  <div className="ipdf-docs__skeleton-row">
                    <Skeleton width={104} height={32} variant="rect" />
                    <Skeleton width={28} height={28} variant="rect" />
                  </div>
                </div>
              ))}
            </div>
          ) : documents.length === 0 && !error ? (
            <EmptyState
              illustration={<EmptyDocsIllustration />}
              title="No documents yet"
              description="Upload your first PDF above to start asking questions, verifying page citations, and generating mind maps."
              action={
                <Button
                  variant="primary"
                  onClick={() =>
                    document.querySelector('.ipdf-dropzone')?.click()
                  }
                >
                  Upload your first PDF
                </Button>
              }
            />
          ) : filteredDocuments.length === 0 ? (
            <EmptyState
              title="No matching documents"
              description={`No PDFs matched "${query}". Try a different filename or clear the filter.`}
              action={
                <Button variant="secondary" onClick={() => setQuery('')}>
                  Clear search
                </Button>
              }
            />
          ) : (
            <>
              <div className="ipdf-docs__section-head" style={{ marginBottom: 'var(--space-3)' }}>
                <span className="ipdf-docs__section-title">Your library</span>
                <span className="ipdf-docs__count">
                  {filteredDocuments.length}{' '}
                  {filteredDocuments.length === 1 ? 'document' : 'documents'}
                </span>
              </div>
              <div className="ipdf-docs__grid">
                {filteredDocuments.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    document={doc}
                    onOpenChat={(d) => navigate(`/documents/${d.id}/chat`)}
                    onDelete={(d) => setPendingDelete(d)}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        <Modal
          open={Boolean(pendingDelete)}
          onClose={() => {
            if (!deleting) setPendingDelete(null);
          }}
          title="Delete document?"
          footer={
            <>
              <Button
                variant="secondary"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={deleting}
                onClick={handleConfirmDelete}
              >
                Delete PDF
              </Button>
            </>
          }
        >
          <p>
            Are you sure you want to delete{' '}
            <strong>{pendingDelete?.filename}</strong>? Its chat history and
            generated mind map will also be removed. This action cannot be
            undone.
          </p>
        </Modal>
      </div>
    </Layout>
  );
}

export default DocumentsPage;
