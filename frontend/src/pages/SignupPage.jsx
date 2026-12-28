import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setGeneralError('');
    setSubmitting(true);

    try {
      await signup({
        username,
        email,
        password,
        password_confirm: passwordConfirm,
      });
      navigate('/manim');
    } catch (err) {
      if (err.data?.errors) {
        setErrors(err.data.errors);
      } else {
        setGeneralError(err.message || 'Signup failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderFieldError = (field) => {
    if (!errors[field]) return null;
    return <p className="auth-error">{errors[field].join(' ')}</p>;
  };

  return (
    <>
      <Navbar />
      <div className="auth-page">
        <div className="auth-card" role="main" aria-labelledby="signup-heading">
          <h2 id="signup-heading">Signup</h2>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="signup-username">
                Username <span className="required-star">*</span>
              </label>
              <input
                id="signup-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
              {renderFieldError('username')}
            </div>

            <div className="auth-field">
              <label htmlFor="signup-email">
                Email <span className="optional-tag">(optional)</span>
              </label>
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {renderFieldError('email')}
            </div>

            <div className="auth-field">
              <label htmlFor="signup-password">
                Password <span className="required-star">*</span>
              </label>
              <input
                id="signup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {renderFieldError('password')}
            </div>

            <div className="auth-field">
              <label htmlFor="signup-password-confirm">
                Confirm Password <span className="required-star">*</span>
              </label>
              <input
                id="signup-password-confirm"
                type="password"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                required
              />
              {renderFieldError('password_confirm')}
            </div>

            {generalError && <p className="auth-error">{generalError}</p>}

            <div className="auth-actions">
              <Link className="auth-link" to="/login">
                Already have an account?
              </Link>
              <button className="auth-submit" type="submit" disabled={submitting}>
                {submitting ? 'Creating...' : 'Signup'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
