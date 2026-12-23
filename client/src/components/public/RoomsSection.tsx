import React, { useState } from 'react';
import { ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw, Snowflake, Sun } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
import type { RoomCategory } from '../../types/site';
import { EditorialMedia } from './EditorialMedia';
import './RoomsSection.css';

interface RoomsSectionProps {
  rooms: RoomCategory[];
  onSelectRoomType: (roomType: 'ac' | 'non-ac') => void;
  fallbackNotice?: {
    isOffline: boolean;
    retrying: boolean;
    onRetry: () => void;
  } | null;
}

export const RoomsSection: React.FC<RoomsSectionProps> = ({
  rooms,
  onSelectRoomType,
  fallbackNotice = null,
}) => {
  const { lang, t } = useLanguage();
  const [photoIndexes, setPhotoIndexes] = useState<Record<string, number>>({});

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
    <section id="rooms" className="section section--ivory rooms-section">
      <div className="container">
        <div className="section-header section-header--split">
          <div>
            <span className="section-eyebrow">{t.rooms.eyebrow}</span>
            <h2 className="section-title">{t.rooms.title}</h2>
          </div>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <p className="section-subtitle">{t.rooms.subtitle}</p>
            {fallbackNotice && (
              <div
                role="status"
                style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '0.65rem',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--color-ink-muted)',
                }}
              >
                <span>
                  {fallbackNotice.isOffline ? t.status.fallbackOffline : t.status.fallbackSlow}
                </span>
                <button
                  type="button"
                  className="btn btn--outline-dark btn--sm"
                  onClick={fallbackNotice.onRetry}
                  disabled={fallbackNotice.retrying}
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  <span>{fallbackNotice.retrying ? t.status.retrying : t.status.retryBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="rooms-showcases">
          {rooms.map((room, idx) => {
            const realImages = (room.images || []).filter((img) => !img.isPlaceholder && img.url);
            const activePool = realImages.length > 0 ? realImages : room.images || [];
            const currentIdx = Math.min(photoIndexes[room._id] ?? 0, Math.max(0, activePool.length - 1));
            const primaryImage = activePool[currentIdx];
            const isPlaceholder = primaryImage ? primaryImage.isPlaceholder : true;
            const status = getStatusBadge(room);
            const num = String(idx + 1).padStart(2, '0');
            const reversed = idx % 2 === 1;
            const amenities = (room.amenities || []).filter(
              (a) => pickLang(a, lang).trim().length > 0
            );

            return (
              <article
                key={room._id}
                className={`room-showcase ${reversed ? 'room-showcase--reversed' : ''}`}
              >
                <div className="room-showcase__media editorial-media--arch">
                  <EditorialMedia
                    src={primaryImage?.url}
                    alt={pickLang(primaryImage?.alt, lang, pickLang(room.name, lang))}
                    isPlaceholder={isPlaceholder}
                    fallbackVisualSrc={
                      room.slug === 'ac'
                        ? temporaryHospitalityVisuals.suiteInterior.fallback
                        : temporaryHospitalityVisuals.courtyardDawn.fallback
                    }
                    fallbackWebpSrc={
                      room.slug === 'ac'
                        ? temporaryHospitalityVisuals.suiteInterior.webp
                        : temporaryHospitalityVisuals.courtyardDawn.webp
                    }
                    className="room-showcase__img"
                  />
                  {room.hasConfiguredInventory && (
                    <span className={`badge ${status.cls} room-showcase__status`}>
                      <CheckCircle2 size={13} aria-hidden="true" />
                      {status.label}
                    </span>
                  )}

                  {activePool.length > 1 && (
                    <div className="room-showcase__pager">
                      <button
                        type="button"
                        className="room-showcase__pager-btn"
                        aria-label={t.rooms.prevPhoto}
                        onClick={() =>
                          setPhotoIndexes((prev) => ({
                            ...prev,
                            [room._id]: (currentIdx - 1 + activePool.length) % activePool.length,
                          }))
                        }
                      >
                        <ChevronLeft size={16} aria-hidden="true" />
                      </button>
                      <span className="room-showcase__pager-count">
                        {currentIdx + 1} / {activePool.length}
                      </span>
                      <button
                        type="button"
                        className="room-showcase__pager-btn"
                        aria-label={t.rooms.nextPhoto}
                        onClick={() =>
                          setPhotoIndexes((prev) => ({
                            ...prev,
                            [room._id]: (currentIdx + 1) % activePool.length,
                          }))
                        }
                      >
                        <ChevronRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )}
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

                  {amenities.length > 0 && (
                    <ul className="room-showcase__amenities" aria-label={t.rooms.amenitiesLabel}>
                      {amenities.map((amenity, aIdx) => (
                        <li key={aIdx} className="room-showcase__amenity">
                          <Check size={14} aria-hidden="true" />
                          <span>{pickLang(amenity, lang)}</span>
                        </li>
                      ))}
                    </ul>
                  )}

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

                    <p className="room-showcase__avail">{t.rooms.availabilityPending}</p>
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
