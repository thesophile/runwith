import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

function BrandLogo() {
  return (
    <svg
      className="brand-logo"
      viewBox="0 0 42 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Offset inverted-V / caret behind */}
      <path
        d="M16 28L26.5 6L37 28"
        stroke="#cbd5e1"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Translucent green triangle in front */}
      <path
        d="M4 28L15 6L26 28H4Z"
        fill="#54c39b"
        fillOpacity="0.28"
        stroke="#54c39b"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Navbar() {
  const { user, isAuthenticated, logout, deleteAccount } = useAuth();
  const { editorTheme, toggleEditorTheme } = useTheme();
  const navigate = useNavigate();

  const [openMenu, setOpenMenu] = useState(null); // 'docs' | 'settings' | 'account' | null
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const toggleMenu = (name) => (e) => {
    e.stopPropagation();
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  const handleLogout = async () => {
    try {
      await logout();
      setOpenMenu(null);
      setMobileOpen(false);
      navigate('/manim');
    } catch (err) {
      alert(err.message || 'Failed to log out.');
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your account?'
    );
    if (!confirmed) return;

    try {
      await deleteAccount();
      alert('Account deleted');
      setOpenMenu(null);
      setMobileOpen(false);
      navigate('/');
    } catch (err) {
      alert(err.message || 'Failed to delete account.');
    }
  };

  return (
    <header>
      <nav className="app-nav" ref={navRef}>
        <div className="nav-left">
          <Link to="/" className="brand-link">
            <BrandLogo />
            <span className="brand-wordmark">runwith</span>
          </Link>
          <Link to="/manim" className="brand-product">
            MANIM<sup>β</sup>
          </Link>
        </div>

        <div className="nav-right">
          <div className={`menu ${mobileOpen ? 'open' : ''}`}>
            <div className="dropdown">
              <button
                type="button"
                className="dropdown-btn"
                onClick={toggleMenu('docs')}
              >
                <i className="fa-solid fa-book-open nav-icon" />
                <span>Docs</span>
                <i className="fa-solid fa-chevron-down nav-caret" />
              </button>
              <div className={`dropdown-menu ${openMenu === 'docs' ? 'show' : ''}`}>
                <div className="dropdown-menu-item">
                  <a
                    href="http://docs.runwith.cloud/manim"
                    target="_blank"
                    rel="noreferrer"
                    title="docs"
                  >
                    <i className="fa-solid fa-book" /> Docs
                  </a>
                </div>
                <div className="dropdown-menu-item">
                  <Link to="/contact" onClick={() => setOpenMenu(null)}>
                    <i className="fa-regular fa-envelope" /> Contact
                  </Link>
                </div>
                <div className="dropdown-menu-item">
                  <a
                    href="https://github.com/thesophile/runwith"
                    target="_blank"
                    rel="noreferrer"
                    title="Go to Github"
                  >
                    <i className="fa-brands fa-github" /> View Source Code
                  </a>
                </div>
              </div>
            </div>

            <div className="dropdown">
              <button
                type="button"
                className="dropdown-btn"
                onClick={toggleMenu('settings')}
              >
                <i className="fa-solid fa-gear nav-icon" />
                <span>Settings</span>
              </button>
              <div className={`dropdown-menu ${openMenu === 'settings' ? 'show' : ''}`}>
                <div className="dropdown-menu-item">
                  <span>Light Editor</span>
                  <label className="theme-toggle" title="Toggle editor theme">
                    <input
                      type="checkbox"
                      checked={editorTheme === 'eclipse'}
                      onChange={toggleEditorTheme}
                    />
                    <span className="slider" />
                  </label>
                </div>
                {isAuthenticated && (
                  <div className="dropdown-menu-item">
                    <button
                      type="button"
                      className="dropdown-danger"
                      onClick={handleDeleteAccount}
                    >
                      Delete Account
                    </button>
                  </div>
                )}
              </div>
            </div>

            <a
              className="nav-link-item"
              href="https://ko-fi.com/abhinavbabu"
              target="_blank"
              rel="noreferrer"
              title="Sorry, but I am broke."
            >
              <i className="fa-regular fa-heart nav-icon" />
              <span>Donate</span>
            </a>

            <div className="dropdown">
              <button
                type="button"
                className="dropbtn"
                onClick={toggleMenu('account')}
              >
                <i className="fa-regular fa-circle-user nav-icon" />
                <span>{isAuthenticated ? user.username : 'Account'}</span>
                <i className="fa-solid fa-chevron-down nav-caret" />
              </button>
              <div
                className={`dropdown-account-content ${
                  openMenu === 'account' ? 'show' : ''
                }`}
              >
                {isAuthenticated ? (
                  <button type="button" onClick={handleLogout}>
                    Logout
                  </button>
                ) : (
                  <>
                    <Link
                      to="/login"
                      title="Nice to see you again"
                      onClick={() => setOpenMenu(null)}
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      title="Welcome to the Club!"
                      onClick={() => setOpenMenu(null)}
                    >
                      Signup
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="hamburger"
            aria-label="Toggle navigation menu"
            onClick={(e) => {
              e.stopPropagation();
              setMobileOpen((prev) => !prev);
            }}
          >
            &#9776;
          </button>
        </div>
      </nav>
    </header>
  );
}
