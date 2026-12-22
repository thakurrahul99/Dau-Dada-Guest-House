import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import type { PropertySettings, SiteContent } from '../../types/site';
import { OrnamentDivider } from './OrnamentDivider';
import './AboutSection.css';

interface AboutSectionProps {
  content: SiteContent | null;
  settings: PropertySettings | null;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ content, settings }) => {
  const { lang, t } = useLanguage();
  const { ref, visible } = useReveal<HTMLElement>();

  const heading = pickLang(
    content?.aboutHeading,
    lang,
    lang === 'hi'
      ? 'ब्रज की पावन भूमि में शांतिपूर्ण आतिथ्य'
      : 'Peaceful Hospitality in the Sacred Land of Braj'
  );
  const body = pickLang(content?.aboutBody, lang);
  const secondary = pickLang(content?.aboutSecondaryBody, lang);

  const stats = [
    {
      value: String(settings?.totalRooms ?? 27),
      label: t.about.roomsStatLabel,
    },
    {
      value: t.about.categoriesStatValue,
      label: t.about.categoriesStatLabel,
    },
    {
      value: settings?.indicativePriceRange ? `${settings.indicativePriceRange}` : t.about.tariffStatValue,
      label: t.about.tariffStatLabel,
    },
    {
      value: t.about.locationStatValue,
      label: t.about.locationStatLabel,
    },
  ];

  return (
    <section
      id="about"
      ref={ref}
      className={`section section--cream about-section reveal ${visible ? 'is-visible' : ''}`}
    >
      <div className="container about-grid">
        <div className="about-story">
          <span className="section-eyebrow">{t.about.eyebrow}</span>
          <h2 className="section-title">{heading}</h2>
          <OrnamentDivider />
          <p className="about-story__p">{body}</p>
          {secondary && <p className="about-story__p">{secondary}</p>}
        </div>

        <div className="about-stats" aria-label="Guest House Facts">
          {stats.map((stat) => (
            <div key={stat.label} className="about-stat-card">
              <div className="about-stat-card__value font-display">{stat.value}</div>
              <div className="about-stat-card__label">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
