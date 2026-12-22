import React, { useState } from 'react';
import { MapPin, ShieldCheck, Snowflake, Sun } from 'lucide-react';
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

function splitGuestHouseTitle(raw: string, lang: 'en' | 'hi'): { primary: string; subBrand: string } {
  const trimmed = raw.trim();
  if (lang === 'hi') {
    const cleaned = trimmed.replace(/\s*गेस्ट\s*हाउस\s*$/i, '').trim();
    return {
      primary: cleaned || 'श्री दाऊ दादा',
      subBrand: 'गेस्ट हाउस, गोवर्धन',
    };
  }
  const cleaned = trimmed.replace(/\s*Guest\s*House\s*$/i, '').trim();
  return {
    primary: cleaned || 'Shri Dau Dada',
    subBrand: 'Guest House, Govardhan',
  };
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
  const { primary, subBrand } = splitGuestHouseTitle(rawHeading, lang);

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
          <div className="hero__arch-frame">
            <svg
              className="hero__arch-outline"
              viewBox="0 0 640 240"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M14 238V118C14 66 138 28 320 6C502 28 626 66 626 118V238"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </svg>

            <p className="hero__greeting" lang="hi">
              <span>{t.hero.greeting}</span>
            </p>
            <h1 className="hero__title">{primary}</h1>
            <p className="hero__subbrand">{subBrand}</p>
          </div>

          <div className="hero__actions">
            <a href="#book" className="btn btn--gold">
              {t.hero.bookStay}
            </a>
            <a href="#rooms" className="hero__explore-link">
              {t.hero.exploreRooms}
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