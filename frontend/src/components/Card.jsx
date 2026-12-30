import './Card.css';

export function Card({
  children,
  padding = 'md',
  interactive = false,
  className = '',
  as: Component = 'div',
  ...rest
}) {
  const classes = [
    'ipdf-card',
    `ipdf-card--pad-${padding}`,
    interactive ? 'ipdf-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...rest}>
      {children}
    </Component>
  );
}

export default Card;
