import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Globe,
  Phone,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { LotusBloomSuccess } from '../components/common/SacredMotifs';
import { useLanguage } from '../context/LanguageContext';
import { publicApi } from '../api/client';
import { defaultBrandAssets } from '../config/brandAssets';
import type { IdUploadSessionInfo } from '../types/site';
import {
  GuestIdCard,
  type GuestFormEntry,
  type UploadedFileSlot,
} from '../components/public/GuestIdCard';
import './UploadIdPage.css';

const CONSENT_VERSION = 'v2-post-confirm-2026-12';
const MAX_ID_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function emptySlot(): UploadedFileSlot {
  return {
    file: null,
    previewUrl: '',
    fileToken: '',
    uploading: false,
    progress: 0,
    error: '',
  };
}

function createGuest(guestNumber: number): GuestFormEntry {
  return {
    guestNumber,
    guestName: '',
    idType: 'voter_id',
    front: emptySlot(),
    back: emptySlot(),
  };
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export const UploadIdPage: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const { lang, toggleLang } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<IdUploadSessionInfo | null>(null);
  const [invalidContact, setInvalidContact] = useState<string>('+91 9997544294');
  const [guests, setGuests] = useState<GuestFormEntry[]>([createGuest(1)]);
  const [consent, setConsent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    document.title =
      lang === 'hi'
        ? 'अतिथि पहचान पत्र अपलोड | श्री दाऊ दादा गेस्ट हाउस'
        : 'Guest ID Upload | Shri Dau Dada Guest House';

    const existingRobots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const prevRobotsContent = existingRobots?.getAttribute('content') ?? null;
    const robotsMeta = existingRobots ?? document.createElement('meta');
    robotsMeta.name = 'robots';
    robotsMeta.content = 'noindex, nofollow, noarchive';
    if (!existingRobots) document.head.appendChild(robotsMeta);

    const referrerMeta = document.createElement('meta');
    referrerMeta.name = 'referrer';
    referrerMeta.content = 'no-referrer';
    document.head.appendChild(referrerMeta);

    return () => {
      if (existingRobots && prevRobotsContent !== null) {
        existingRobots.content = prevRobotsContent;
      } else {
        robotsMeta.remove();
      }
      referrerMeta.remove();
    };
  }, [lang]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSession(null);

    publicApi
      .getIdUploadInfo(token)
      .then((info) => {
        if (cancelled) return;
        setSession(info);
        setInvalidContact(info.contactNumber || '+91 9997544294');
      })
      .catch(() => {
        if (cancelled) return;
        setSession(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    return () => {
      guests.forEach((g) => {
        if (g.front.previewUrl) URL.revokeObjectURL(g.front.previewUrl);
        if (g.back.previewUrl) URL.revokeObjectURL(g.back.previewUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateGuest = (idx: number, patch: Partial<GuestFormEntry>) => {
    setGuests((prev) => prev.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  };

  const updateSlot = (idx: number, side: 'front' | 'back', patch: Partial<UploadedFileSlot>) => {
    setGuests((prev) =>
      prev.map((g, i) =>
        i === idx ? { ...g, [side]: { ...g[side], ...patch } } : g
      )
    );
  };

  const handleFileSelect = async (
    idx: number,
    side: 'front' | 'back',
    file: File | undefined
  ) => {
    if (!file) return;
    const guest = guests[idx];
    if (!guest) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      updateSlot(idx, side, {
        error:
          lang === 'hi'
            ? 'केवल JPEG, PNG या WebP तस्वीर चुनें।'
            : 'Please select a JPEG, PNG, or WebP image.',
      });
      return;
    }

    if (file.size > MAX_ID_BYTES) {
      updateSlot(idx, side, {
        error:
          lang === 'hi'
            ? 'प्रत्येक तस्वीर 5 MB से कम होनी चाहिए।'
            : 'Each image must be 5 MB or smaller.',
      });
      return;
    }

    if (guest[side].previewUrl) {
      URL.revokeObjectURL(guest[side].previewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    updateSlot(idx, side, {
      file,
      previewUrl,
      fileToken: '',
      uploading: true,
      progress: 0,
      error: '',
    });

    try {
      const res = await publicApi.uploadIdProofFile(
        token,
        {
          file,
          guestNumber: guest.guestNumber,
          idType: guest.idType,
          side,
          guestName: guest.guestName.trim(),
        },
        (percent) => updateSlot(idx, side, { progress: percent })
      );

      updateSlot(idx, side, {
        fileToken: res.fileToken,
        uploading: false,
        progress: 100,
        error: '',
      });
    } catch (err) {
      updateSlot(idx, side, {
        fileToken: '',
        uploading: false,
        progress: 0,
        error:
          err instanceof Error
            ? err.message
            : lang === 'hi'
            ? 'अपलोड विफल रहा। कृपया पुनः प्रयास करें।'
            : 'Upload failed. Please try again.',
      });
    }
  };

  const handleClearSlot = (idx: number, side: 'front' | 'back') => {
    const guest = guests[idx];
    if (guest?.[side].previewUrl) {
      URL.revokeObjectURL(guest[side].previewUrl);
    }
    updateSlot(idx, side, emptySlot());
  };

  const handleAddGuest = () => {
    if (!session || guests.length >= session.numGuests) return;
    setGuests((prev) => [...prev, createGuest(prev.length + 1)]);
  };

  const handleRemoveGuest = (idx: number) => {
    if (idx === 0) return;
    const removed = guests[idx];
    if (removed?.front.previewUrl) URL.revokeObjectURL(removed.front.previewUrl);
    if (removed?.back.previewUrl) URL.revokeObjectURL(removed.back.previewUrl);
    setGuests((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((g, i) => ({ ...g, guestNumber: i + 1 }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (guests.some((g) => g.front.uploading || g.back.uploading)) {
      setSubmitError(
        lang === 'hi'
          ? 'कृपया सभी फ़ाइल अपलोड पूरे होने की प्रतीक्षा करें।'
          : 'Please wait for all document uploads to finish.'
      );
      return;
    }

    for (const g of guests) {
      if (g.guestName.trim().length < 2) {
        setSubmitError(
          lang === 'hi'
            ? `अतिथि ${g.guestNumber} का पूरा नाम दर्ज करें।`
            : `Please enter the full name for Guest ${g.guestNumber}.`
        );
        return;
      }
      if (!g.front.fileToken) {
        setSubmitError(
          lang === 'hi'
            ? `अतिथि ${g.guestNumber} के पहचान पत्र का फ्रंट फोटो अपलोड करें।`
            : `Please upload the front photo of Guest ${g.guestNumber}'s ID.`
        );
        return;
      }
    }

    if (!consent) {
      setSubmitError(
        lang === 'hi'
          ? 'कृपया दस्तावेज़ उपयोग की सहमति बॉक्स पर टिक करें।'
          : 'Please tick the consent box before submitting.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await publicApi.submitIdUpload(token, {
        consent: true,
        consentVersion: CONSENT_VERSION,
        guests: guests.map((g) => ({
          guestNumber: g.guestNumber,
          guestName: g.guestName.trim(),
          idType: g.idType,
          frontFileToken: g.front.fileToken,
          ...(g.back.fileToken ? { backFileToken: g.back.fileToken } : {}),
        })),
      });
      setSubmittedSuccess(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : lang === 'hi'
          ? 'सबमिट नहीं हो सका। कृपया पुनः प्रयास करें।'
          : 'Submission failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const phoneHref = `tel:${invalidContact.replace(/[^\d+]/g, '')}`;

  return (
    <div className="upload-id-page">
      <header className="upload-id-header">
        <div className="container upload-id-header__inner">
          <Link to="/" className="upload-id-header__brand">
            <img
              src={defaultBrandAssets.logoNavPng}
              alt="Shri Dau Dada Guest House"
              className="upload-id-header__logo"
            />
          </Link>
          <button type="button" className="lang-toggle" onClick={toggleLang}>
            <Globe size={14} aria-hidden="true" />
            <span>{lang === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>
        </div>
      </header>

      <main className="container upload-id-main">
        {loading && (
          <div className="upload-id-card">
            <p className="upload-id-muted">
              {lang === 'hi' ? 'सुरक्षित लिंक की जांच हो रही है...' : 'Verifying secure link...'}
            </p>
          </div>
        )}

        {!loading && !session && !submittedSuccess && (
          <div className="upload-id-card upload-id-card--centered">
            <AlertCircle size={36} className="upload-id-icon--warn" aria-hidden="true" />
            <h1 className="upload-id-title">
              {lang === 'hi'
                ? 'यह पहचान पत्र लिंक अमान्य या समाप्त हो गया है'
                : 'This ID upload link is unavailable'}
            </h1>
            <p className="upload-id-desc">
              {lang === 'hi'
                ? 'यह लिंक समाप्त, उपयोग किया जा चुका या रद्द हो सकता है। नए लिंक या सहायता के लिए कृपया गेस्ट हाउस से संपर्क करें:'
                : 'This link may be invalid, expired, already submitted, or revoked. Please contact the guest house for assistance:'}
            </p>
            <a href={phoneHref} className="btn btn--primary">
              <Phone size={16} aria-hidden="true" />
              <span>{invalidContact}</span>
            </a>
          </div>
        )}

        {submittedSuccess && (
          <div className="upload-id-card upload-id-card--centered">
            <span style={{ color: 'var(--color-tulsi)' }}>
              <LotusBloomSuccess />
            </span>
            <h1 className="upload-id-title">
              {lang === 'hi'
                ? 'पहचान पत्र सुरक्षित रूप से प्राप्त हुए'
                : 'ID Documents Submitted Securely'}
            </h1>
            <p className="upload-id-desc">
              {lang === 'hi'
                ? 'धन्यवाद। आपके दस्तावेज़ गोपनीय रूप से सहेज लिए गए हैं और यह लिंक अब निष्क्रिय हो गया है। आगमन पर आपका स्वागत है।'
                : 'Thank you. Your documents have been stored privately and this link is now deactivated. We look forward to welcoming you.'}
            </p>
            <Link to="/" className="btn btn--outline-dark">
              {lang === 'hi' ? 'मुख्य पृष्ठ पर जाएँ' : 'Return to Website'}
            </Link>
          </div>
        )}

        {!loading && session && !submittedSuccess && (
          <form className="upload-id-form" onSubmit={handleSubmit} noValidate>
            <div className="upload-id-card">
              <div className="upload-id-badge">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>
                  {lang === 'hi' ? 'बुकिंग स्थिति: कन्फर्म' : 'Booking: Confirmed'}
                </span>
              </div>
              <h1 className="upload-id-title">
                {lang === 'hi'
                  ? `नमस्ते ${session.firstName}, अपना पहचान पत्र अपलोड करें`
                  : `Namaste ${session.firstName}, upload guest ID proof`}
              </h1>

              <dl className="upload-id-summary">
                <div>
                  <dt>{lang === 'hi' ? 'कक्ष श्रेणी' : 'Room Type'}</dt>
                  <dd>{session.roomType === 'ac' ? 'AC Room' : 'Non-AC Room'}</dd>
                </div>
                <div>
                  <dt>{lang === 'hi' ? 'चेक-इन' : 'Check-in'}</dt>
                  <dd>{formatShortDate(session.checkIn)}</dd>
                </div>
                <div>
                  <dt>{lang === 'hi' ? 'चेक-आउट' : 'Check-out'}</dt>
                  <dd>{formatShortDate(session.checkOut)}</dd>
                </div>
                <div>
                  <dt>{lang === 'hi' ? 'अतिथि संख्या' : 'Guests'}</dt>
                  <dd>{session.numGuests}</dd>
                </div>
              </dl>

              <div className="upload-id-notice" role="note">
                <strong>
                  {lang === 'hi'
                    ? 'स्वीकृत पहचान पत्र: मतदाता पहचान पत्र (Voter ID), ड्राइविंग लाइसेंस या पासपोर्ट।'
                    : 'Accepted IDs: Voter ID, Driving Licence, or Passport.'}
                </strong>
                <p>
                  {lang === 'hi'
                    ? 'कृपया आधार कार्ड अपलोड न करें। यदि आपके पास केवल आधार कार्ड है, तो कृपया चेक-इन के समय सीधे दिखाएँ।'
                    : 'Please do not upload Aadhaar. If Aadhaar is your only ID, show it at check-in.'}
                </p>
              </div>
            </div>

            {guests.map((guest, idx) => (
              <GuestIdCard
                key={guest.guestNumber}
                guest={guest}
                index={idx}
                lang={lang}
                onUpdateGuest={updateGuest}
                onSelectFile={(i, side, file) => void handleFileSelect(i, side, file)}
                onClearSlot={handleClearSlot}
                onRemoveGuest={handleRemoveGuest}
              />
            ))}

            {guests.length < session.numGuests && (
              <button
                type="button"
                className="btn btn--outline-dark upload-id-add-guest"
                onClick={handleAddGuest}
              >
                <Plus size={16} aria-hidden="true" />
                <span>
                  {lang === 'hi'
                    ? `अतिरिक्त वयस्क अतिथि जोड़ें (${guests.length}/${session.numGuests})`
                    : `Add Additional Adult Guest (${guests.length}/${session.numGuests})`}
                </span>
              </button>
            )}

            <div className="upload-id-card">
              <label className="upload-id-consent">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    setSubmitError(null);
                  }}
                />
                <span>
                  {lang === 'hi' ? (
                    <>
                      मैं इस कन्फर्म बुकिंग के चेक-इन और कानूनी अतिथि सत्यापन के लिए ये पहचान पत्र साझा करने की सहमति देता/देती हूँ।
                      इन्हें केवल गेस्ट हाउस के <strong>स्वामी (Owner)</strong> देख सकते हैं, चेक-आउट के{' '}
                      <strong>{session.retentionDays} दिनों</strong> बाद ये स्वतः हटा दिए जाते हैं, और आप{' '}
                      {invalidContact} पर कॉल करके इन्हें पहले भी हटवा सकते हैं।{' '}
                      <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer">
                        गोपनीयता नीति पढ़ें
                      </Link>
                      ।
                    </>
                  ) : (
                    <>
                      I consent to share these ID images for check-in verification of my confirmed stay.
                      Only the guest house <strong>Owner</strong> can view them, they are automatically
                      deleted <strong>{session.retentionDays} days</strong> after check-out, and you may
                      request earlier deletion by calling {invalidContact}.{' '}
                      <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer">
                        Read Privacy Policy
                      </Link>
                      .
                    </>
                  )}
                </span>
              </label>

              {submitError && (
                <div className="upload-id-error" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn--primary upload-id-submit"
                disabled={submitting}
              >
                <ShieldCheck size={18} aria-hidden="true" />
                <span>
                  {submitting
                    ? lang === 'hi'
                      ? 'सुरक्षित रूप से सबमिट हो रहा है...'
                      : 'Submitting securely...'
                    : lang === 'hi'
                    ? 'पहचान पत्र सुरक्षित रूप से सबमिट करें'
                    : 'Submit ID Documents Securely'}
                </span>
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};
