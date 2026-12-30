import './IconButton.css';

export function IconButton({
  children,
  label,
  variant = 'ghost',
  size = 'md',
  type = 'button',
  className = '',
  ...rest
}) {
  const classes = [
    'ipdf-icon-btn',
    `ipdf-icon-btn--${variant}`,
    `ipdf-icon-btn--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      aria-label={label}
      title={label}
      {...rest}
    >
      {children}
    </button>
  );
}

export default IconButton;
