import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { PropertySettings } from '../../types/site';
import { AdminPanelSkeleton } from '../common/Skeleton';

export const SettingsPanel: React.FC = () => {
  const [settings, setSettings] = useState<PropertySettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    adminApi
      .getSiteConfig()
      .then((res) => setSettings(res.config.settings))
      .catch((err) => setFeedback({ type: 'err', msg: err.message }));
  }, []);

  if (!settings) return <AdminPanelSkeleton rows={6} />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await adminApi.updateSiteConfig({ settings });
      setSettings(res.config.settings);
      setFeedback({ type: 'ok', msg: 'Property settings updated.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (variant: 'lightUrl' | 'darkUrl' | 'emblemUrl', file?: File) => {
    if (!file) return;
    try {
      const uploaded = await adminApi.uploadImage(file, 'brand');
      setSettings((prev) =>
        prev
          ? {
              ...prev,
              logoOverrides: { ...prev.logoOverrides, [variant]: uploaded.url },
            }
          : prev
      );
      setFeedback({ type: 'ok', msg: 'Logo uploaded. Click Save Settings to apply.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Logo upload failed.' });
    }
  };

  return (
    <form className="admin-card" onSubmit={handleSave}>
      <div className="admin-card__header">
        <h2>Property & Brand Settings</h2>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {feedback && (
        <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>
      )}

      <div className="admin-form-grid">
        <div className="form-field">
          <label>Guest House Name (English)</label>
          <input
            value={settings.guestHouseName.en}
            onChange={(e) =>
              setSettings({
                ...settings,
                guestHouseName: { ...settings.guestHouseName, en: e.target.value },
              })
            }
          />
        </div>
        <div className="form-field">
          <label>Guest House Name (Hindi)</label>
          <input
            value={settings.guestHouseName.hi}
            onChange={(e) =>
              setSettings({
                ...settings,
                guestHouseName: { ...settings.guestHouseName, hi: e.target.value },
              })
            }
          />
        </div>
        <div className="form-field">
          <label>WhatsApp Booking Number *</label>
          <input
            value={settings.whatsappNumber}
            onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
            required
          />
        </div>
        <div className="form-field">
          <label>Contact Phone Number</label>
          <input
            value={settings.contactNumber}
            onChange={(e) => setSettings({ ...settings, contactNumber: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label>Contact Email (Optional)</label>
          <input
            type="email"
            value={settings.email}
            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label>Total Rooms (Max 27)</label>
          <input
            type="number"
            min={1}
            max={27}
            value={settings.totalRooms}
            onChange={(e) =>
              setSettings({ ...settings, totalRooms: Math.min(27, Math.max(1, Number(e.target.value))) })
            }
          />
        </div>
        <div className="form-field">
          <label>ID Proof Auto-Delete (Days After Check-Out)</label>
          <input
            type="number"
            min={1}
            max={365}
            value={settings.idRetentionDays ?? 30}
            onChange={(e) =>
              setSettings({
                ...settings,
                idRetentionDays: Math.min(365, Math.max(1, Number(e.target.value) || 30)),
              })
            }
          />
        </div>
        <div className="form-field">
          <label>Google Reviews Link (Optional)</label>
          <input
            type="url"
            placeholder="https://g.page/r/..."
            value={settings.googleReviewsUrl || ''}
            onChange={(e) => setSettings({ ...settings, googleReviewsUrl: e.target.value })}
          />
        </div>
        <div className="form-field" style={{ justifyContent: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(settings.noAdvancePaymentOnSite)}
              onChange={(e) =>
                setSettings({ ...settings, noAdvancePaymentOnSite: e.target.checked })
              }
              style={{ width: 'auto' }}
            />
            <span>Confirm: Show &quot;No advance payment on this website&quot; in Booking area</span>
          </label>
        </div>
        <div className="form-field">
          <label>Public Display Address (English)</label>
          <input
            value={settings.address.en}
            onChange={(e) =>
              setSettings({
                ...settings,
                address: { ...settings.address, en: e.target.value },
              })
            }
          />
        </div>
        <div className="form-field">
          <label>Public Display Address (Hindi)</label>
          <input
            value={settings.address.hi}
            onChange={(e) =>
              setSettings({
                ...settings,
                address: { ...settings.address, hi: e.target.value },
              })
            }
          />
        </div>
        <div className="form-field">
          <label>Google Maps Get Directions URL (Pin Destination)</label>
          <input
            value={settings.mapsDirectionsUrl}
            onChange={(e) => setSettings({ ...settings, mapsDirectionsUrl: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label>Google Maps Embed Iframe URL</label>
          <input
            value={settings.mapsEmbedUrl}
            onChange={(e) => setSettings({ ...settings, mapsEmbedUrl: e.target.value })}
          />
        </div>
        <div className="form-field">
          <label>Instagram URL</label>
          <input
            type="url"
            placeholder="https://www.instagram.com/shridaudada"
            value={settings.socialLinks?.instagram || ''}
            onChange={(e) =>
              setSettings({
                ...settings,
                socialLinks: {
                  ...settings.socialLinks,
                  instagram: e.target.value,
                },
              })
            }
          />
        </div>
        <div className="form-field">
          <label>Facebook URL</label>
          <input
            type="url"
            placeholder="https://www.facebook.com/share/1CeRxRrhim/"
            value={settings.socialLinks?.facebook || ''}
            onChange={(e) =>
              setSettings({
                ...settings,
                socialLinks: {
                  ...settings.socialLinks,
                  facebook: e.target.value,
                },
              })
            }
          />
        </div>
        <div className="form-field">
          <label>Telegram URL</label>
          <input
            type="url"
            placeholder="https://t.me/shridaudada"
            value={settings.socialLinks?.telegram || ''}
            onChange={(e) =>
              setSettings({
                ...settings,
                socialLinks: {
                  ...settings.socialLinks,
                  telegram: e.target.value,
                },
              })
            }
          />
        </div>
      </div>

      <h3 style={{ fontSize: 'var(--text-lg)', marginTop: '0.5rem' }}>
        Replaceable Official Logo Overrides
      </h3>
      <div className="admin-form-grid">
        <div className="form-field">
          <label>Light Background Logo URL</label>
          <input
            value={settings.logoOverrides.lightUrl}
            placeholder="/brand/logo-light.svg (default)"
            onChange={(e) =>
              setSettings({
                ...settings,
                logoOverrides: { ...settings.logoOverrides, lightUrl: e.target.value },
              })
            }
          />
          <label className="btn btn--outline-dark btn--sm" style={{ width: 'fit-content', cursor: 'pointer' }}>
            <Upload size={14} /> Upload Light Logo
            <input
              type="file"
              accept="image/png,image/webp,image/jpeg"
              hidden
              onChange={(e) => handleLogoUpload('lightUrl', e.target.files?.[0])}
            />
          </label>
        </div>

        <div className="form-field">
          <label>Dark Background Logo URL</label>
          <input
            value={settings.logoOverrides.darkUrl}
            placeholder="/brand/logo-dark.svg (default)"
            onChange={(e) =>
              setSettings({
                ...settings,
                logoOverrides: { ...settings.logoOverrides, darkUrl: e.target.value },
              })
            }
          />
          <label className="btn btn--outline-dark btn--sm" style={{ width: 'fit-content', cursor: 'pointer' }}>
            <Upload size={14} /> Upload Dark Logo
            <input
              type="file"
              accept="image/png,image/webp,image/jpeg"
              hidden
              onChange={(e) => handleLogoUpload('darkUrl', e.target.files?.[0])}
            />
          </label>
        </div>
      </div>
    </form>
  );
};
