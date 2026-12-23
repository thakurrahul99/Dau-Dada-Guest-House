import React from 'react';
import { Camera, CheckCircle2, Trash2, Upload } from 'lucide-react';
import type { Language } from '../../i18n/translations';
import type { IdentityDocumentType } from '../../types/site';

export interface UploadedFileSlot {
  file: File | null;
  previewUrl: string;
  fileToken: string;
  uploading: boolean;
  progress: number;
  error: string;
}

export interface GuestFormEntry {
  guestNumber: number;
  guestName: string;
  idType: IdentityDocumentType;
  front: UploadedFileSlot;
  back: UploadedFileSlot;
}

interface GuestIdCardProps {
  guest: GuestFormEntry;
  index: number;
  lang: Language;
  onUpdateGuest: (idx: number, patch: Partial<GuestFormEntry>) => void;
  onSelectFile: (idx: number, side: 'front' | 'back', file: File | undefined) => void;
  onClearSlot: (idx: number, side: 'front' | 'back') => void;
  onRemoveGuest: (idx: number) => void;
}

export const GuestIdCard: React.FC<GuestIdCardProps> = ({
  guest,
  index,
  lang,
  onUpdateGuest,
  onSelectFile,
  onClearSlot,
  onRemoveGuest,
}) => {
  return (
    <section className="upload-id-card">
      <div className="upload-id-guest-head">
        <h2>
          {guest.guestNumber === 1
            ? lang === 'hi'
              ? 'मुख्य अतिथि (Guest 1)'
              : 'Primary Guest (Guest 1)'
            : lang === 'hi'
            ? `अतिरिक्त वयस्क अतिथि ${guest.guestNumber}`
            : `Additional Adult Guest ${guest.guestNumber}`}
        </h2>
        {index > 0 && (
          <button
            type="button"
            className="upload-id-remove-btn"
            onClick={() => onRemoveGuest(index)}
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>{lang === 'hi' ? 'हटाएँ' : 'Remove'}</span>
          </button>
        )}
      </div>

      <div className="upload-id-grid">
        <div className="form-field">
          <label htmlFor={`guest-name-${index}`}>
            {lang === 'hi' ? 'पूरा नाम (ID के अनुसार)' : 'Full Name (as on ID)'} *
          </label>
          <input
            id={`guest-name-${index}`}
            type="text"
            required
            maxLength={120}
            value={guest.guestName}
            onChange={(e) => onUpdateGuest(index, { guestName: e.target.value })}
            placeholder={lang === 'hi' ? 'अतिथि का पूरा नाम' : 'Guest full name'}
          />
        </div>

        <div className="form-field">
          <label htmlFor={`guest-idtype-${index}`}>
            {lang === 'hi' ? 'दस्तावेज़ प्रकार' : 'Document Type'} *
          </label>
          <select
            id={`guest-idtype-${index}`}
            value={guest.idType}
            onChange={(e) => {
              const nextType = e.target.value as IdentityDocumentType;
              onUpdateGuest(index, { idType: nextType });
            }}
          >
            <option value="voter_id">
              {lang === 'hi' ? 'मतदाता पहचान पत्र (Voter ID)' : 'Voter ID'}
            </option>
            <option value="driving_licence">
              {lang === 'hi' ? 'ड्राइविंग लाइसेंस (Driving Licence)' : 'Driving Licence'}
            </option>
            <option value="passport">
              {lang === 'hi' ? 'पासपोर्ट (Passport)' : 'Passport'}
            </option>
          </select>
        </div>
      </div>

      <div className="upload-id-slots">
        {(['front', 'back'] as const).map((side) => {
          const slot = guest[side];
          const isRequired = side === 'front';
          const sideLabel =
            side === 'front'
              ? lang === 'hi'
                ? 'आगे का भाग (Front) *'
                : 'Front Image *'
              : lang === 'hi'
              ? 'पीछे का भाग (वैकल्पिक)'
              : 'Back Image (Optional)';

          return (
            <div key={side} className="upload-slot">
              <span className="upload-slot__label">{sideLabel}</span>

              {slot.previewUrl ? (
                <div className="upload-slot__preview-wrap">
                  <img
                    src={slot.previewUrl}
                    alt={`${guest.guestName || `Guest ${guest.guestNumber}`} ${side}`}
                    className="upload-slot__preview"
                  />
                  {slot.uploading && (
                    <div className="upload-slot__progress">
                      <div
                        className="upload-slot__progress-bar"
                        style={{ width: `${slot.progress}%` }}
                      />
                    </div>
                  )}
                  <div className="upload-slot__actions">
                    <label className="upload-slot__action-btn">
                      <Upload size={13} aria-hidden="true" />
                      <span>{lang === 'hi' ? 'बदलें' : 'Replace'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={(e) => {
                          onSelectFile(index, side, e.currentTarget.files?.[0]);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="upload-slot__action-btn upload-slot__action-btn--del"
                      onClick={() => onClearSlot(index, side)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>{lang === 'hi' ? 'हटाएँ' : 'Remove'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <label className="upload-slot__drop">
                  <Camera size={22} aria-hidden="true" />
                  <span>
                    {lang === 'hi'
                      ? 'कैमरा या गैलरी से चुनें'
                      : 'Choose from camera or gallery'}
                  </span>
                  <small>
                    {isRequired
                      ? lang === 'hi'
                        ? 'JPEG, PNG या WebP • अधिकतम 5 MB'
                        : 'JPEG, PNG, WebP • max 5 MB'
                      : lang === 'hi'
                      ? 'वैकल्पिक • अधिकतम 5 MB'
                      : 'Optional • max 5 MB'}
                  </small>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(e) => {
                      onSelectFile(index, side, e.currentTarget.files?.[0]);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
              )}

              {slot.fileToken && !slot.uploading && (
                <span className="upload-slot__ok">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>{lang === 'hi' ? 'सुरक्षित अपलोड तैयार' : 'Uploaded securely'}</span>
                </span>
              )}

              {slot.error && (
                <span className="field-error" role="alert">
                  {slot.error}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
