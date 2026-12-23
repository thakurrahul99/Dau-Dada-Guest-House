import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import { LotusBloomSuccess } from '../common/SacredMotifs';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang, type BilingualText } from '../../i18n/translations';
import { publicApi } from '../../api/client';
import type { PropertySettings } from '../../types/site';
import './BookingSection.css';

interface BookingSectionProps {
  selectedRoomType: 'ac' | 'non-ac';
  onChangeRoomType: (roomType: 'ac' | 'non-ac') => void;
  whatsappNumber?: string;
  settings?: PropertySettings | null;
  cancellationPolicy?: BilingualText | null;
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

function getTodayYmd(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  selectedRoomType,
  onChangeRoomType,
  whatsappNumber = '+91 9997544294',
  settings,
  cancellationPolicy,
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

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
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
      });

      // Open WhatsApp safely in a new tab; user sends the message manually
      const opened = window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');

      setSubmittedResult({
        whatsappUrl: res.whatsappUrl,
        duplicatePrevented: res.duplicatePrevented,
        popupBlocked: !opened,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.booking.errorRetry);
    } finally {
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

            {settings?.noAdvancePaymentOnSite && (
              <p
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 700,
                  color: 'var(--color-genda-bright)',
                  margin: 0,
                }}
              >
                {lang === 'hi'
                  ? 'इस वेबसाइट पर कोई अग्रिम भुगतान नहीं लिया जाता।'
                  : 'No advance payment on this website.'}
              </p>
            )}

            <div
              style={{
                display: 'grid',
                gap: '0.55rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--color-on-dark-rule)',
                fontSize: 'var(--text-xs)',
                color: 'var(--color-on-dark)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Phone size={14} aria-hidden="true" style={{ color: 'var(--color-genda-bright)', flexShrink: 0 }} />
                <span>
                  {lang === 'hi' ? 'फ़ोन:' : 'Phone:'}{' '}
                  <a
                    href={`tel:${(settings?.contactNumber || whatsappNumber).replace(/[^\d+]/g, '')}`}
                    style={{ fontWeight: 600, color: 'var(--color-genda-bright)' }}
                  >
                    {settings?.contactNumber || whatsappNumber}
                  </a>
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MessageCircle size={14} aria-hidden="true" style={{ color: 'var(--color-genda-bright)', flexShrink: 0 }} />
                <span>
                  WhatsApp: <strong>{whatsappNumber}</strong>
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem' }}>
                <MapPin size={14} aria-hidden="true" style={{ color: 'var(--color-genda-bright)', flexShrink: 0, marginTop: '2px' }} />
                <span>
                  {pickLang(
                    settings?.address,
                    lang,
                    'Dau Dada Guest House, Anyor (Govardhan), Mathura'
                  )}
                </span>
              </div>
              {pickLang(cancellationPolicy, lang) && (
                <p style={{ margin: '0.2rem 0 0', color: 'var(--color-on-dark-muted)' }}>
                  <strong>{lang === 'hi' ? 'रद्दीकरण नियम:' : 'Cancellation:'}</strong>{' '}
                  {pickLang(cancellationPolicy, lang)}
                </p>
              )}
            </div>
          </div>

          <div className="booking-card">
            {submittedResult ? (
              <div className="booking-success" role="status">
                <div className="booking-success__icon" style={{ color: 'var(--color-tulsi)' }}>
                  <LotusBloomSuccess />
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
                    {submitting ? t.booking.submitting : t.booking.submit}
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
