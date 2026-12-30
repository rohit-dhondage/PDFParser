import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpenCheck,
  Lock,
  Mail,
  MessageSquareText,
  Network,
  Sparkles,
} from 'lucide-react';
import { USE_MOCK } from '../api/index.js';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import Input from '../components/Input.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import './AuthPages.css';

const FEATURES = [
  {
    icon: MessageSquareText,
    title: 'Ask questions',
    desc: 'Chat naturally with research papers, contracts, and reports in seconds.',
  },
  {
    icon: BookOpenCheck,
    title: 'Cited answers',
    desc: 'Every claim includes clickable page citations so you can verify sources.',
  },
  {
    icon: Network,
    title: 'Mind maps',
    desc: 'Turn dense PDFs into structured, interactive visual outlines instantly.',
  },
];

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/documents';

  const [email, setEmail] = useState(USE_MOCK ? 'alex@insightpdf.io' : '');
  const [password, setPassword] = useState(USE_MOCK ? 'password123' : '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const validate = () => {
    const next = {};
    if (!email.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Please enter your password.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      toast.success('Welcome back to InsightPDF.', 'Signed in');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message =
        err?.message || 'Unable to sign in. Please check your credentials.';
      setFormError(message);
      toast.error(message, 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ipdf-auth">
      <aside className="ipdf-auth__brand-panel">
        <div className="ipdf-auth__logo">
          <span className="ipdf-auth__logo-mark" aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <span>InsightPDF</span>
        </div>

        <div className="ipdf-auth__hero">
          <h1 className="ipdf-auth__tagline">
            Read faster. Verify every answer.
          </h1>
          <p className="ipdf-auth__subtitle">
            Your AI workspace for understanding complex PDFs with grounded
            citations and instant visual mind maps.
          </p>

          <ul className="ipdf-auth__features">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="ipdf-auth__feature">
                <span className="ipdf-auth__feature-icon" aria-hidden="true">
                  <Icon size={17} />
                </span>
                <div>
                  <div className="ipdf-auth__feature-title">{title}</div>
                  <div className="ipdf-auth__feature-desc">{desc}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="ipdf-auth__foot">
          InsightPDF — Built for teams who trust verifiable AI.
        </div>
      </aside>

      <main className="ipdf-auth__form-side">
        <Card className="ipdf-auth__card" padding="none">
          <div className="ipdf-auth__mobile-brand">
            <span className="ipdf-auth__mobile-mark" aria-hidden="true">
              <Sparkles size={16} />
            </span>
            <span>InsightPDF</span>
          </div>

          <header className="ipdf-auth__header">
            <h2 className="ipdf-auth__title">Welcome back</h2>
            <p className="ipdf-auth__desc">
              Sign in to continue analyzing your documents.
            </p>
          </header>

          <form className="ipdf-auth__form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="ipdf-auth__alert" role="alert">
                <AlertCircle size={15} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <Input
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: '' }));
              }}
              error={errors.email}
              iconLeft={<Mail size={15} />}
            />

            <Input
              label="Password"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: '' }));
              }}
              error={errors.password}
              iconLeft={<Lock size={15} />}
            />

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={submitting}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          {USE_MOCK && (
            <div className="ipdf-auth__demo-note">
              <strong>Demo mode active:</strong> Sign in with the pre-filled
              account (<code>alex@insightpdf.io</code> / <code>password123</code>).
              Switch to Spring Boot later with <code>VITE_USE_MOCK=false</code>.
            </div>
          )}

          <p className="ipdf-auth__switch">
            Don&apos;t have an account?{' '}
            <Link to="/register">Create one</Link>
          </p>
        </Card>
      </main>
    </div>
  );
}

export default LoginPage;
