import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import { defaultBrandAssets } from '../../config/brandAssets';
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
      <div className="container facilities-layout">
        <div className="facilities-intro">
          <span className="section-eyebrow">{t.facilities.eyebrow}</span>
          <h2 className="section-title">{t.facilities.title}</h2>
          <p className="section-subtitle">{t.facilities.subtitle}</p>
          <img
            src={defaultBrandAssets.emblemSvg}
            alt=""
            aria-hidden="true"
            className="facilities-intro__seal"
          />
        </div>

        <ul className="facilities-compendium" aria-label={t.facilities.title}>
          {facilities.map((fac) => (
            <li key={fac._id} className="facility-row">
              <div className="facility-row__icon">
                <FacilityIcon icon={fac.icon} size={19} />
              </div>
              <div className="facility-row__content">
                <h3 className="facility-row__title">{pickLang(fac.title, lang)}</h3>
                {pickLang(fac.description, lang) && (
                  <p className="facility-row__desc">{pickLang(fac.description, lang)}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
