import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import Spinner from './Spinner.jsx';
import './Badge.css';

export function Badge({
  children,
  variant = 'neutral',
  dot = false,
  className = '',
  ...rest
}) {
  return (
    <span
      className={`ipdf-badge ipdf-badge--${variant} ${className}`.trim()}
      {...rest}
    >
      {dot && <span className="ipdf-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

const STATUS_CONFIG = {
  UPLOADED: {
    variant: 'info',
    label: 'Uploaded',
    icon: Clock,
  },
  PROCESSING: {
    variant: 'warning',
    label: 'Processing',
    spinner: true,
  },
  READY: {
    variant: 'success',
    label: 'Ready',
    icon: CheckCircle2,
  },
  FAILED: {
    variant: 'danger',
    label: 'Failed',
    icon: AlertCircle,
  },
};

export function StatusBadge({ status, title }) {
  const cfg = STATUS_CONFIG[status] ?? {
    variant: 'neutral',
    label: status || 'Unknown',
  };
  const Icon = cfg.icon;

  return (
    <Badge variant={cfg.variant} title={title}>
      {cfg.spinner ? (
        <Spinner size="xs" label="Processing" />
      ) : (
        Icon && <Icon size={12} aria-hidden="true" />
      )}
      <span>{cfg.label}</span>
    </Badge>
  );
}

export default Badge;
