import React, { useEffect, useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import type { NearbyPlace } from '../../types/site';
import { EditorialMedia } from './EditorialMedia';
import './NearbySection.css';

interface NearbySectionProps {
  places: NearbyPlace[];
}

export const NearbySection: React.FC<NearbySectionProps> = ({ places }) => {
  const { lang, t } = useLanguage();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(min-width: 900px)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 900px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (places.length === 0) return null;

  return (
    <section id="nearby" className="section section--ivory nearby-section">
      <div className="container">
        <div className={`section-header ${t.nearby.subtitle ? 'section-header--split' : ''}`}>
          <div>
            <span className="section-eyebrow">{t.nearby.eyebrow}</span>
            <h2 className="section-title">{t.nearby.title}</h2>
          </div>
          {t.nearby.subtitle && <p className="section-subtitle">{t.nearby.subtitle}</p>}
        </div>

        <div
          className="nearby-collection"
          role="region"
          aria-label={t.nearby.title}
        >
          {places.map((place, idx) => {
            const name = pickLang(place.name, lang);
            const desc = pickLang(place.description, lang);
            const hasVerifiedDistance =
              place.isDistanceVerified && Boolean(place.distanceText?.trim());
            const isLead = idx === 0;

            const hasPhoto = isDesktop && Boolean(place.imageUrl && !place.isPlaceholder);

            return (
              <article
                key={place._id}
                className={`nearby-card ${isLead && hasPhoto ? 'nearby-card--lead' : ''} ${!hasPhoto ? 'nearby-card--compact' : ''}`}
              >
                {hasPhoto && (
                  <div className="nearby-card__media">
                    <EditorialMedia
                      src={place.imageUrl}
                      alt={name}
                      isPlaceholder={place.isPlaceholder}
                      className="nearby-media-img"
                    />
                  </div>
                )}

                <div className="nearby-card__content">
                  <div className="nearby-meta">
                    <MapPin size={13} aria-hidden="true" />
                    {hasVerifiedDistance ? (
                      <span>
                        {t.nearby.verifiedDistanceLabel} {place.distanceText}
                      </span>
                    ) : (
                      <span>{t.nearby.regionFallback}</span>
                    )}
                  </div>

                  <h3 className="nearby-card__title">{name}</h3>
                  {desc && <p className="nearby-desc">{desc}</p>}

                  {place.mapsUrl && (
                    <a
                      href={place.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nearby-link"
                    >
                      <span>{t.nearby.getDirections}</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
