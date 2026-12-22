import React from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import type { NearbyPlace } from '../../types/site';
import { EditorialMedia } from './EditorialMedia';
import './NearbySection.css';

interface NearbySectionProps {
  places: NearbyPlace[];
}

export const NearbySection: React.FC<NearbySectionProps> = ({ places }) => {
  const { lang, t } = useLanguage();
  const { ref, visible } = useReveal<HTMLElement>();

  if (places.length === 0) return null;

  const [leadPlace, ...otherPlaces] = places;

  const renderPlaceBody = (place: NearbyPlace, isLead = false) => {
    const name = pickLang(place.name, lang);
    const desc = pickLang(place.description, lang);
    const hasVerifiedDistance = place.isDistanceVerified && Boolean(place.distanceText?.trim());

    return (
      <div className={isLead ? 'nearby-lead__content' : 'nearby-entry__content'}>
        <div className="nearby-meta">
          <MapPin size={13} aria-hidden="true" />
          {hasVerifiedDistance ? (
            <span>
              {t.nearby.verifiedDistanceLabel} {place.distanceText}
            </span>
          ) : (
            <span className="nearby-meta--pending">{t.nearby.distancePending}</span>
          )}
        </div>

        <h3 className={isLead ? 'nearby-lead__title' : 'nearby-entry__title'}>{name}</h3>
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
    );
  };

  return (
    <section
      id="nearby"
      ref={ref}
      className={`section section--ivory nearby-section reveal ${visible ? 'is-visible' : ''}`}
    >
      <div className="container">
        <div className="section-header section-header--split">
          <div>
            <span className="section-eyebrow">{t.nearby.eyebrow}</span>
            <h2 className="section-title">{t.nearby.title}</h2>
          </div>
          <p className="section-subtitle">{t.nearby.subtitle}</p>
        </div>

        {leadPlace && (
          <article className="nearby-lead">
            <div className="nearby-lead__media">
              <EditorialMedia
                src={leadPlace.imageUrl}
                alt={pickLang(leadPlace.name, lang)}
                isPlaceholder={leadPlace.isPlaceholder}
                className="nearby-media-img"
                pendingCaption={t.gallery.placeholderBadge}
              />
            </div>
            {renderPlaceBody(leadPlace, true)}
          </article>
        )}

        {otherPlaces.length > 0 && (
          <div className="nearby-chronicle">
            {otherPlaces.map((place) => (
              <article key={place._id} className="nearby-entry">
                <div className="nearby-entry__media">
                  <EditorialMedia
                    src={place.imageUrl}
                    alt={pickLang(place.name, lang)}
                    isPlaceholder={place.isPlaceholder}
                    className="nearby-media-img"
                    pendingCaption={t.gallery.placeholderBadge}
                  />
                </div>
                {renderPlaceBody(place, false)}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
