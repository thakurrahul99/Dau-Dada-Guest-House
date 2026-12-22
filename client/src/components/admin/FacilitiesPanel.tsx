import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { Facility } from '../../types/site';

const ICON_OPTIONS = [
  'wifi',
  'car',
  'bell',
  'zap',
  'landmark',
  'users',
  'flame',
  'shield',
  'wind',
  'bath',
  'check',
];

export const FacilitiesPanel: React.FC = () => {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [newEn, setNewEn] = useState('');
  const [newHi, setNewHi] = useState('');
  const [newDescEn, setNewDescEn] = useState('');
  const [newDescHi, setNewDescHi] = useState('');
  const [newIcon, setNewIcon] = useState('check');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    adminApi
      .getFacilities()
      .then((res) => setFacilities(res.facilities))
      .catch((err) => setFeedback({ type: 'err', msg: err.message }));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEn.trim() || !newHi.trim()) return;
    try {
      const res = await adminApi.createFacility({
        title: { en: newEn.trim(), hi: newHi.trim() },
        description: { en: newDescEn.trim(), hi: newDescHi.trim() },
        icon: newIcon,
        isActive: true,
        displayOrder: facilities.length + 1,
      });
      setFacilities((prev) => [...prev, res.facility]);
      setNewEn('');
      setNewHi('');
      setNewDescEn('');
      setNewDescHi('');
      setFeedback({ type: 'ok', msg: 'Facility added.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Failed to add.' });
    }
  };

  const handleSave = async (fac: Facility) => {
    try {
      const res = await adminApi.updateFacility(fac._id, {
        title: fac.title,
        description: fac.description,
        icon: fac.icon,
        isActive: fac.isActive,
      });
      setFacilities((prev) => prev.map((f) => (f._id === fac._id ? res.facility : f)));
      setFeedback({ type: 'ok', msg: `${fac.title.en} updated.` });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Update failed.' });
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= facilities.length) return;
    const prevList = facilities;
    const next = [...facilities];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setFacilities(next);
    try {
      await adminApi.reorderFacilities(next.map((f) => f._id));
    } catch (err) {
      setFacilities(prevList);
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Reorder failed.' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminApi.deleteFacility(id);
      setFacilities((prev) => prev.filter((f) => f._id !== id));
      setFeedback({ type: 'ok', msg: 'Facility removed.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  return (
    <div className="admin-panel-grid">
      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Add Facility</h2>
        </div>
        {feedback && (
          <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>
        )}
        <form className="booking-form" onSubmit={handleAdd}>
          <div className="admin-form-grid">
            <div className="form-field">
              <label>Title (English) *</label>
              <input value={newEn} onChange={(e) => setNewEn(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Title (Hindi) *</label>
              <input value={newHi} onChange={(e) => setNewHi(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Icon</label>
              <select value={newIcon} onChange={(e) => setNewIcon(e.target.value)}>
                {ICON_OPTIONS.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Description (English)</label>
              <input value={newDescEn} onChange={(e) => setNewDescEn(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Description (Hindi)</label>
              <input value={newDescHi} onChange={(e) => setNewDescHi(e.target.value)} />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn--primary">
              <Plus size={16} />
              <span>Add Facility</span>
            </button>
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Confirmed Facilities ({facilities.length})</h2>
        </div>
        <div className="admin-panel-grid">
          {facilities.map((fac, idx) => (
            <div
              key={fac._id}
              style={{
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.9rem',
                display: 'grid',
                gap: '0.75rem',
              }}
            >
              <div className="admin-form-grid">
                <div className="form-field">
                  <label>Title (EN)</label>
                  <input
                    value={fac.title.en}
                    onChange={(e) =>
                      setFacilities((prev) =>
                        prev.map((f) =>
                          f._id === fac._id
                            ? { ...f, title: { ...f.title, en: e.target.value } }
                            : f
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Title (HI)</label>
                  <input
                    value={fac.title.hi}
                    onChange={(e) =>
                      setFacilities((prev) =>
                        prev.map((f) =>
                          f._id === fac._id
                            ? { ...f, title: { ...f.title, hi: e.target.value } }
                            : f
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Description (EN)</label>
                  <input
                    value={fac.description.en}
                    onChange={(e) =>
                      setFacilities((prev) =>
                        prev.map((f) =>
                          f._id === fac._id
                            ? { ...f, description: { ...f.description, en: e.target.value } }
                            : f
                        )
                      )
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Description (HI)</label>
                  <input
                    value={fac.description.hi}
                    onChange={(e) =>
                      setFacilities((prev) =>
                        prev.map((f) =>
                          f._id === fac._id
                            ? { ...f, description: { ...f.description, hi: e.target.value } }
                            : f
                        )
                      )
                    }
                  />
                </div>
              </div>
              <div className="admin-row-actions">
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => handleSave(fac)}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() => handleSave({ ...fac, isActive: !fac.isActive })}
                >
                  {fac.isActive ? 'Active' : 'Inactive'}
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === facilities.length - 1}
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={() => handleDelete(fac._id)}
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
