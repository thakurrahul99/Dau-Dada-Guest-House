import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
import type { PropertySettings, SiteContent } from '../../types/site';
import { EditorialMedia } from './EditorialMedia';
import './AboutSection.css';

interface AboutSectionProps {
  content: SiteContent | null;
  settings: PropertySettings | null;
  featureImageUrl?: string;
  featureImageIsPlaceholder?: boolean;
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  content,
  settings,
  featureImageUrl,
  featureImageIsPlaceholder = true,
}) => {
  const { lang, t } = useLanguage();

  const heading = pickLang(
    content?.aboutHeading,
    lang,
    lang === 'hi'
      ? 'ब्रज की पावन भूमि में शांतिपूर्ण आतिथ्य'
      : 'Peaceful Hospitality in the Sacred Land of Braj'
  );
  const tagline = pickLang(
    content?.tagline,
    lang,
    lang === 'hi' ? 'भक्ति की भूमि, सुकून का ठिकाना।' : 'Stay in the Divine Land of Govardhan.'
  );
  const introSubtitle = pickLang(content?.heroSubtitle, lang);
  const body = pickLang(content?.aboutBody, lang);
  const secondary = pickLang(content?.aboutSecondaryBody, lang);

  const ledgerRows = [
    {
      label: t.about.categoriesStatLabel,
      value: t.about.categoriesStatValue,
    },
    {
      label: t.about.tariffStatLabel,
      value: settings?.indicativePriceRange
        ? `${settings.indicativePriceRange} / ${t.rooms.perNight}`
        : t.about.tariffStatValue,
    },
    {
      label: t.about.locationStatLabel,
      value: t.about.locationStatValue,
    },
  ];

  return (
    <section id="about" className="section section--cream about-section">
      <div className="container about-folio">
        <div className="about-folio__media-col">
          <div className="about-folio__frame editorial-media--arch">
            <EditorialMedia
              src={featureImageUrl}
              alt={heading}
              isPlaceholder={!featureImageUrl || featureImageIsPlaceholder}
              fallbackVisualSrc={temporaryHospitalityVisuals.courtyardDawn.fallback}
              fallbackWebpSrc={temporaryHospitalityVisuals.courtyardDawn.webp}
              className="about-folio__img"
            />
          </div>
          <p className="about-folio__caption">
            {t.about.locationStatValue} • Braj Bhoomi
          </p>
        </div>

        <div className="about-folio__story">
          <span className="section-eyebrow">{t.hero.eyebrow}</span>
          <h2 className="section-title">{heading}</h2>
          {tagline && <p className="about-folio__tagline">{tagline}</p>}

          <div className="about-folio__copy">
            {introSubtitle && <p className="about-folio__intro-subtitle">{introSubtitle}</p>}
            <p className="about-folio__lead">{body}</p>
            {secondary && <p className="about-folio__secondary">{secondary}</p>}
          </div>

          <dl className="about-ledger" aria-label="Guest House Facts">
            {ledgerRows.map((row) => (
              <div key={row.label} className="about-ledger__row">
                <dt className="about-ledger__label">{row.label}</dt>
                <dd className="about-ledger__value font-display">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
};
