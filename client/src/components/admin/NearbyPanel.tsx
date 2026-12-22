import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { NearbyPlace } from '../../types/site';

export const NearbyPanel: React.FC = () => {
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [nameEn, setNameEn] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descHi, setDescHi] = useState('');
  const [distanceText, setDistanceText] = useState('');
  const [isDistanceVerified, setIsDistanceVerified] = useState(false);
  const [mapsUrl, setMapsUrl] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    adminApi
      .getNearbyPlaces()
      .then((res) => setPlaces(res.places))
      .catch((err) => setFeedback({ type: 'err', msg: err.message }));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameHi.trim()) return;
    try {
      const res = await adminApi.createNearbyPlace({
        name: { en: nameEn.trim(), hi: nameHi.trim() },
        description: { en: descEn.trim(), hi: descHi.trim() },
        distanceText: distanceText.trim(),
        isDistanceVerified,
        mapsUrl: mapsUrl.trim(),
        imageUrl: '/placeholders/temple-placeholder.svg',
        publicId: '',
        isPlaceholder: true,
        isPublished: true,
        displayOrder: places.length + 1,
      });
      setPlaces((prev) => [...prev, res.place]);
      setNameEn('');
      setNameHi('');
      setDescEn('');
      setDescHi('');
      setDistanceText('');
      setMapsUrl('');
      setIsDistanceVerified(false);
      setFeedback({ type: 'ok', msg: 'Destination added.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Failed to add.' });
    }
  };

  const handleSave = async (place: NearbyPlace) => {
    try {
      const res = await adminApi.updateNearbyPlace(place._id, {
        name: place.name,
        description: place.description,
        distanceText: place.distanceText,
        isDistanceVerified: place.isDistanceVerified,
        mapsUrl: place.mapsUrl,
        isPublished: place.isPublished,
        imageUrl: place.imageUrl,
        publicId: place.publicId,
        isPlaceholder: place.isPlaceholder,
      });
      setPlaces((prev) => prev.map((p) => (p._id === place._id ? res.place : p)));
      setFeedback({ type: 'ok', msg: `${place.name.en} updated.` });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Update failed.' });
    }
  };

  const handlePhotoUpload = async (place: NearbyPlace, file?: File) => {
    if (!file) return;
    try {
      const uploaded = await adminApi.uploadImage(file, 'places');
      await handleSave({
        ...place,
        imageUrl: uploaded.url,
        publicId: uploaded.publicId,
        isPlaceholder: false,
      });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Upload failed.' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminApi.deleteNearbyPlace(id);
      setPlaces((prev) => prev.filter((p) => p._id !== id));
      setFeedback({ type: 'ok', msg: 'Destination removed.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  return (
    <div className="admin-panel-grid">
      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Add Nearby Spiritual Place</h2>
        </div>
        {feedback && (
          <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>
        )}
        <form className="booking-form" onSubmit={handleAdd}>
          <div className="admin-form-grid">
            <div className="form-field">
              <label>Place Name (English) *</label>
              <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Place Name (Hindi) *</label>
              <input value={nameHi} onChange={(e) => setNameHi(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Verified Distance (e.g. 2.5 km)</label>
              <input
                value={distanceText}
                onChange={(e) => setDistanceText(e.target.value)}
                placeholder="Leave blank if unverified"
              />
            </div>
            <div className="form-field">
              <label>Google Maps Link</label>
              <input value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} />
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

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: 'var(--text-sm)' }}>
            <input
              type="checkbox"
              checked={isDistanceVerified}
              onChange={(e) => setIsDistanceVerified(e.target.checked)}
            />
            Mark distance as owner-verified for public display
          </label>

          <div>
            <button type="submit" className="btn btn--primary">
              <Plus size={16} />
              <span>Add Destination</span>
            </button>
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Nearby Destinations ({places.length})</h2>
        </div>

        <div className="admin-panel-grid">
          {places.map((place) => (
            <div
              key={place._id}
              style={{
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.9rem',
                display: 'grid',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <img src={place.imageUrl} alt={place.name.en} className="admin-thumb" />
                <label className="btn btn--outline-dark btn--sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    hidden
                    onChange={(e) => handlePhotoUpload(place, e.target.files?.[0])}
                  />
                </label>
              </div>

              <div className="admin-form-grid">
                <div className="form-field">
                  <label>Name (EN)</label>
                  <input
                    value={place.name.en}
                    onChange={(e) =>
                      setPlaces((prev) =>
                        prev.map((p) =>
                          p._id === place._id
                            ? { ...p, name: { ...p.name, en: e.target.value } }
                            : p
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Name (HI)</label>
                  <input
                    value={place.name.hi}
                    onChange={(e) =>
                      setPlaces((prev) =>
                        prev.map((p) =>
                          p._id === place._id
                            ? { ...p, name: { ...p.name, hi: e.target.value } }
                            : p
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Verified Distance</label>
                  <input
                    value={place.distanceText}
                    onChange={(e) =>
                      setPlaces((prev) =>
                        prev.map((p) =>
                          p._id === place._id ? { ...p, distanceText: e.target.value } : p
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Google Maps Link</label>
                  <input
                    value={place.mapsUrl}
                    onChange={(e) =>
                      setPlaces((prev) =>
                        prev.map((p) =>
                          p._id === place._id ? { ...p, mapsUrl: e.target.value } : p
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Description (EN)</label>
                  <textarea
                    rows={2}
                    value={place.description.en}
                    onChange={(e) =>
                      setPlaces((prev) =>
                        prev.map((p) =>
                          p._id === place._id
                            ? { ...p, description: { ...p.description, en: e.target.value } }
                            : p
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Description (HI)</label>
                  <textarea
                    rows={2}
                    value={place.description.hi}
                    onChange={(e) =>
                      setPlaces((prev) =>
                        prev.map((p) =>
                          p._id === place._id
                            ? { ...p, description: { ...p.description, hi: e.target.value } }
                            : p
                        )
                      )
                    }
                  />
                </div>
              </div>

              <div className="admin-row-actions">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: 'var(--text-xs)' }}>
                  <input
                    type="checkbox"
                    checked={place.isDistanceVerified}
                    onChange={(e) =>
                      setPlaces((prev) =>
                        prev.map((p) =>
                          p._id === place._id
                            ? { ...p, isDistanceVerified: e.target.checked }
                            : p
                        )
                      )
                    }
                  />
                  Distance verified
                </label>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => handleSave(place)}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() => handleSave({ ...place, isPublished: !place.isPublished })}
                >
                  {place.isPublished ? 'Published' : 'Unpublished'}
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() => handleDelete(place._id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
