import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { authApi } from '../../api/client';

export const ChangePasswordPanel: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (newPassword.length < 12) {
      setFeedback({ type: 'err', msg: 'New password must be at least 12 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'err', msg: 'New password and confirmation do not match.' });
      return;
    }

    setSaving(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'ok', msg: res.message });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to update password.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="admin-card" onSubmit={handleSubmit} style={{ maxWidth: 640 }}>
      <div className="admin-card__header">
        <div>
          <h2>Owner Account Security</h2>
          <p className="admin-muted">
            Changing your password invalidates all older sessions across other devices immediately.
          </p>
        </div>
      </div>

      {feedback && (
        <div className={`admin-toast admin-toast--${feedback.type}`} role="alert">
          {feedback.msg}
        </div>
      )}

      <div className="admin-form-grid" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div className="form-field">
          <label htmlFor="sec-current-pwd">Current Password *</label>
          <input
            id="sec-current-pwd"
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="sec-new-pwd">New Password *</label>
          <input
            id="sec-new-pwd"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <small className="admin-muted">
            Minimum 12 characters with uppercase, lowercase, and at least one number or symbol.
          </small>
        </div>

        <div className="form-field">
          <label htmlFor="sec-confirm-pwd">Confirm New Password *</label>
          <input
            id="sec-confirm-pwd"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          <KeyRound size={16} aria-hidden="true" />
          <span>{saving ? 'Updating...' : 'Update Password'}</span>
        </button>
        <span className="admin-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <ShieldCheck size={15} aria-hidden="true" /> Rate limited to 5 attempts per 15 minutes
        </span>
      </div>
    </form>
  );
};