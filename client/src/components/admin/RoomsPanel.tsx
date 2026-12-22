import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { RoomCategory } from '../../types/site';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';
import { AdminPanelSkeleton } from '../common/Skeleton';

export const RoomsPanel: React.FC = () => {
  const [rooms, setRooms] = useState<RoomCategory[]>([]);
  const [maxRooms, setMaxRooms] = useState(27);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const load = () => {
    setLoading(true);
    adminApi
      .getRooms()
      .then((res) => {
        setRooms(res.rooms);
        setMaxRooms(res.maxPropertyRooms);
      })
      .catch((err) => setFeedback({ type: 'err', msg: err.message }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateLocal = (id: string, patch: Partial<RoomCategory>) => {
    setRooms((prev) => prev.map((r) => (r._id === id ? { ...r, ...patch } : r)));
  };

  const handleSave = async (room: RoomCategory) => {
    setFeedback(null);
    setSavingId(room._id);
    try {
      const res = await adminApi.updateRoom(room._id, {
        name: room.name,
        description: room.description,
        pricePerNight: room.pricePerNight,
        totalCount: room.totalCount,
        availableCount: room.availableCount,
        bookedCount: room.bookedCount,
        maintenanceCount: room.maintenanceCount,
        availabilityStatus: room.availabilityStatus,
        amenities: room.amenities || [],
        images: room.images,
      });
      setRooms((prev) => prev.map((r) => (r._id === room._id ? res.room : r)));
      setFeedback({ type: 'ok', msg: `${room.name.en} updated successfully.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to save room category.',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleImageUpload = async (room: RoomCategory, file?: File) => {
    if (!file) return;
    setFeedback(null);
    try {
      const uploaded = await adminApi.uploadImage(file, 'rooms');
      const nextImages = [
        {
          url: uploaded.url,
          publicId: uploaded.publicId,
          isPlaceholder: false,
          alt: { en: room.name.en, hi: room.name.hi },
        },
        ...room.images.filter((img) => !img.isPlaceholder),
      ];
      const res = await adminApi.updateRoom(room._id, { images: nextImages });
      setRooms((prev) => prev.map((r) => (r._id === room._id ? res.room : r)));
      setFeedback({ type: 'ok', msg: 'Room photograph uploaded and saved.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Upload failed.' });
    }
  };

  const handleRemoveImage = async (room: RoomCategory, idxToRemove: number) => {
    setFeedback(null);
    const remaining = room.images.filter((_, idx) => idx !== idxToRemove);
    const nextImages =
      remaining.length > 0
        ? remaining
        : [
            {
              url:
                room.slug === 'ac'
                  ? '/placeholders/room-ac-placeholder.svg'
                  : '/placeholders/room-nonac-placeholder.svg',
              publicId: `placeholder:room-${room.slug}`,
              isPlaceholder: true,
              alt: { en: room.name.en, hi: room.name.hi },
            },
          ];
    try {
      const res = await adminApi.updateRoom(room._id, { images: nextImages });
      setRooms((prev) => prev.map((r) => (r._id === room._id ? res.room : r)));
      setFeedback({ type: 'ok', msg: 'Room image updated.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Failed to remove image.' });
    }
  };

  if (loading) return <AdminPanelSkeleton rows={6} />;

  const combinedTotal = rooms.reduce((sum, r) => sum + (r.totalCount || 0), 0);

  return (
    <div className="admin-panel-grid">
      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Room Categories & Inventory</h2>
          <span className={`badge ${combinedTotal > maxRooms ? 'badge--danger' : 'badge--info'}`}>
            Configured: {combinedTotal} / {maxRooms} Total Rooms
          </span>
        </div>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-muted)' }}>
          Configure AC and Non-AC room counts (combined maximum: {maxRooms} rooms) and per-night
          rates (indicative range ₹1,200–₹1,500; AC price must exceed Non-AC price when both are set).
        </p>

        {feedback && (
          <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>
        )}
      </div>

      {rooms.map((room) => (
        <div key={room._id} className="admin-card">
          <div className="admin-card__header">
            <h2>
              {room.name.en} ({room.slug.toUpperCase()})
            </h2>
            <label className="btn btn--outline-dark btn--sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} aria-hidden="true" />
              <span>Upload Photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                hidden
                onChange={(e) => handleImageUpload(room, e.target.files?.[0])}
              />
            </label>
          </div>

          {room.images?.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              {room.images.map((img, idx) => (
                <div key={`${img.url}-${idx}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <img src={img.url} alt={room.name.en} className="admin-thumb" />
                  {img.isPlaceholder ? (
                    <span className="badge badge--warning">Placeholder</span>
                  ) : (
                    <ConfirmDeleteButton
                      onConfirm={() => handleRemoveImage(room, idx)}
                      ariaLabel={`Remove photo ${idx + 1}`}
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="admin-form-grid">
            <div className="form-field">
              <label>Category Name (English)</label>
              <input
                value={room.name.en}
                onChange={(e) =>
                  updateLocal(room._id, { name: { ...room.name, en: e.target.value } })
                }
              />
            </div>
            <div className="form-field">
              <label>Category Name (Hindi)</label>
              <input
                value={room.name.hi}
                onChange={(e) =>
                  updateLocal(room._id, { name: { ...room.name, hi: e.target.value } })
                }
              />
            </div>
            <div className="form-field">
              <label>Price Per Night (₹, leave empty if pending)</label>
              <input
                type="number"
                min={0}
                value={room.pricePerNight ?? ''}
                placeholder="e.g. 1450"
                onChange={(e) =>
                  updateLocal(room._id, {
                    pricePerNight: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="form-field">
              <label>Public Availability Status</label>
              <select
                value={room.availabilityStatus}
                onChange={(e) =>
                  updateLocal(room._id, {
                    availabilityStatus: e.target.value as RoomCategory['availabilityStatus'],
                  })
                }
              >
                <option value="available">Available</option>
                <option value="limited">Limited Availability</option>
                <option value="booked">Booked / Unavailable</option>
                <option value="maintenance">Under Maintenance</option>
              </select>
            </div>
            <div className="form-field">
              <label>Total Rooms in Category</label>
              <input
                type="number"
                min={0}
                max={27}
                value={room.totalCount}
                onChange={(e) =>
                  updateLocal(room._id, { totalCount: Math.max(0, Number(e.target.value)) })
                }
              />
            </div>
            <div className="form-field">
              <label>Available Rooms</label>
              <input
                type="number"
                min={0}
                max={27}
                value={room.availableCount}
                onChange={(e) =>
                  updateLocal(room._id, { availableCount: Math.max(0, Number(e.target.value)) })
                }
              />
            </div>
            <div className="form-field">
              <label>Booked Rooms</label>
              <input
                type="number"
                min={0}
                max={27}
                value={room.bookedCount}
                onChange={(e) =>
                  updateLocal(room._id, { bookedCount: Math.max(0, Number(e.target.value)) })
                }
              />
            </div>
            <div className="form-field">
              <label>Maintenance Rooms</label>
              <input
                type="number"
                min={0}
                max={27}
                value={room.maintenanceCount}
                onChange={(e) =>
                  updateLocal(room._id, { maintenanceCount: Math.max(0, Number(e.target.value)) })
                }
              />
            </div>
          </div>

          <div className="admin-form-grid">
            <div className="form-field">
              <label>Description (English)</label>
              <textarea
                rows={2}
                value={room.description.en}
                onChange={(e) =>
                  updateLocal(room._id, {
                    description: { ...room.description, en: e.target.value },
                  })
                }
              />
            </div>
            <div className="form-field">
              <label>Description (Hindi)</label>
              <textarea
                rows={2}
                value={room.description.hi}
                onChange={(e) =>
                  updateLocal(room._id, {
                    description: { ...room.description, hi: e.target.value },
                  })
                }
              />
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.65rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <label style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                Per-Room Amenities (shown on room card when populated)
              </label>
              <button
                type="button"
                className="btn btn--outline-dark btn--sm"
                onClick={() =>
                  updateLocal(room._id, {
                    amenities: [...(room.amenities || []), { en: '', hi: '' }],
                  })
                }
              >
                <Plus size={14} aria-hidden="true" />
                <span>Add Amenity</span>
              </button>
            </div>
            {(room.amenities || []).map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr auto',
                  gap: '0.5rem',
                  alignItems: 'center',
                }}
              >
                <input
                  placeholder="English (e.g. Attached Bathroom)"
                  value={item.en}
                  onChange={(e) => {
                    const next = [...(room.amenities || [])];
                    next[idx] = { ...item, en: e.target.value };
                    updateLocal(room._id, { amenities: next });
                  }}
                />
                <input
                  placeholder="Hindi (e.g. संलग्न बाथरूम)"
                  value={item.hi}
                  onChange={(e) => {
                    const next = [...(room.amenities || [])];
                    next[idx] = { ...item, hi: e.target.value };
                    updateLocal(room._id, { amenities: next });
                  }}
                />
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  aria-label="Remove amenity"
                  onClick={() =>
                    updateLocal(room._id, {
                      amenities: (room.amenities || []).filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          {room.availableCount + room.bookedCount + room.maintenanceCount > room.totalCount && (
            <div className="admin-toast admin-toast--err">
              Available ({room.availableCount}) + Booked ({room.bookedCount}) + Maintenance (
              {room.maintenanceCount}) exceeds category total ({room.totalCount}).
            </div>
          )}

          <div>
            <button
              type="button"
              className="btn btn--primary"
              disabled={
                savingId === room._id ||
                room.availableCount + room.bookedCount + room.maintenanceCount > room.totalCount
              }
              onClick={() => handleSave(room)}
            >
              {savingId === room._id ? 'Saving...' : `Save ${room.name.en}`}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
