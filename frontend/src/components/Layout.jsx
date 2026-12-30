import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  FileText,
  LogOut,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import { USE_MOCK } from '../api/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import IconButton from './IconButton.jsx';
import './Layout.css';

function getInitials(name, email) {
  const source = name || email || 'U';
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Layout({ children, fluid = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="ipdf-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="ipdf-header">
        <div
          className={`ipdf-header__inner ${fluid ? 'ipdf-header__inner--fluid' : ''}`.trim()}
        >
          <div className="ipdf-header__left">
            <Link to="/documents" className="ipdf-brand">
              <span className="ipdf-brand__mark" aria-hidden="true">
                <Sparkles size={16} />
              </span>
              <span>InsightPDF</span>
            </Link>

            <nav className="ipdf-nav" aria-label="Primary navigation">
              <NavLink
                to="/documents"
                className={({ isActive }) =>
                  `ipdf-nav__link ${isActive ? 'ipdf-nav__link--active' : ''}`.trim()
                }
              >
                <FileText size={15} aria-hidden="true" />
                <span>Documents</span>
              </NavLink>
            </nav>
          </div>

          <div className="ipdf-header__right">
            {USE_MOCK && (
              <span
                className="ipdf-env-pill"
                title="Running against the mock API layer. Set VITE_USE_MOCK=false to connect Spring Boot."
              >
                Demo mode
              </span>
            )}

            <div className="ipdf-user-menu" ref={menuRef}>
              <button
                type="button"
                className="ipdf-user-trigger"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <span className="ipdf-avatar" aria-hidden="true">
                  {getInitials(user?.name, user?.email)}
                </span>
                <span className="ipdf-user-name">
                  {user?.name || 'Account'}
                </span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>

              {menuOpen && (
                <div className="ipdf-dropdown" role="menu">
                  <div className="ipdf-dropdown__meta">
                    <div className="ipdf-dropdown__name">
                      {user?.name || 'InsightPDF User'}
                    </div>
                    <div className="ipdf-dropdown__email">{user?.email}</div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    className="ipdf-dropdown__item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/documents');
                    }}
                  >
                    <FileText size={15} aria-hidden="true" />
                    <span>My documents</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="ipdf-dropdown__item ipdf-dropdown__item--danger"
                    onClick={handleLogout}
                  >
                    <LogOut size={15} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>

            <IconButton
              label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="ipdf-mobile-toggle"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </IconButton>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <nav className="ipdf-mobile-drawer" aria-label="Mobile navigation">
          <NavLink
            to="/documents"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `ipdf-nav__link ${isActive ? 'ipdf-nav__link--active' : ''}`.trim()
            }
          >
            <FileText size={16} aria-hidden="true" />
            <span>Documents</span>
          </NavLink>
          <button
            type="button"
            className="ipdf-dropdown__item ipdf-dropdown__item--danger"
            onClick={handleLogout}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </nav>
      )}

      <main
        id="main-content"
        className={`ipdf-main ${fluid ? '' : 'ipdf-main--contained'}`.trim()}
      >
        {children}
      </main>
    </div>
  );
}

export default Layout;
