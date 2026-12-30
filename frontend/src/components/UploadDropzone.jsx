import { useRef, useState } from 'react';
import { AlertCircle, FileUp, UploadCloud } from 'lucide-react';
import './UploadDropzone.css';

const MAX_BYTES = 20 * 1024 * 1024;

export function UploadDropzone({
  onUpload,
  uploading = false,
  progress = 0,
  uploadingFile = '',
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleFile = (file) => {
    if (!file) return;
    setLocalError('');

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      setLocalError('Please choose a valid PDF file (.pdf).');
      return;
    }

    if (file.size > MAX_BYTES) {
      setLocalError('File exceeds the 20 MB limit. Please upload a smaller PDF.');
      return;
    }

    onUpload?.(file);
  };

  const handleDrag = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (uploading) return;
    if (event.type === 'dragenter' || event.type === 'dragover') {
      setDragActive(true);
    } else if (event.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    if (uploading) return;
    const file = event.dataTransfer?.files?.[0];
    handleFile(file);
  };

  const triggerPicker = () => {
    if (uploading) return;
    inputRef.current?.click();
  };

  return (
    <div
      className={[
        'ipdf-dropzone',
        dragActive ? 'ipdf-dropzone--active' : '',
        uploading ? 'ipdf-dropzone--uploading' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="button"
      tabIndex={uploading ? -1 : 0}
      aria-label="Upload a PDF document"
      onClick={triggerPicker}
      onKeyDown={(e) => {
        if (!uploading && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          triggerPicker();
        }
      }}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          handleFile(file);
          e.target.value = '';
        }}
      />

      {uploading ? (
        <div className="ipdf-dropzone__progress-wrap">
          <div className="ipdf-dropzone__progress-meta">
            <span className="ipdf-dropzone__filename">
              Uploading {uploadingFile}…
            </span>
            <span>{progress}%</span>
          </div>
          <div
            className="ipdf-dropzone__track"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Upload progress"
          >
            <div
              className="ipdf-dropzone__bar"
              style={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
            />
          </div>
          <span className="ipdf-dropzone__hint">
            Indexing begins automatically once upload finishes
          </span>
        </div>
      ) : (
        <>
          <div className="ipdf-dropzone__icon" aria-hidden="true">
            {dragActive ? <FileUp size={24} /> : <UploadCloud size={24} />}
          </div>
          <div>
            <p className="ipdf-dropzone__title">
              Drop your PDF here, or <span>browse files</span>
            </p>
            <p className="ipdf-dropzone__hint">PDF up to 20 MB</p>
          </div>
          {localError && (
            <p className="ipdf-dropzone__error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>{localError}</span>
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default UploadDropzone;
