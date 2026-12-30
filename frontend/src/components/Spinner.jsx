import './Spinner.css';

export function Spinner({ size = 'sm', label = 'Loading', className = '' }) {
  return (
    <span
      className={`ipdf-spinner ipdf-spinner--${size} ${className}`.trim()}
      role="status"
      aria-label={label}
    />
  );
}

export default Spinner;
