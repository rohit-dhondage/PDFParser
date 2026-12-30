import { Calendar, FileText, MessageSquare, Trash2 } from 'lucide-react';
import { StatusBadge } from './Badge.jsx';
import Button from './Button.jsx';
import Card from './Card.jsx';
import IconButton from './IconButton.jsx';
import './DocumentCard.css';

function formatDate(isoString) {
  if (!isoString) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function DocumentCard({ document: doc, onOpenChat, onDelete }) {
  const isReady = doc.status === 'READY';
  const isFailed = doc.status === 'FAILED';

  return (
    <Card className="ipdf-doc-card" interactive padding="md" as="article">
      <div className="ipdf-doc-card__top">
        <div
          className={`ipdf-doc-card__icon ${isFailed ? 'ipdf-doc-card__icon--failed' : ''}`.trim()}
          aria-hidden="true"
        >
          <FileText size={20} />
        </div>
        <StatusBadge
          status={doc.status}
          title={doc.errorMessage || undefined}
        />
      </div>

      <div className="ipdf-doc-card__body">
        <h3 className="ipdf-doc-card__title" title={doc.filename}>
          {doc.filename}
        </h3>
        <div className="ipdf-doc-card__meta">
          <span className="ipdf-doc-card__meta-item">
            <FileText size={13} aria-hidden="true" />
            {doc.pages > 0 ? `${doc.pages} pages` : 'Pending pages'}
          </span>
          <span className="ipdf-doc-card__meta-item">
            <Calendar size={13} aria-hidden="true" />
            {formatDate(doc.createdAt)}
          </span>
        </div>
        {isFailed && doc.errorMessage && (
          <p className="ipdf-doc-card__error">{doc.errorMessage}</p>
        )}
      </div>

      <div className="ipdf-doc-card__footer">
        <Button
          size="sm"
          variant={isReady ? 'primary' : 'secondary'}
          disabled={!isReady}
          onClick={() => onOpenChat(doc)}
          iconLeft={<MessageSquare size={14} aria-hidden="true" />}
        >
          {doc.status === 'PROCESSING' ? 'Processing…' : 'Open chat'}
        </Button>

        <IconButton
          label={`Delete ${doc.filename}`}
          variant="danger"
          size="sm"
          onClick={() => onDelete(doc)}
        >
          <Trash2 size={15} />
        </IconButton>
      </div>
    </Card>
  );
}

export default DocumentCard;
