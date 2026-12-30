import Spinner from './Spinner.jsx';
import './Button.css';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  type = 'button',
  iconLeft = null,
  iconRight = null,
  className = '',
  ...rest
}) {
  const classes = [
    'ipdf-btn',
    `ipdf-btn--${variant}`,
    `ipdf-btn--${size}`,
    fullWidth ? 'ipdf-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <Spinner size={size === 'lg' ? 'sm' : 'xs'} label="Working" />
      ) : (
        iconLeft
      )}
      <span className="ipdf-btn__label">{children}</span>
      {!loading && iconRight}
    </button>
  );
}

export default Button;
