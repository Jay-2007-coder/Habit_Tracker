// src/pages/Signup.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: '🔥', text: 'Streak tracking' },
  { icon: '📊', text: 'Analytics & insights' },
  { icon: '🤖', text: 'AI habit coach' },
  { icon: '🏆', text: 'Rewards & levels' },
];

export default function Signup() {
  const { register } = useAuth();
  const navigate      = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      return setError('Passwords do not match');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters');
    }
    setLoading(true);
    try {
      await register(form.name.trim(), form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">⚡</div>
          <span className="auth-logo-text">HabitFlow</span>
        </div>

        <h1 className="auth-title">Start your journey</h1>
        <p className="auth-subtitle">Build habits that stick — backed by science</p>

        <div className="auth-features">
          {FEATURES.map(f => (
            <div className="auth-feature" key={f.text}>
              <span className="auth-feature-icon">{f.icon}</span>
              <span>{f.text}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="auth-error" style={{ marginBottom: 16 }}>
            <span>⚠️</span> {error}
          </div>
        )}

        <form className="auth-form" onSubmit={submit}>
          <div className="auth-field">
            <label htmlFor="name">Full Name</label>
            <div className="auth-input-wrap">
              <input
                id="name" name="name" type="text"
                placeholder="Jay Talekar"
                value={form.name} onChange={handle}
                required autoFocus maxLength={60}
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="email">Email address</label>
            <div className="auth-input-wrap">
              <input
                id="email" name="email" type="email"
                placeholder="you@example.com"
                value={form.email} onChange={handle}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <div className="auth-input-wrap">
              <input
                id="password" name="password" type="password"
                placeholder="Min. 6 characters"
                value={form.password} onChange={handle}
                required minLength={6}
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="confirm">Confirm Password</label>
            <div className="auth-input-wrap">
              <input
                id="confirm" name="confirm" type="password"
                placeholder="Re-enter your password"
                value={form.confirm} onChange={handle}
                required
              />
            </div>
          </div>

          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? (
              <><span className="spinner" style={{ width:18,height:18,borderWidth:2 }}></span> Creating account…</>
            ) : '✨  Create Free Account'}
          </button>
        </form>

        <p className="auth-divider" style={{ marginTop: 24 }}>
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
