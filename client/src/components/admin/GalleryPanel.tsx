import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { GalleryCategory, GalleryItem } from '../../types/site';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';
import { AdminPanelSkeleton } from '../common/Skeleton';

export const GalleryPanel: React.FC = () => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [titleEn, setTitleEn] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descHi, setDescHi] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('exterior');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const load = () => {
    setLoading(true);
    adminApi
      .getGallery()
      .then((res) => setItems(res.items))
      .catch((err) => setFeedback({ type: 'err', msg: err.message }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !titleEn.trim()) {
      setFeedback({ type: 'err', msg: 'Please select an image and enter an English title.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const uploaded = await adminApi.uploadImage(file, 'gallery');
      const created = await adminApi.createGalleryItem({
        title: { en: titleEn.trim(), hi: titleHi.trim() },
        description: { en: descEn.trim(), hi: descHi.trim() },
        category,
        imageUrl: uploaded.url,
        publicId: uploaded.publicId,
        isPlaceholder: false,
        isPublished: true,
        displayOrder: items.length + 1,
      });
      setItems((prev) => [...prev, created.item]);
      setTitleEn('');
      setTitleHi('');
      setDescEn('');
      setDescHi('');
      setFile(null);
      setFeedback({ type: 'ok', msg: 'Photograph added to gallery.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Upload failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (item: GalleryItem) => {
    try {
      const res = await adminApi.updateGalleryItem(item._id, {
        title: item.title,
        description: item.description,
        category: item.category,
        isPublished: item.isPublished,
      });
      setItems((prev) => prev.map((x) => (x._id === item._id ? res.item : x)));
      setFeedback({ type: 'ok', msg: 'Gallery item saved.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Update failed.' });
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const prevItems = items;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setItems(next);
    try {
      await adminApi.reorderGallery(next.map((i) => i._id));
    } catch (err) {
      setItems(prevItems);
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Reorder failed.' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminApi.deleteGalleryItem(id);
      setItems((prev) => prev.filter((i) => i._id !== id));
      setFeedback({ type: 'ok', msg: 'Gallery item deleted.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  return (
    <div className="admin-panel-grid">
      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Upload New Photograph</h2>
        </div>

        {feedback && (
          <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>
        )}

        <form className="booking-form" onSubmit={handleAdd}>
          <div className="admin-form-grid">
            <div className="form-field">
              <label>Title (English) *</label>
              <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Title (Hindi)</label>
              <input value={titleHi} onChange={(e) => setTitleHi(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GalleryCategory)}
              >
                <option value="exterior">Exterior</option>
                <option value="rooms">Rooms</option>
                <option value="surroundings">Surroundings</option>
                <option value="amenities">Amenities</option>
              </select>
            </div>
            <div className="form-field">
              <label>Photograph File (JPG, PNG, WebP, AVIF, max 5MB) *</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <div className="form-field">
              <label>Description (English)</label>
              <input value={descEn} onChange={(e) => setDescEn(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Description (Hindi)</label>
              <input value={descHi} onChange={(e) => setDescHi(e.target.value)} />
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              <Plus size={16} aria-hidden="true" />
              <span>{busy ? 'Uploading...' : 'Add Photograph'}</span>
            </button>
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Gallery Photographs ({items.length})</h2>
        </div>

      {loading ? (
        <AdminPanelSkeleton rows={5} />
      ) : items.length === 0 ? (
          <p style={{ color: 'var(--color-ink-muted)' }}>No photographs uploaded yet.</p>
        ) : (
        <div className="admin-panel-grid">
          {items.map((item, idx) => (
            <div
              key={item._id}
              style={{
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.9rem',
                display: 'grid',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <img src={item.imageUrl} alt={item.title.en} className="admin-thumb" />
                <div style={{ flex: 1, minWidth: '200px' }} className="admin-form-grid">
                  <div className="form-field">
                    <label>Title (EN)</label>
                    <input
                      value={item.title.en}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x._id === item._id
                              ? { ...x, title: { ...x.title, en: e.target.value } }
                              : x
                          )
                        )
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label>Title (HI)</label>
                    <input
                      value={item.title.hi}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x._id === item._id
                              ? { ...x, title: { ...x.title, hi: e.target.value } }
                              : x
                          )
                        )
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label>Category</label>
                    <select
                      value={item.category}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x._id === item._id
                              ? { ...x, category: e.target.value as GalleryCategory }
                              : x
                          )
                        )
                      }
                    >
                      <option value="exterior">Exterior</option>
                      <option value="rooms">Rooms</option>
                      <option value="surroundings">Surroundings</option>
                      <option value="amenities">Amenities</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="admin-row-actions">
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => handleUpdate(item)}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() =>
                    handleUpdate({ ...item, isPublished: !item.isPublished })
                  }
                >
                  {item.isPublished ? 'Published' : 'Hidden'}
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move up"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === items.length - 1}
                  aria-label="Move down"
                >
                  <ArrowDown size={14} />
                </button>
                <ConfirmDeleteButton
                  onConfirm={() => handleDelete(item._id)}
                  ariaLabel={`Delete ${item.title.en}`}
                />
                {item.isPlaceholder && (
                  <span className="badge badge--warning">Temporary Placeholder</span>
                )}
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
};
