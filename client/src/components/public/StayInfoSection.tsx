import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import type { StayInfo } from '../../types/site';
import './StayInfoSection.css';

interface StayInfoSectionProps {
  stayInfo?: StayInfo | null;
}

const STAY_KEYS: Array<keyof StayInfo> = [
  'checkInTime',
  'checkOutTime',
  'idProof',
  'cancellationPolicy',
  'advancePayment',
  'parkingInfo',
  'foodNearby',
];

export const StayInfoSection: React.FC<StayInfoSectionProps> = ({ stayInfo }) => {
  const { lang, t } = useLanguage();

  if (!stayInfo) return null;

  const populated = STAY_KEYS.map((key) => ({
    key,
    label: t.stayInfo.labels[key],
    value: pickLang(stayInfo[key], lang).trim(),
  })).filter((entry) => Boolean(entry.value));

  if (populated.length === 0) return null;

  return (
    <section id="stay-info" className="section section--cream stay-info-section">
      <div className="container">
        <div className="section-header section-header--split">
          <div>
            <span className="section-eyebrow">{t.stayInfo.eyebrow}</span>
            <h2 className="section-title">{t.stayInfo.title}</h2>
          </div>
          <p className="section-subtitle">{t.stayInfo.subtitle}</p>
        </div>

        <dl className="stay-info-grid">
          {populated.map((item) => (
            <div key={item.key} className="stay-info-item">
              <dt className="stay-info-item__label">{item.label}</dt>
              <dd className="stay-info-item__value">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};