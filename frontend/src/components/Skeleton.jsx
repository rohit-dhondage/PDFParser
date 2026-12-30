import './Skeleton.css';

export function Skeleton({
  width = '100%',
  height = 16,
  variant = 'text',
  className = '',
  style,
}) {
  return (
    <span
      className={`ipdf-skeleton ipdf-skeleton--${variant} ${className}`.trim()}
      style={{
        width,
        height,
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export default Skeleton;
