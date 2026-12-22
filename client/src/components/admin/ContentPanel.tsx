import React, { useEffect, useState } from 'react';
import { adminApi } from '../../api/client';
import type { SiteContent } from '../../types/site';

export const ContentPanel: React.FC = () => {
  const [content, setContent] = useState<SiteContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    adminApi
      .getSiteConfig()
      .then((res) => setContent(res.config.content))
      .catch((err) => setFeedback({ type: 'err', msg: err.message }));
  }, []);

  if (!content) return <div className="admin-card">Loading website content...</div>;

  const updateField = (key: keyof SiteContent, langKey: 'en' | 'hi', value: string) => {
    setContent((prev) =>
      prev
        ? {
            ...prev,
            [key]: {
              ...prev[key],
              [langKey]: value,
            },
          }
        : prev
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await adminApi.updateSiteConfig({ content });
      setContent(res.config.content);
      setFeedback({ type: 'ok', msg: 'Website bilingual content updated.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const fields: Array<{ key: keyof SiteContent; label: string; multiline?: boolean }> = [
    { key: 'heroHeading', label: 'Hero Heading' },
    { key: 'tagline', label: 'Devotional Tagline' },
    { key: 'heroSubtitle', label: 'Hero Supporting Text', multiline: true },
    { key: 'galleryHeading', label: 'Gallery Heading' },
    { key: 'gallerySubtitle', label: 'Gallery Subtitle' },
    { key: 'aboutHeading', label: 'About Section Heading' },
    { key: 'aboutBody', label: 'About Primary Paragraph', multiline: true },
    { key: 'aboutSecondaryBody', label: 'About Secondary Paragraph', multiline: true },
    { key: 'contactDescription', label: 'Location / Contact Intro', multiline: true },
    { key: 'footerNote', label: 'Footer Note', multiline: true },
  ];

  return (
    <form className="admin-card" onSubmit={handleSave}>
      <div className="admin-card__header">
        <h2>Website Content & Bilingual Copy (EN / HI)</h2>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Saving...' : 'Publish Content Changes'}
        </button>
      </div>

      {feedback && (
        <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>
      )}

      {fields.map((f) => (
        <div key={f.key} className="admin-form-grid">
          <div className="form-field">
            <label>{f.label} (English)</label>
            {f.multiline ? (
              <textarea
                rows={3}
                value={content[f.key].en}
                onChange={(e) => updateField(f.key, 'en', e.target.value)}
              />
            ) : (
              <input
                value={content[f.key].en}
                onChange={(e) => updateField(f.key, 'en', e.target.value)}
              />
            )}
          </div>
          <div className="form-field">
            <label>{f.label} (Hindi)</label>
            {f.multiline ? (
              <textarea
                rows={3}
                value={content[f.key].hi}
                onChange={(e) => updateField(f.key, 'hi', e.target.value)}
              />
            ) : (
              <input
                value={content[f.key].hi}
                onChange={(e) => updateField(f.key, 'hi', e.target.value)}
              />
            )}
          </div>
        </div>
      ))}
    </form>
  );
};
