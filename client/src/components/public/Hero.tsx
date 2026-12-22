import React, { useState } from 'react';
import { ArrowRight, MapPin, ShieldCheck, Snowflake, Sun } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
import { getResponsiveImageProps } from '../../utils/imageUrl';
import type { SiteContent } from '../../types/site';
import './Hero.css';

interface HeroProps {
  content: SiteContent | null;
  heroImageUrl?: string;
  heroImageIsPlaceholder?: boolean;
}

export const Hero: React.FC<HeroProps> = ({
  content,
  heroImageUrl,
  heroImageIsPlaceholder = true,
}) => {
  const { lang, t } = useLanguage();
  const [uploadedFailed, setUploadedFailed] = useState(false);

  const heading = pickLang(
    content?.heroHeading,
    lang,
    lang === 'hi' ? 'श्री दाऊ दादा गेस्ट हाउस' : 'Shri Dau Dada Guest House'
  );
  const tagline = pickLang(
    content?.tagline,
    lang,
    lang === 'hi' ? 'भक्ति की भूमि, सुकून का ठिकाना।' : 'Stay in the Divine Land of Govardhan.'
  );
  const subtitle = pickLang(
    content?.heroSubtitle,
    lang,
    lang === 'hi'
      ? 'गोवर्धन परिक्रमा मार्ग, आन्यौर में शांत, स्वच्छ और परिवार-अनुकूल आतिथ्य।'
      : 'Peaceful hospitality on Govardhan Parikrama Marg, Anyor, Braj Bhoomi.'
  );

  const highlights = [
    { icon: <Snowflake size={15} aria-hidden="true" />, label: t.hero.highlights.acRooms },
    { icon: <Sun size={15} aria-hidden="true" />, label: t.hero.highlights.nonAcRooms },
    { icon: <MapPin size={15} aria-hidden="true" />, label: t.hero.highlights.location },
    { icon: <ShieldCheck size={15} aria-hidden="true" />, label: t.hero.highlights.hospitality },
  ];

  const hasUploadedPhoto = Boolean(heroImageUrl && !heroImageIsPlaceholder && !uploadedFailed);
  const heroResp = hasUploadedPhoto ? getResponsiveImageProps(heroImageUrl, '100vw') : null;

  return (
    <section id="home" className="hero">
      <div className="hero__backdrop" aria-hidden="true">
        {hasUploadedPhoto && heroResp ? (
          <img
            src={heroResp.src}
            srcSet={heroResp.srcSet}
            sizes={heroResp.sizes}
            alt=""
            className="hero__img"
            fetchPriority="high"
            onError={() => setUploadedFailed(true)}
          />
        ) : (
          <picture className="hero__picture">
            <source
              media="(max-width: 767px)"
              srcSet={temporaryHospitalityVisuals.heroMobile.webp}
              type="image/webp"
            />
            <source
              media="(max-width: 767px)"
              srcSet={temporaryHospitalityVisuals.heroMobile.fallback}
              type="image/jpeg"
            />
            <source
              media="(min-width: 768px)"
              srcSet={temporaryHospitalityVisuals.heroDesktop.webp}
              type="image/webp"
            />
            <img
              src={temporaryHospitalityVisuals.heroDesktop.fallback}
              alt=""
              className="hero__img"
              fetchPriority="high"
            />
          </picture>
        )}
        <div className="hero__scrim" />
      </div>

      <div className="container hero__layout">
        <div className="hero__editorial">
          <p className="hero__devotional" lang="hi">
            जय दाऊ दादा की • राधे राधे
          </p>
          <p className="hero__eyebrow">{t.hero.eyebrow}</p>
          <h1 className="hero__title">{heading}</h1>
          <p className="hero__tagline">{tagline}</p>
          <p className="hero__subtitle">{subtitle}</p>

          <div className="hero__actions">
            <a href="#rooms" className="btn btn--gold">
              <span>{t.hero.exploreRooms}</span>
              <ArrowRight size={17} aria-hidden="true" />
            </a>
            <a href="#book" className="btn btn--outline-light">
              {t.hero.bookStay}
            </a>
          </div>
          {!hasUploadedPhoto && (
            <p className="hero__illustrative-note">{t.gallery.illustrativeLabel}</p>
          )}
        </div>
      </div>

      <div className="hero__ledger">
        <div className="container">
          <ul className="hero__ledger-list" aria-label="Key property highlights">
            {highlights.map((item) => (
              <li key={item.label} className="hero__ledger-item">
                {item.icon}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
