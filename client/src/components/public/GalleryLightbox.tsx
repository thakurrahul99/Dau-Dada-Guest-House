import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export interface LightboxPhoto {
  id: string;
  src: string;
  avifSrc?: string;
  webpSrc?: string;
  title: string;
  description: string;
}

interface GalleryLightboxProps {
  photos: LightboxPhoto[];
  activeIdx: number;
  onChangeIdx: (idx: number) => void;
  onClose: () => void;
}

export const GalleryLightbox: React.FC<GalleryLightboxProps> = ({
  photos,
  activeIdx,
  onChangeIdx,
  onClose,
}) => {
  const { t } = useLanguage();
  const touchStartX = useRef<number | null>(null);
  const activePhoto = photos[activeIdx];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onChangeIdx((activeIdx + 1) % photos.length);
      } else if (e.key === 'ArrowLeft') {
        onChangeIdx((activeIdx - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIdx, photos.length, onChangeIdx, onClose]);

  if (!activePhoto) return null;

  return (
    <div
      className="gallery-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={activePhoto.title}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (dx > 45) {
          onChangeIdx((activeIdx - 1 + photos.length) % photos.length);
        } else if (dx < -45) {
          onChangeIdx((activeIdx + 1) % photos.length);
        }
        touchStartX.current = null;
      }}
    >
      <div className="gallery-lightbox__topbar">
        <span className="gallery-lightbox__counter">
          {activeIdx + 1} / {photos.length}
        </span>
        <button
          type="button"
          className="gallery-lightbox__close"
          onClick={onClose}
          aria-label={t.gallery.closeLightbox}
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="gallery-lightbox__stage">
        {photos.length > 1 && (
          <button
            type="button"
            className="gallery-lightbox__nav"
            onClick={() => onChangeIdx((activeIdx - 1 + photos.length) % photos.length)}
            aria-label={t.gallery.prevImage}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
        )}

        <figure className="gallery-lightbox__figure">
          {activePhoto.avifSrc || activePhoto.webpSrc ? (
            <picture>
              {activePhoto.avifSrc && <source srcSet={activePhoto.avifSrc} type="image/avif" />}
              {activePhoto.webpSrc && <source srcSet={activePhoto.webpSrc} type="image/webp" />}
              <img
                src={activePhoto.src}
                alt={activePhoto.title}
                className="gallery-lightbox__img"
              />
            </picture>
          ) : (
            <img
              src={activePhoto.src}
              alt={activePhoto.title}
              className="gallery-lightbox__img"
            />
          )}
          <figcaption className="gallery-lightbox__cap">
            {activePhoto.title}
            {activePhoto.description && <small>{activePhoto.description}</small>}
          </figcaption>
        </figure>

        {photos.length > 1 && (
          <button
            type="button"
            className="gallery-lightbox__nav"
            onClick={() => onChangeIdx((activeIdx + 1) % photos.length)}
            aria-label={t.gallery.nextImage}
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        )}
      </div>
      <div />
    </div>
  );
};
