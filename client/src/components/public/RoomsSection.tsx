import React from 'react';
import { ArrowRight, CheckCircle2, Snowflake, Sun } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
import type { RoomCategory } from '../../types/site';
import { EditorialMedia } from './EditorialMedia';
import './RoomsSection.css';

interface RoomsSectionProps {
  rooms: RoomCategory[];
  onSelectRoomType: (roomType: 'ac' | 'non-ac') => void;
}

export const RoomsSection: React.FC<RoomsSectionProps> = ({ rooms, onSelectRoomType }) => {
  const { lang, t } = useLanguage();
  const { ref, visible } = useReveal<HTMLElement>();

  const getStatusBadge = (room: RoomCategory) => {
    if (room.availabilityStatus === 'maintenance') {
      return { cls: 'badge--warning', label: t.rooms.maintenance };
    }
    if (room.availabilityStatus === 'booked' || (room.totalCount > 0 && room.availableCount === 0)) {
      return { cls: 'badge--danger', label: t.rooms.unavailable };
    }
    if (room.availabilityStatus === 'limited') {
      return { cls: 'badge--warning', label: t.rooms.limited };
    }
    return { cls: 'badge--success', label: t.rooms.available };
  };

  return (
    <section
      id="rooms"
      ref={ref}
      className={`section section--ivory rooms-section reveal ${visible ? 'is-visible' : ''}`}
    >
      <div className="container">
        <div className="section-header section-header--split">
          <div>
            <span className="section-eyebrow">{t.rooms.eyebrow}</span>
            <h2 className="section-title">{t.rooms.title}</h2>
          </div>
          <p className="section-subtitle">{t.rooms.subtitle}</p>
        </div>

        <div className="rooms-showcases">
          {rooms.map((room, idx) => {
            const primaryImage = room.images?.[0];
            const isPlaceholder = primaryImage?.isPlaceholder ?? true;
            const status = getStatusBadge(room);
            const num = String(idx + 1).padStart(2, '0');
            const reversed = idx % 2 === 1;

            return (
              <article
                key={room._id}
                className={`room-showcase ${reversed ? 'room-showcase--reversed' : ''}`}
              >
                <div className="room-showcase__media">
                  <EditorialMedia
                    src={primaryImage?.url}
                    alt={pickLang(primaryImage?.alt, lang, pickLang(room.name, lang))}
                    isPlaceholder={isPlaceholder}
                    fallbackVisualSrc={
                      room.slug === 'ac'
                        ? temporaryHospitalityVisuals.slideshowSlides[1].fallbackSrc
                        : temporaryHospitalityVisuals.slideshowSlides[2].fallbackSrc
                    }
                    fallbackWebpSrc={
                      room.slug === 'ac'
                        ? temporaryHospitalityVisuals.slideshowSlides[1].webpSrc
                        : temporaryHospitalityVisuals.slideshowSlides[2].webpSrc
                    }
                    className="room-showcase__img"
                  />
                  <span className={`badge ${status.cls} room-showcase__status`}>
                    <CheckCircle2 size={13} aria-hidden="true" />
                    {status.label}
                  </span>
                </div>

                <div className="room-showcase__dossier">
                  <div className="room-showcase__kicker">
                    <span>{num}</span>
                    <span className="room-showcase__dot" aria-hidden="true" />
                    {room.slug === 'ac' ? (
                      <Snowflake size={14} aria-hidden="true" />
                    ) : (
                      <Sun size={14} aria-hidden="true" />
                    )}
                    <span>{room.slug === 'ac' ? 'AC' : 'Non-AC'}</span>
                  </div>

                  <h3 className="room-showcase__title">{pickLang(room.name, lang)}</h3>
                  <p className="room-showcase__desc">{pickLang(room.description, lang)}</p>

                  <div className="room-showcase__ledger">
                    {room.pricePerNight !== null && room.pricePerNight > 0 ? (
                      <div className="room-showcase__price-row">
                        <span className="room-showcase__price font-display">
                          ₹{room.pricePerNight.toLocaleString('en-IN')}
                        </span>
                        <span className="room-showcase__per-night">/ {t.rooms.perNight}</span>
                      </div>
                    ) : (
                      <p className="room-showcase__price-pending">{t.rooms.pricePending}</p>
                    )}

                    <p className="room-showcase__avail">
                      {room.totalCount > 0
                        ? `${room.availableCount} ${t.rooms.roomsAvailableCount}`
                        : t.rooms.availabilityPending}
                    </p>
                  </div>

                  <a
                    href="#book"
                    className="btn btn--primary room-showcase__cta"
                    onClick={() => onSelectRoomType(room.slug)}
                  >
                    <span>{t.rooms.bookCategory}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <p className="rooms-capacity-note">{t.rooms.capacityNote}</p>
      </div>
    </section>
  );
};
