import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/client';
import type { FaqItem, GuestReviewItem, HowToReach, StayInfo, YatraGuide } from '../../types/site';
import { AdminPanelSkeleton } from '../common/Skeleton';

const EMPTY_STAY: StayInfo = {
  checkInTime: { en: '', hi: '' },
  checkOutTime: { en: '', hi: '' },
  idProof: { en: '', hi: '' },
  cancellationPolicy: { en: '', hi: '' },
  advancePayment: { en: '', hi: '' },
  parkingInfo: { en: '', hi: '' },
  foodNearby: { en: '', hi: '' },
};

const EMPTY_YATRA: YatraGuide = {
  parikramaTips: { en: '', hi: '' },
  darshanLastVerified: '',
  darshanTimings: [],
  festivals: [],
};

const EMPTY_REACH: HowToReach = {
  fromMathura: { distanceText: '', note: { en: '', hi: '' } },
  fromDelhi: { distanceText: '', note: { en: '', hi: '' } },
  fromAgra: { distanceText: '', note: { en: '', hi: '' } },
};

const STAY_FIELD_LABELS: Array<{ key: keyof StayInfo; label: string }> = [
  { key: 'checkInTime', label: 'Check-in Time' },
  { key: 'checkOutTime', label: 'Check-out Time' },
  { key: 'idProof', label: 'ID Proof Requirements' },
  { key: 'cancellationPolicy', label: 'Cancellation Policy' },
  { key: 'advancePayment', label: 'Advance & Payment Terms' },
  { key: 'parkingInfo', label: 'Parking Information' },
  { key: 'foodNearby', label: 'Food & Prasad Nearby' },
];

const QUICK_FESTIVALS = [
  { en: 'Govardhan Puja', hi: 'गोवर्धन पूजा' },
  { en: 'Mudiya Purnima', hi: 'मुड़िया पूर्णिमा' },
  { en: 'Baldev Chhath', hi: 'बलदेव छठ' },
];

export const StayGuideAdminPanel: React.FC = () => {
  const [stayInfo, setStayInfo] = useState<StayInfo>(EMPTY_STAY);
  const [yatraGuide, setYatraGuide] = useState<YatraGuide>(EMPTY_YATRA);
  const [howToReach, setHowToReach] = useState<HowToReach>(EMPTY_REACH);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [guestReviews, setGuestReviews] = useState<GuestReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    adminApi
      .getSiteConfig()
      .then((res) => {
        if (res.config.stayInfo) setStayInfo({ ...EMPTY_STAY, ...res.config.stayInfo });
        if (res.config.yatraGuide) setYatraGuide({ ...EMPTY_YATRA, ...res.config.yatraGuide });
        if (res.config.howToReach) setHowToReach({ ...EMPTY_REACH, ...res.config.howToReach });
        if (Array.isArray(res.config.faqs)) setFaqs(res.config.faqs);
        if (Array.isArray(res.config.guestReviews)) setGuestReviews(res.config.guestReviews);
      })
      .catch((err) => setFeedback({ type: 'err', msg: err.message }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <AdminPanelSkeleton rows={7} />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await adminApi.updateSiteConfig({ stayInfo, yatraGuide, howToReach, faqs, guestReviews });
      if (res.config.stayInfo) setStayInfo({ ...EMPTY_STAY, ...res.config.stayInfo });
      if (res.config.yatraGuide) setYatraGuide({ ...EMPTY_YATRA, ...res.config.yatraGuide });
      if (res.config.howToReach) setHowToReach({ ...EMPTY_REACH, ...res.config.howToReach });
      if (Array.isArray(res.config.faqs)) setFaqs(res.config.faqs);
      if (Array.isArray(res.config.guestReviews)) setGuestReviews(res.config.guestReviews);
      setFeedback({ type: 'ok', msg: 'Stay details, Yatra Guide, Routes, and FAQs saved.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="admin-panel-grid" onSubmit={handleSave}>
      <div className="admin-card">
        <div className="admin-card__header">
          <div>
            <h2>Stay Info, Yatra Guide, Connectivity & FAQ</h2>
            <p className="admin-muted">
              Only sections and fields filled in below appear publicly. Empty fields stay hidden so no unverified details are shown.
            </p>
          </div>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save All Sections'}
          </button>
        </div>

        {feedback && <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>}
      </div>

      {/* 1. Stay Information */}
      <div className="admin-card">
        <h2>1. Stay Information & House Policies</h2>
        {STAY_FIELD_LABELS.map((item) => (
          <div key={item.key} className="admin-form-grid">
            <div className="form-field">
              <label>{item.label} (English)</label>
              <input
                value={stayInfo[item.key]?.en || ''}
                onChange={(e) =>
                  setStayInfo({
                    ...stayInfo,
                    [item.key]: { ...stayInfo[item.key], en: e.target.value },
                  })
                }
              />
            </div>
            <div className="form-field">
              <label>{item.label} (Hindi)</label>
              <input
                value={stayInfo[item.key]?.hi || ''}
                onChange={(e) =>
                  setStayInfo({
                    ...stayInfo,
                    [item.key]: { ...stayInfo[item.key], hi: e.target.value },
                  })
                }
              />
            </div>
          </div>
        ))}
      </div>

      {/* 2. Braj Yatra Guide */}
      <div className="admin-card">
        <h2>2. Braj Yatra Guide</h2>
        <div className="admin-form-grid">
          <div className="form-field">
            <label>Parikrama Tips (English)</label>
            <textarea
              rows={3}
              value={yatraGuide.parikramaTips?.en || ''}
              onChange={(e) =>
                setYatraGuide({
                  ...yatraGuide,
                  parikramaTips: { ...yatraGuide.parikramaTips, en: e.target.value },
                })
              }
            />
          </div>
          <div className="form-field">
            <label>Parikrama Tips (Hindi)</label>
            <textarea
              rows={3}
              value={yatraGuide.parikramaTips?.hi || ''}
              onChange={(e) =>
                setYatraGuide({
                  ...yatraGuide,
                  parikramaTips: { ...yatraGuide.parikramaTips, hi: e.target.value },
                })
              }
            />
          </div>
        </div>

        <div className="form-field" style={{ maxWidth: 280 }}>
          <label>Temple Darshan Timings Last Verified Date</label>
          <input
            type="date"
            value={yatraGuide.darshanLastVerified || ''}
            onChange={(e) => setYatraGuide({ ...yatraGuide, darshanLastVerified: e.target.value })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ fontSize: 'var(--text-lg)' }}>Temple Darshan Timings</h3>
          <button
            type="button"
            className="btn btn--outline-dark btn--sm"
            onClick={() =>
              setYatraGuide({
                ...yatraGuide,
                darshanTimings: [
                  ...yatraGuide.darshanTimings,
                  { templeName: { en: '', hi: '' }, timingText: { en: '', hi: '' } },
                ],
              })
            }
          >
            <Plus size={14} aria-hidden="true" /> Add Temple Timing
          </button>
        </div>

        {yatraGuide.darshanTimings.map((row, idx) => (
          <div key={idx} className="admin-form-grid" style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--color-border)' }}>
            <div className="form-field">
              <label>Temple Name (EN / HI)</label>
              <input
                placeholder="English temple name"
                value={row.templeName.en}
                onChange={(e) => {
                  const next = [...yatraGuide.darshanTimings];
                  next[idx] = { ...row, templeName: { ...row.templeName, en: e.target.value } };
                  setYatraGuide({ ...yatraGuide, darshanTimings: next });
                }}
              />
              <input
                placeholder="Hindi temple name"
                value={row.templeName.hi}
                onChange={(e) => {
                  const next = [...yatraGuide.darshanTimings];
                  next[idx] = { ...row, templeName: { ...row.templeName, hi: e.target.value } };
                  setYatraGuide({ ...yatraGuide, darshanTimings: next });
                }}
              />
            </div>
            <div className="form-field">
              <label>Verified Darshan Timing (EN / HI)</label>
              <input
                placeholder="English timing (e.g. 5:00 AM - 12:00 PM)"
                value={row.timingText.en}
                onChange={(e) => {
                  const next = [...yatraGuide.darshanTimings];
                  next[idx] = { ...row, timingText: { ...row.timingText, en: e.target.value } };
                  setYatraGuide({ ...yatraGuide, darshanTimings: next });
                }}
              />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  placeholder="Hindi timing"
                  value={row.timingText.hi}
                  onChange={(e) => {
                    const next = [...yatraGuide.darshanTimings];
                    next[idx] = { ...row, timingText: { ...row.timingText, hi: e.target.value } };
                    setYatraGuide({ ...yatraGuide, darshanTimings: next });
                  }}
                />
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  aria-label="Remove temple timing"
                  onClick={() =>
                    setYatraGuide({
                      ...yatraGuide,
                      darshanTimings: yatraGuide.darshanTimings.filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ fontSize: 'var(--text-lg)' }}>Braj Festivals</h3>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {QUICK_FESTIVALS.map((preset) => (
              <button
                key={preset.en}
                type="button"
                className="btn btn--outline-dark btn--sm"
                onClick={() =>
                  setYatraGuide({
                    ...yatraGuide,
                    festivals: [...yatraGuide.festivals, { name: preset, note: { en: '', hi: '' } }],
                  })
                }
              >
                + {preset.en}
              </button>
            ))}
            <button
              type="button"
              className="btn btn--outline-dark btn--sm"
              onClick={() =>
                setYatraGuide({
                  ...yatraGuide,
                  festivals: [...yatraGuide.festivals, { name: { en: '', hi: '' }, note: { en: '', hi: '' } }],
                })
              }
            >
              <Plus size={14} aria-hidden="true" /> Add Festival
            </button>
          </div>
        </div>

        {yatraGuide.festivals.map((fest, idx) => (
          <div key={idx} className="admin-form-grid" style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--color-border)' }}>
            <div className="form-field">
              <label>Festival Name (EN / HI)</label>
              <input
                placeholder="English name"
                value={fest.name.en}
                onChange={(e) => {
                  const next = [...yatraGuide.festivals];
                  next[idx] = { ...fest, name: { ...fest.name, en: e.target.value } };
                  setYatraGuide({ ...yatraGuide, festivals: next });
                }}
              />
              <input
                placeholder="Hindi name"
                value={fest.name.hi}
                onChange={(e) => {
                  const next = [...yatraGuide.festivals];
                  next[idx] = { ...fest, name: { ...fest.name, hi: e.target.value } };
                  setYatraGuide({ ...yatraGuide, festivals: next });
                }}
              />
            </div>
            <div className="form-field">
              <label>Verified Dates / Pilgrim Note (EN / HI)</label>
              <input
                placeholder="English dates or note"
                value={fest.note.en}
                onChange={(e) => {
                  const next = [...yatraGuide.festivals];
                  next[idx] = { ...fest, note: { ...fest.note, en: e.target.value } };
                  setYatraGuide({ ...yatraGuide, festivals: next });
                }}
              />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  placeholder="Hindi dates or note"
                  value={fest.note.hi}
                  onChange={(e) => {
                    const next = [...yatraGuide.festivals];
                    next[idx] = { ...fest, note: { ...fest.note, hi: e.target.value } };
                    setYatraGuide({ ...yatraGuide, festivals: next });
                  }}
                />
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  aria-label="Remove festival"
                  onClick={() =>
                    setYatraGuide({
                      ...yatraGuide,
                      festivals: yatraGuide.festivals.filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3. How to Reach */}
      <div className="admin-card">
        <h2>3. How to Reach (Distances & Travel Notes)</h2>
        {(
          [
            { key: 'fromMathura', label: 'From Mathura Junction' },
            { key: 'fromDelhi', label: 'From Delhi NCR' },
            { key: 'fromAgra', label: 'From Agra' },
          ] as const
        ).map((origin) => (
          <div key={origin.key} className="admin-form-grid">
            <div className="form-field">
              <label>{origin.label} — Distance</label>
              <input
                placeholder="e.g. ~24 km via Govardhan Road"
                value={howToReach[origin.key]?.distanceText || ''}
                onChange={(e) =>
                  setHowToReach({
                    ...howToReach,
                    [origin.key]: { ...howToReach[origin.key], distanceText: e.target.value },
                  })
                }
              />
            </div>
            <div className="form-field">
              <label>{origin.label} — Route Note (English)</label>
              <input
                value={howToReach[origin.key]?.note?.en || ''}
                onChange={(e) =>
                  setHowToReach({
                    ...howToReach,
                    [origin.key]: {
                      ...howToReach[origin.key],
                      note: { ...howToReach[origin.key]?.note, en: e.target.value },
                    },
                  })
                }
              />
            </div>
            <div className="form-field">
              <label>{origin.label} — Route Note (Hindi)</label>
              <input
                value={howToReach[origin.key]?.note?.hi || ''}
                onChange={(e) =>
                  setHowToReach({
                    ...howToReach,
                    [origin.key]: {
                      ...howToReach[origin.key],
                      note: { ...howToReach[origin.key]?.note, hi: e.target.value },
                    },
                  })
                }
              />
            </div>
          </div>
        ))}
      </div>

      {/* 4. FAQs */}
      <div className="admin-card">
        <div className="admin-card__header">
          <h2>4. Frequently Asked Questions (FAQ)</h2>
          <button
            type="button"
            className="btn btn--outline-dark btn--sm"
            onClick={() =>
              setFaqs([...faqs, { question: { en: '', hi: '' }, answer: { en: '', hi: '' } }])
            }
          >
            <Plus size={14} aria-hidden="true" /> Add FAQ
          </button>
        </div>

        {faqs.map((faq, idx) => (
          <div key={idx} className="admin-form-grid" style={{ paddingBottom: '0.85rem', borderBottom: '1px solid var(--color-border)' }}>
            <div className="form-field">
              <label>Question (English)</label>
              <input
                value={faq.question.en}
                onChange={(e) => {
                  const next = [...faqs];
                  next[idx] = { ...faq, question: { ...faq.question, en: e.target.value } };
                  setFaqs(next);
                }}
              />
              <label>Question (Hindi)</label>
              <input
                value={faq.question.hi}
                onChange={(e) => {
                  const next = [...faqs];
                  next[idx] = { ...faq, question: { ...faq.question, hi: e.target.value } };
                  setFaqs(next);
                }}
              />
            </div>
            <div className="form-field">
              <label>Answer (English)</label>
              <textarea
                rows={2}
                value={faq.answer.en}
                onChange={(e) => {
                  const next = [...faqs];
                  next[idx] = { ...faq, answer: { ...faq.answer, en: e.target.value } };
                  setFaqs(next);
                }}
              />
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label>Answer (Hindi)</label>
                  <textarea
                    rows={2}
                    value={faq.answer.hi}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...faq, answer: { ...faq.answer, hi: e.target.value } };
                      setFaqs(next);
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  aria-label="Delete FAQ"
                  onClick={() => setFaqs(faqs.filter((_, i) => i !== idx))}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Guest Words (Published Reviews)</h2>
          <button
            type="button"
            className="btn btn--outline-dark btn--sm"
            onClick={() =>
              setGuestReviews([
                ...guestReviews,
                { guestName: '', stayDate: '', quote: { en: '', hi: '' }, isPublished: true },
              ])
            }
          >
            <Plus size={14} aria-hidden="true" /> Add Guest Review
          </button>
        </div>
        {guestReviews.length === 0 && (
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)' }}>
            No guest reviews added yet. The Guest Words section stays hidden on the website until you publish a real review.
          </p>
        )}
        {guestReviews.map((rev, idx) => (
          <div key={idx} className="admin-form-grid" style={{ paddingBottom: '0.85rem', borderBottom: '1px solid var(--color-border)' }}>
            <div className="form-field">
              <label>Guest Name</label>
              <input
                value={rev.guestName}
                onChange={(e) => {
                  const next = [...guestReviews];
                  next[idx] = { ...rev, guestName: e.target.value };
                  setGuestReviews(next);
                }}
              />
              <label>Stay Month / Year (Optional)</label>
              <input
                placeholder="e.g. Nov 2026"
                value={rev.stayDate}
                onChange={(e) => {
                  const next = [...guestReviews];
                  next[idx] = { ...rev, stayDate: e.target.value };
                  setGuestReviews(next);
                }}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.35rem' }}>
                <input
                  type="checkbox"
                  checked={rev.isPublished}
                  onChange={(e) => {
                    const next = [...guestReviews];
                    next[idx] = { ...rev, isPublished: e.target.checked };
                    setGuestReviews(next);
                  }}
                  style={{ width: 'auto' }}
                />
                <span>Published on website</span>
              </label>
            </div>
            <div className="form-field">
              <label>Guest Quote (English)</label>
              <textarea
                rows={2}
                value={rev.quote.en}
                onChange={(e) => {
                  const next = [...guestReviews];
                  next[idx] = { ...rev, quote: { ...rev.quote, en: e.target.value } };
                  setGuestReviews(next);
                }}
              />
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label>Guest Quote (Hindi)</label>
                  <textarea
                    rows={2}
                    value={rev.quote.hi}
                    onChange={(e) => {
                      const next = [...guestReviews];
                      next[idx] = { ...rev, quote: { ...rev.quote, hi: e.target.value } };
                      setGuestReviews(next);
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  aria-label="Delete review"
                  onClick={() => setGuestReviews(guestReviews.filter((_, i) => i !== idx))}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </form>
  );
};