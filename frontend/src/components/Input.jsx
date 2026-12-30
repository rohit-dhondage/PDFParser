import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import './Input.css';

export function Input({
  label,
  error,
  hint,
  type = 'text',
  id,
  iconLeft = null,
  actionRight = null,
  className = '',
  inputClassName = '',
  ...rest
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const isPassword = type === 'password';
  const [showPassword, setShowPassword] = useState(false);
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  const hasRight = isPassword || Boolean(actionRight);

  const describedBy = [
    error ? errorId : null,
    !error && hint ? hintId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`ipdf-field ${className}`.trim()}>
      {label && (
        <label className="ipdf-field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <div className="ipdf-field__control">
        {iconLeft && (
          <span className="ipdf-field__icon-left" aria-hidden="true">
            {iconLeft}
          </span>
        )}
        <input
          id={inputId}
          type={resolvedType}
          className={[
            'ipdf-field__input',
            iconLeft ? 'ipdf-field__input--has-left' : '',
            hasRight ? 'ipdf-field__input--has-right' : '',
            error ? 'ipdf-field__input--error' : '',
            inputClassName,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy || undefined}
          {...rest}
        />
        {isPassword ? (
          <span className="ipdf-field__action-right">
            <button
              type="button"
              className="ipdf-field__toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={0}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        ) : (
          actionRight && (
            <span className="ipdf-field__action-right">{actionRight}</span>
          )
        )}
      </div>
      {error ? (
        <span id={errorId} className="ipdf-field__error" role="alert">
          {error}
        </span>
      ) : (
        hint && (
          <span id={hintId} className="ipdf-field__hint">
            {hint}
          </span>
        )
      )}
    </div>
  );
}

export default Input;
