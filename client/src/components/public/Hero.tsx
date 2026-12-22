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
  const subtitle = pickLang(
    content?.heroSubtitle,
    lang,
    lang === 'hi'
      ? 'गोवर्धन परिक्रमा मार्ग, आन्यौर में श्रद्धालुओं और परिवारों के लिए शांत एवं आत्मीय विश्राम स्थल।'
      : 'Quiet, family-friendly hospitality along Govardhan Parikrama Marg in Anyor.'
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
      </div>

      <div className="container hero__layout">
        <div className="hero__editorial">
          <p className="hero__greeting" lang="hi">
            {t.hero.greeting}
          </p>

          <h1 className="hero__title">{title}</h1>

          <p className="hero__subbrand">{t.hero.subBrand}</p>

          <p className="hero__subtitle">{subtitle}</p>

          <div className="hero__actions">
            <a href="#book" className="btn btn--gold">
              <span>{t.hero.bookStay}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a href="#rooms" className="hero__secondary-cta">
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