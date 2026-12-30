import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpenCheck,
  Lock,
  Mail,
  MessageSquareText,
  Network,
  Sparkles,
  User,
} from 'lucide-react';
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
    desc: 'Go from a 100-page PDF to clear, direct answers in one conversation.',
  },
  {
    icon: BookOpenCheck,
    title: 'Cited answers',
    desc: 'Check exact page references and highlighted source snippets inline.',
  },
  {
    icon: Network,
    title: 'Mind maps',
    desc: 'See how concepts connect across sections with interactive trees.',
  },
];

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/documents" replace />;
  }

  const validate = () => {
    const next = {};
    if (!name.trim() || name.trim().length < 2) {
      next.name = 'Please enter your full name.';
    }
    if (!email.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      next.password = 'Password must be at least 6 characters long.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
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
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      toast.success('Your InsightPDF workspace is ready.', 'Account created');
      navigate('/documents', { replace: true });
    } catch (err) {
      const message =
        err?.message || 'Unable to create your account. Please try again.';
      setFormError(message);
      toast.error(message, 'Registration failed');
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
            Turn every PDF into structured knowledge.
          </h1>
          <p className="ipdf-auth__subtitle">
            Create a free workspace to upload documents, ask grounded questions,
            and map key ideas effortlessly.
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
          Private, encrypted workspaces powered by Spring Boot &amp; AI.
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
            <h2 className="ipdf-auth__title">Create your account</h2>
            <p className="ipdf-auth__desc">
              Start chatting with your PDFs in under a minute.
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
              label="Full name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Alex Morgan"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: '' }));
              }}
              error={errors.name}
              iconLeft={<User size={15} />}
            />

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
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: '' }));
              }}
              error={errors.password}
              hint="Use 6 or more characters."
              iconLeft={<Lock size={15} />}
            />

            <Input
              label="Confirm password"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword) {
                  setErrors((p) => ({ ...p, confirmPassword: '' }));
                }
              }}
              error={errors.confirmPassword}
              iconLeft={<Lock size={15} />}
            />

            <Button type="submit" size="lg" fullWidth loading={submitting}>
              {submitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="ipdf-auth__switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </Card>
      </main>
    </div>
  );
}

export default RegisterPage;
