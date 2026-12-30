import './EmptyState.css';

export function EmptyState({
  illustration = null,
  title,
  description,
  action = null,
  className = '',
}) {
  return (
    <div className={`ipdf-empty ${className}`.trim()}>
      {illustration && <div className="ipdf-empty__visual">{illustration}</div>}
      {title && <h3 className="ipdf-empty__title">{title}</h3>}
      {description && <p className="ipdf-empty__desc">{description}</p>}
      {action && <div className="ipdf-empty__action">{action}</div>}
    </div>
  );
}

export default EmptyState;
