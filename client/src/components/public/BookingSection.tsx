import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ExternalLink, MessageCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { publicApi } from '../../api/client';
import type { IdentityDocumentType } from '../../types/site';
import './BookingSection.css';

interface BookingSectionProps {
  selectedRoomType: 'ac' | 'non-ac';
  onChangeRoomType: (roomType: 'ac' | 'non-ac') => void;
  whatsappNumber?: string;
}

interface FormState {
  fullName: string;
  mobile: string;
  checkIn: string;
  checkOut: string;
  roomType: 'ac' | 'non-ac';
  numRooms: string;
  numGuests: string;
  specialRequests: string;
}

interface GuestIdProofState {
  idType: IdentityDocumentType;
  file: File | null;
}

const ID_PROOF_MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_ID_PROOF_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

function createEmptyGuestProof(): GuestIdProofState {
  return { idType: 'masked_aadhaar', file: null };
}

function getTodayYmd(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  selectedRoomType,
  onChangeRoomType,
  whatsappNumber = '+91 9997544294',
}) => {
  const { lang, t } = useLanguage();

  const [form, setForm] = useState<FormState>({
    fullName: '',
    mobile: '',
    checkIn: '',
    checkOut: '',
    roomType: selectedRoomType,
    numRooms: '1',
    numGuests: '2',
    specialRequests: '',
  });
  const [guestProofs, setGuestProofs] = useState<GuestIdProofState[]>([
    createEmptyGuestProof(),
    createEmptyGuestProof(),
  ]);
  const [guestProofErrors, setGuestProofErrors] = useState<Record<number, string>>({});
  const [idProofConsent, setIdProofConsent] = useState(false);
  const [idProofConsentError, setIdProofConsentError] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(
    null
  );

  useEffect(() => {
    setForm((prev) => ({ ...prev, roomType: selectedRoomType }));
  }, [selectedRoomType]);

  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    whatsappUrl: string;
    duplicatePrevented: boolean;
    popupBlocked: boolean;
  } | null>(null);

  const today = getTodayYmd();

  const updateField = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === 'numGuests') {
      const count = Number(value);
      if (Number.isInteger(count) && count >= 1 && count <= 100) {
        setGuestProofs((prev) =>
          count > prev.length
            ? [...prev, ...Array.from({ length: count - prev.length }, createEmptyGuestProof)]
            : prev.slice(0, count)
        );
        setGuestProofErrors({});
      }
    }
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    const v = t.booking.validation;

    if (form.fullName.trim().length < 2) {
      next.fullName = v.fullNameRequired;
    }

    const cleanedMobile = form.mobile.replace(/[\s-]/g, '');
    if (!/^(\+91)?[6-9]\d{9}$/.test(cleanedMobile)) {
      next.mobile = v.mobileInvalid;
    }

    if (!form.checkIn || form.checkIn < today) {
      next.checkIn = v.checkInRequired;
    }

    if (!form.checkOut) {
      next.checkOut = v.checkOutRequired;
    } else if (form.checkIn && form.checkOut <= form.checkIn) {
      next.checkOut = v.checkOutAfter;
    }

    if (form.roomType !== 'ac' && form.roomType !== 'non-ac') {
      next.roomType = v.roomTypeRequired;
    }

    const roomsCount = Number(form.numRooms);
    if (!Number.isInteger(roomsCount) || roomsCount < 1) {
      next.numRooms = v.numRoomsInvalid;
    }

    const guestsCount = Number(form.numGuests);
    if (!Number.isInteger(guestsCount) || guestsCount < 1 || guestsCount > 100) {
      next.numGuests = v.numGuestsInvalid;
    }

    const nextProofErrors: Record<number, string> = {};
    if (Number.isInteger(guestsCount) && guestsCount >= 1 && guestsCount <= 100) {
      for (let index = 0; index < guestsCount; index += 1) {
        const file = guestProofs[index]?.file;
        if (!file) {
          nextProofErrors[index] = v.idProofRequired;
        } else if (!ACCEPTED_ID_PROOF_TYPES.has(file.type)) {
          nextProofErrors[index] = v.idProofFileType;
        } else if (file.size > ID_PROOF_MAX_BYTES) {
          nextProofErrors[index] = v.idProofFileSize;
        }
      }
    }
    setErrors(next);
    setGuestProofErrors(nextProofErrors);
    setIdProofConsentError(!idProofConsent);
    return (
      Object.keys(next).length === 0 &&
      Object.keys(nextProofErrors).length === 0 &&
      idProofConsent
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
      const guestCount = Number(form.numGuests);
      const uploadedProofTokens: string[] = [];
      for (let index = 0; index < guestCount; index += 1) {
        const proof = guestProofs[index];
        if (!proof?.file) {
          throw new Error(t.booking.validation.idProofRequired);
        }
        setUploadProgress({ current: index + 1, total: guestCount });
        const uploaded = await publicApi.uploadIdProof(proof.file, proof.idType, index + 1);
        uploadedProofTokens.push(uploaded.uploadToken);
      }

      const res = await publicApi.submitEnquiry({
        fullName: form.fullName.trim(),
        mobile: form.mobile.trim(),
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        roomType: form.roomType,
        numRooms: Number(form.numRooms),
        numGuests: Number(form.numGuests),
        specialRequests: form.specialRequests.trim(),
        language: lang,
        idProofUploads: uploadedProofTokens,
        idProofConsent,
      });

      // Open WhatsApp safely in a new tab; user sends the message manually
      const opened = window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');

      setSubmittedResult({
        whatsappUrl: res.whatsappUrl,
        duplicatePrevented: res.duplicatePrevented,
        popupBlocked: !opened,
      });
      setGuestProofs((prev) => prev.map((proof) => ({ ...proof, file: null })));
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.booking.errorRetry);
    } finally {
      setUploadProgress(null);
      setSubmitting(false);
    }
  };

  return (
    <section id="book" className="section section--ivory booking-section">
      <div className="container">
        <div className="booking-folio">
          <div className="booking-concierge">
            <span className="booking-concierge__eyebrow">{t.booking.eyebrow}</span>
            <h2 className="booking-concierge__title">{t.booking.title}</h2>
            <p className="booking-concierge__subtitle">{t.booking.subtitle}</p>

            <div className="booking-steps">
              <h3 className="booking-steps__heading">{t.booking.processTitle}</h3>
              <ol className="booking-steps__list">
                <li>{t.booking.step1}</li>
                <li>{t.booking.step2}</li>
                <li>{t.booking.step3}</li>
                <li>{t.booking.step4}</li>
              </ol>
            </div>

            <p className="booking-disclaimer">{t.booking.disclaimer}</p>
          </div>

          <div className="booking-card">
            {submittedResult ? (
              <div className="booking-success" role="status">
                <div className="booking-success__icon">
                  <CheckCircle2 size={30} aria-hidden="true" />
                </div>
                <h3 className="booking-success__title">{t.booking.successTitle}</h3>
                <p className="booking-success__body">
                  {t.booking.successBody.replace('+91 9997544294', whatsappNumber)}
                </p>
                {submittedResult.popupBlocked && (
                  <p className="booking-success__body" style={{ fontWeight: 600 }}>
                    {lang === 'hi'
                      ? 'यदि व्हाट्सऐप स्वतः नहीं खुला, तो कृपया नीचे दिए गए बटन पर टैप करें।'
                      : 'If WhatsApp did not open automatically, please tap Open WhatsApp Message below.'}
                  </p>
                )}
                <div className="booking-success__actions">
                  <a
                    href={submittedResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--primary"
                  >
                    <MessageCircle size={18} aria-hidden="true" />
                    <span>{t.booking.openWhatsappBtn}</span>
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    className="btn btn--outline-dark"
                    onClick={() => {
                      setSubmittedResult(null);
                      setSubmitError(null);
                      setGuestProofs(
                        Array.from(
                          { length: Math.min(100, Math.max(1, Number(form.numGuests) || 1)) },
                          createEmptyGuestProof
                        )
                      );
                      setGuestProofErrors({});
                      setIdProofConsent(false);
                      setIdProofConsentError(false);
                    }}
                  >
                    {t.booking.newEnquiryBtn}
                  </button>
                </div>
              </div>
            ) : (
              <form className="booking-form" onSubmit={handleSubmit} noValidate aria-busy={submitting}>
                {submitError && (
                  <div className="booking-alert" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                )}

                <fieldset className="booking-form__fields" disabled={submitting}>
                <div className="booking-form__row">
                  <div className="form-field">
                    <label htmlFor="bk-fullName">{t.booking.fields.fullName} *</label>
                    <input
                      id="bk-fullName"
                      type="text"
                      autoComplete="name"
                      value={form.fullName}
                      placeholder={t.booking.fields.fullNamePlaceholder}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      aria-invalid={Boolean(errors.fullName)}
                    />
                    {errors.fullName && <span className="field-error">{errors.fullName}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="bk-mobile">{t.booking.fields.mobile} *</label>
                    <input
                      id="bk-mobile"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      value={form.mobile}
                      placeholder={t.booking.fields.mobilePlaceholder}
                      onChange={(e) => updateField('mobile', e.target.value)}
                      aria-invalid={Boolean(errors.mobile)}
                    />
                    {errors.mobile && <span className="field-error">{errors.mobile}</span>}
                  </div>
                </div>

                <div className="booking-form__row">
                  <div className="form-field">
                    <label htmlFor="bk-checkIn">{t.booking.fields.checkIn} *</label>
                    <input
                      id="bk-checkIn"
                      type="date"
                      min={today}
                      value={form.checkIn}
                      onChange={(e) => updateField('checkIn', e.target.value)}
                      aria-invalid={Boolean(errors.checkIn)}
                    />
                    {errors.checkIn && <span className="field-error">{errors.checkIn}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="bk-checkOut">{t.booking.fields.checkOut} *</label>
                    <input
                      id="bk-checkOut"
                      type="date"
                      min={form.checkIn || today}
                      value={form.checkOut}
                      onChange={(e) => updateField('checkOut', e.target.value)}
                      aria-invalid={Boolean(errors.checkOut)}
                    />
                    {errors.checkOut && <span className="field-error">{errors.checkOut}</span>}
                  </div>
                </div>

                <div className="booking-form__row booking-form__row--3">
                  <div className="form-field">
                    <label htmlFor="bk-roomType">{t.booking.fields.roomType} *</label>
                    <select
                      id="bk-roomType"
                      value={form.roomType}
                      onChange={(e) => {
                        const val = e.target.value as 'ac' | 'non-ac';
                        updateField('roomType', val);
                        onChangeRoomType(val);
                      }}
                      aria-invalid={Boolean(errors.roomType)}
                    >
                      <option value="ac">{lang === 'hi' ? 'AC कक्ष' : 'AC Room'}</option>
                      <option value="non-ac">{lang === 'hi' ? 'Non-AC कक्ष' : 'Non-AC Room'}</option>
                    </select>
                    {errors.roomType && <span className="field-error">{errors.roomType}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="bk-numRooms">{t.booking.fields.numRooms} *</label>
                    <input
                      id="bk-numRooms"
                      type="number"
                      min={1}
                      max={100}
                      value={form.numRooms}
                      onChange={(e) => updateField('numRooms', e.target.value)}
                      aria-invalid={Boolean(errors.numRooms)}
                    />
                    {errors.numRooms && <span className="field-error">{errors.numRooms}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="bk-numGuests">{t.booking.fields.numGuests} *</label>
                    <input
                      id="bk-numGuests"
                      type="number"
                      min={1}
                      max={100}
                      value={form.numGuests}
                      onChange={(e) => updateField('numGuests', e.target.value)}
                      aria-invalid={Boolean(errors.numGuests)}
                    />
                    {errors.numGuests && <span className="field-error">{errors.numGuests}</span>}
                  </div>
                </div>

                <fieldset className="id-proof-section">
                  <legend>{t.booking.fields.idProofHeading}</legend>
                  <p className="id-proof-section__help">{t.booking.fields.idProofHelp}</p>
                  <div className="id-proof-section__guests">
                    {guestProofs.map((proof, index) => (
                      <div className="id-proof-card" key={index}>
                        <h3 className="id-proof-card__heading">
                          {lang === 'hi' ? 'अतिथि' : 'Guest'} {index + 1}
                        </h3>
                        <div className="form-field">
                          <label htmlFor={`bk-id-type-${index}`}>
                            {t.booking.fields.idTypeLabel} *
                          </label>
                          <select
                            id={`bk-id-type-${index}`}
                            value={proof.idType}
                            onChange={(event) => {
                              const idType = event.target.value as IdentityDocumentType;
                              setGuestProofs((prev) =>
                                prev.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, idType } : item
                                )
                              );
                            }}
                          >
                            <option value="masked_aadhaar">
                              {t.booking.fields.idTypeMaskedAadhaar}
                            </option>
                            <option value="passport">{t.booking.fields.idTypePassport}</option>
                            <option value="national_id">
                              {t.booking.fields.idTypeNationalId}
                            </option>
                            <option value="other">{t.booking.fields.idTypeOther}</option>
                          </select>
                        </div>
                        <div className="form-field">
                          <label htmlFor={`bk-id-image-${index}`}>
                            {t.booking.fields.idImageLabel} *
                          </label>
                          <input
                            id={`bk-id-image-${index}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            aria-invalid={Boolean(guestProofErrors[index])}
                            onChange={(event) => {
                              const input = event.currentTarget;
                              const file = input.files?.[0];
                              if (!file) return;
                              const v = t.booking.validation;
                              const error = !ACCEPTED_ID_PROOF_TYPES.has(file.type)
                                ? v.idProofFileType
                                : file.size > ID_PROOF_MAX_BYTES
                                ? v.idProofFileSize
                                : null;
                              if (error) {
                                input.value = '';
                                setGuestProofs((prev) =>
                                  prev.map((item, itemIndex) =>
                                    itemIndex === index ? { ...item, file: null } : item
                                  )
                                );
                                setGuestProofErrors((prev) => ({ ...prev, [index]: error }));
                                return;
                              }
                              setGuestProofs((prev) =>
                                prev.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, file } : item
                                )
                              );
                              setGuestProofErrors((prev) => ({ ...prev, [index]: '' }));
                            }}
                          />
                          <span className="id-proof-card__hint">
                            {proof.file?.name || t.booking.fields.idImageHint}
                          </span>
                          {guestProofErrors[index] && (
                            <span className="field-error" role="alert">
                              {guestProofErrors[index]}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <label className="id-proof-consent">
                    <input
                      type="checkbox"
                      checked={idProofConsent}
                      onChange={(event) => {
                        setIdProofConsent(event.target.checked);
                        setIdProofConsentError(false);
                      }}
                    />
                    <span>{t.booking.fields.idProofConsent}</span>
                  </label>
                  {idProofConsentError && (
                    <span className="field-error" role="alert">
                      {t.booking.validation.idProofConsentRequired}
                    </span>
                  )}
                </fieldset>

                <div className="form-field">
                  <label htmlFor="bk-requests">{t.booking.fields.specialRequests}</label>
                  <textarea
                    id="bk-requests"
                    rows={3}
                    maxLength={500}
                    value={form.specialRequests}
                    placeholder={t.booking.fields.specialRequestsPlaceholder}
                    onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
                  />
                </div>
                </fieldset>

                <button
                  type="submit"
                  className="btn btn--primary booking-submit"
                  disabled={submitting}
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>
                    {uploadProgress
                      ? t.booking.uploadingProof
                          .replace('{current}', String(uploadProgress.current))
                          .replace('{total}', String(uploadProgress.total))
                      : submitting
                      ? t.booking.submitting
                      : t.booking.submit}
                  </span>
                </button>

                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', textAlign: 'center' }}>
                  {t.privacy.consentNote}{' '}
                  <Link
                    to="/privacy-policy"
                    style={{ color: 'var(--color-yamuna)', fontWeight: 600, textDecoration: 'underline' }}
                  >
                    {t.privacy.linkLabel}
                  </Link>
                  .
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
