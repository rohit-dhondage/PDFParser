import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import './Toast.css';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    ({ variant = 'info', title, message, duration = 4200 }) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, variant, title, message }]);

      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const api = useMemo(
    () => ({
      toast: push,
      success: (message, title = 'Success') =>
        push({ variant: 'success', title, message }),
      error: (message, title = 'Something went wrong') =>
        push({ variant: 'error', title, message, duration: 5500 }),
      warning: (message, title = 'Notice') =>
        push({ variant: 'warning', title, message }),
      info: (message, title = 'Info') =>
        push({ variant: 'info', title, message }),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="ipdf-toast-region"
        role="region"
        aria-label="Notifications"
        aria-live="polite"
      >
        {toasts.map((item) => {
          const Icon = ICONS[item.variant] ?? Info;
          return (
            <div
              key={item.id}
              className={`ipdf-toast ipdf-toast--${item.variant}`}
              role={item.variant === 'error' ? 'alert' : 'status'}
            >
              <span className="ipdf-toast__icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <div className="ipdf-toast__body">
                {item.title && (
                  <div className="ipdf-toast__title">{item.title}</div>
                )}
                {item.message && (
                  <div className="ipdf-toast__message">{item.message}</div>
                )}
              </div>
              <button
                type="button"
                className="ipdf-toast__close"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider.');
  }
  return ctx;
}
