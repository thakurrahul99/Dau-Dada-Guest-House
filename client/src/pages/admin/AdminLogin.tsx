import React, { useState } from 'react';
import { AlertCircle, Lock } from 'lucide-react';
import { authApi } from '../../api/client';
import { defaultBrandAssets } from '../../config/brandAssets';
import type { AdminUser } from '../../types/site';
import './Admin.css';

interface AdminLoginProps {
  onSuccess: (admin: AdminUser) => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.login(email.trim(), password);
      onSuccess(res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <img
          src={defaultBrandAssets.logoLightSvg}
          alt="Shri Dau Dada Guest House"
          className="admin-login-card__logo"
        />
        <div className="admin-login-card__header">
          <h1>Owner Admin Console</h1>
          <p>Protected management portal for Shri Dau Dada Guest House.</p>
        </div>

        {error && (
          <div className="booking-alert" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="admin-email">Owner Email</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@shridaudadagh.in"
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn--primary" disabled={loading}>
            <Lock size={16} aria-hidden="true" />
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
