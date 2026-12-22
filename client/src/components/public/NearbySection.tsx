import React from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import type { NearbyPlace } from '../../types/site';
import './NearbySection.css';

interface NearbySectionProps {
  places: NearbyPlace[];
}

export const NearbySection: React.FC<NearbySectionProps> = ({ places }) => {
  const { lang, t } = useLanguage();
  const { ref, visible } = useReveal<HTMLElement>();

  if (places.length === 0) return null;

  return (
    <section
      id="nearby"
      ref={ref}
      className={`section nearby-section reveal ${visible ? 'is-visible' : ''}`}
    >
      <div className="container">
        <div className="section-header section-header--center">
          <span className="section-eyebrow">{t.nearby.eyebrow}</span>
          <h2 className="section-title">{t.nearby.title}</h2>
          <p className="section-subtitle">{t.nearby.subtitle}</p>
        </div>

        <div className="nearby-grid">
          {places.map((place) => {
            const name = pickLang(place.name, lang);
            const desc = pickLang(place.description, lang);
            const hasVerifiedDistance =
              place.isDistanceVerified && Boolean(place.distanceText?.trim());

            return (
              <article key={place._id} className="nearby-card">
                <div className="nearby-card__media">
                  <img
                    src={place.imageUrl || '/placeholders/temple-placeholder.svg'}
                    alt={name}
                    loading="lazy"
                    className="nearby-card__img"
                  />
                  {place.isPlaceholder && (
                    <span className="nearby-card__placeholder">
                      {t.gallery.placeholderBadge}
                    </span>
                  )}
                </div>

                <div className="nearby-card__body">
                  <h3 className="nearby-card__title">{name}</h3>

                  <div className="nearby-card__distance">
                    <MapPin size={14} aria-hidden="true" />
                    {hasVerifiedDistance ? (
                      <span>
                        {t.nearby.verifiedDistanceLabel} {place.distanceText}
                      </span>
                    ) : (
                      <span className="nearby-card__distance--pending">
                        {t.nearby.distancePending}
                      </span>
                    )}
                  </div>

                  {desc && <p className="nearby-card__desc">{desc}</p>}

                  {place.mapsUrl && (
                    <a
                      href={place.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--outline-dark btn--sm nearby-card__link"
                    >
                      <span>{t.nearby.getDirections}</span>
                      <ExternalLink size={14} aria-hidden="true" />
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
