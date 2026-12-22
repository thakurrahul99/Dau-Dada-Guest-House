import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import type { Facility } from '../../types/site';
import { FacilityIcon } from './FacilityIcon';
import './FacilitiesSection.css';

interface FacilitiesSectionProps {
  facilities: Facility[];
}

export const FacilitiesSection: React.FC<FacilitiesSectionProps> = ({ facilities }) => {
  const { lang, t } = useLanguage();
  const { ref, visible } = useReveal<HTMLElement>();

  if (facilities.length === 0) return null;

  return (
    <section
      id="facilities"
      ref={ref}
      className={`section section--cream facilities-section reveal ${visible ? 'is-visible' : ''}`}
    >
      <div className="container">
        <div className="section-header section-header--center">
          <span className="section-eyebrow">{t.facilities.eyebrow}</span>
          <h2 className="section-title">{t.facilities.title}</h2>
          <p className="section-subtitle">{t.facilities.subtitle}</p>
        </div>

        <div className="facilities-grid">
          {facilities.map((fac) => (
            <article key={fac._id} className="facility-card">
              <div className="facility-card__icon">
                <FacilityIcon icon={fac.icon} size={22} />
              </div>
              <div className="facility-card__content">
                <h3 className="facility-card__title">{pickLang(fac.title, lang)}</h3>
                {pickLang(fac.description, lang) && (
                  <p className="facility-card__desc">{pickLang(fac.description, lang)}</p>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
