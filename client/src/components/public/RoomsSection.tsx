import React from 'react';
import { ArrowRight, CheckCircle2, Snowflake, Sun } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import type { RoomCategory } from '../../types/site';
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
      className={`section rooms-section reveal ${visible ? 'is-visible' : ''}`}
    >
      <div className="container">
        <div className="section-header section-header--center">
          <span className="section-eyebrow">{t.rooms.eyebrow}</span>
          <h2 className="section-title">{t.rooms.title}</h2>
          <p className="section-subtitle">{t.rooms.subtitle}</p>
        </div>

        <div className="rooms-grid">
          {rooms.map((room) => {
            const primaryImage = room.images?.[0];
            const imgUrl =
              primaryImage?.url ||
              (room.slug === 'ac'
                ? '/placeholders/room-ac-placeholder.svg'
                : '/placeholders/room-nonac-placeholder.svg');
            const isPlaceholder = primaryImage?.isPlaceholder ?? true;
            const status = getStatusBadge(room);

            return (
              <article key={room._id} className="room-card">
                <div className="room-card__media">
                  <img
                    src={imgUrl}
                    alt={pickLang(primaryImage?.alt, lang, pickLang(room.name, lang))}
                    loading="lazy"
                    className="room-card__img"
                  />
                  <span className={`badge ${status.cls} room-card__status`}>
                    <CheckCircle2 size={13} aria-hidden="true" />
                    {status.label}
                  </span>
                  {isPlaceholder && (
                    <span className="room-card__placeholder-tag">
                      {t.gallery.placeholderBadge}
                    </span>
                  )}
                </div>

                <div className="room-card__body">
                  <div className="room-card__header">
                    <div className="room-card__type-pill">
                      {room.slug === 'ac' ? (
                        <Snowflake size={15} aria-hidden="true" />
                      ) : (
                        <Sun size={15} aria-hidden="true" />
                      )}
                      <span>{room.slug === 'ac' ? 'AC' : 'Non-AC'}</span>
                    </div>
                    <h3 className="room-card__title">{pickLang(room.name, lang)}</h3>
                  </div>

                  <p className="room-card__desc">{pickLang(room.description, lang)}</p>

                  <div className="room-card__pricing">
                    {room.pricePerNight !== null && room.pricePerNight > 0 ? (
                      <div className="room-card__price-line">
                        <span className="room-card__price font-display">
                          ₹{room.pricePerNight.toLocaleString('en-IN')}
                        </span>
                        <span className="room-card__per-night">/ {t.rooms.perNight}</span>
                      </div>
                    ) : (
                      <p className="room-card__price-pending">{t.rooms.pricePending}</p>
                    )}

                    <p className="room-card__avail-note">
                      {room.totalCount > 0
                        ? `${room.availableCount} ${t.rooms.roomsAvailableCount}`
                        : t.rooms.availabilityPending}
                    </p>
                  </div>

                  <a
                    href="#book"
                    className="btn btn--primary room-card__cta"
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
