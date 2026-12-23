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

function extractBrandTitle(raw: string, lang: 'en' | 'hi'): string {
  const trimmed = raw.trim();
  if (lang === 'hi') {
    return trimmed.replace(/\s*गेस्ट\s*हाउस\s*$/i, '').trim() || 'श्री दाऊ दादा';
  }
  return trimmed.replace(/\s*Guest\s*House\s*$/i, '').trim() || 'Shri Dau Dada';
}

export const Hero: React.FC<HeroProps> = ({
  content,
  heroImageUrl,
  heroImageIsPlaceholder = true,
}) => {
  const { lang, t } = useLanguage();
  const [uploadedFailed, setUploadedFailed] = useState(false);

  const rawHeading = pickLang(
    content?.heroHeading,
    lang,
    lang === 'hi' ? 'श्री दाऊ दादा गेस्ट हाउस' : 'Shri Dau Dada Guest House'
  );
  const title = extractBrandTitle(rawHeading, lang);

  const hiTagline = content?.tagline?.hi?.trim() || 'भक्ति की भूमि, सुकून का ठिकाना।';
  const enSupportLine =
    content?.tagline?.en?.trim() || 'A peaceful stay in the sacred land of Govardhan.';

  const highlights = [
    { icon: <Snowflake size={14} aria-hidden="true" />, label: t.hero.highlights.acRooms },
    { icon: <Sun size={14} aria-hidden="true" />, label: t.hero.highlights.nonAcRooms },
    { icon: <MapPin size={14} aria-hidden="true" />, label: t.hero.highlights.location },
    { icon: <ShieldCheck size={14} aria-hidden="true" />, label: t.hero.highlights.hospitality },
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
            width={1600}
            height={900}
            className="hero__img"
            fetchPriority="high"
            loading="eager"
            decoding="sync"
            onError={() => setUploadedFailed(true)}
          />
        ) : (
          <picture className="hero__picture">
            <source
              media="(max-width: 767px)"
              srcSet={temporaryHospitalityVisuals.heroMobile.avif}
              type="image/avif"
            />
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
              srcSet={temporaryHospitalityVisuals.heroDesktop.avif}
              type="image/avif"
            />
            <source
              media="(min-width: 768px)"
              srcSet={temporaryHospitalityVisuals.heroDesktop.webp}
              type="image/webp"
            />
            <img
              src={temporaryHospitalityVisuals.heroDesktop.fallback}
              alt=""
              width={1600}
              height={900}
              className="hero__img"
              fetchPriority="high"
              loading="eager"
              decoding="sync"
            />
          </picture>
        )}
        <div className="hero__scrim" />
        {!hasUploadedPhoto && (
          <span className="illustrative-badge illustrative-badge--hero">
            {t.gallery.illustrativeLabel}
          </span>
        )}
      </div>

      <div className="container hero__layout">
        <div className="hero__editorial">
          <div className="hero__arch-frame">
            <svg
              className="hero__arch-svg"
              viewBox="0 0 420 150"
              fill="none"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              <path
                d="M12 146 V56 C12 24 126 10 210 4 C294 10 408 24 408 56 V146"
                className="hero__arch-path"
                pathLength={1}
              />
            </svg>
            <p className="hero__greeting" lang="hi">
              {t.hero.greeting}
            </p>

            <h1 className="hero__title">{title}</h1>
          </div>

          <p className="hero__descriptor">{t.hero.subBrand}</p>

          <p className="hero__tagline" lang="hi">
            {hiTagline}
          </p>

          {lang === 'en' && <p className="hero__support">{enSupportLine}</p>}

          <div className="hero__actions">
            <a href="#book" className="hero-cta hero-cta--primary">
              <span>{t.hero.bookStay}</span>
              <ArrowRight size={14} className="hero-cta__arrow" aria-hidden="true" />
            </a>
            <a href="#rooms" className="hero-cta hero-cta--secondary">
              <span>{t.hero.exploreRooms}</span>
            </a>
          </div>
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