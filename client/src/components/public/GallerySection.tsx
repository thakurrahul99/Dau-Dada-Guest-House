import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
import { getResponsiveImageProps } from '../../utils/imageUrl';
import type { GalleryCategory, GalleryItem, SiteContent } from '../../types/site';
import './GallerySection.css';

interface GallerySectionProps {
  items: GalleryItem[];
  content: SiteContent | null;
}

type FilterKey = 'all' | GalleryCategory;

interface DisplayGalleryPhoto {
  id: string;
  src: string;
  avifSrc?: string;
  webpSrc?: string;
  category: GalleryCategory;
  title: string;
  description: string;
  isPlaceholder: boolean;
}

export const GallerySection: React.FC<GallerySectionProps> = ({ items, content }) => {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const galleryTrackRef = useRef<HTMLDivElement>(null);
  const [canScrollGalleryPrevious, setCanScrollGalleryPrevious] = useState(false);
  const [canScrollGalleryNext, setCanScrollGalleryNext] = useState(false);

  const photos: DisplayGalleryPhoto[] = useMemo(() => {
    const uploaded = items.filter((g) => g.isPublished && !g.isPlaceholder && Boolean(g.imageUrl));
    if (uploaded.length > 0) {
      return uploaded.map((item) => ({
        id: item._id,
        src: item.imageUrl,
        category: item.category,
        title: pickLang(item.title, lang, 'Shri Dau Dada Guest House'),
        description: pickLang(item.description, lang),
        isPlaceholder: false,
      }));
    }

    return [
      {
        id: 'ill-ext',
        src: temporaryHospitalityVisuals.heroDesktop.fallback,
        avifSrc: temporaryHospitalityVisuals.heroDesktop.avif,
        webpSrc: temporaryHospitalityVisuals.heroDesktop.webp,
        category: 'exterior',
        title: lang === 'hi' ? 'आतिथ्य परिवेश झलक' : 'Architectural Visual',
        description: '',
        isPlaceholder: true,
      },
      {
        id: 'ill-room',
        src: temporaryHospitalityVisuals.suiteInterior.fallback,
        webpSrc: temporaryHospitalityVisuals.suiteInterior.webp,
        category: 'rooms',
        title: lang === 'hi' ? 'कक्ष सज्जा झलक' : 'Suite Visual',
        description: '',
        isPlaceholder: true,
      },
      {
        id: 'ill-courtyard',
        src: temporaryHospitalityVisuals.courtyardDawn.fallback,
        webpSrc: temporaryHospitalityVisuals.courtyardDawn.webp,
        category: 'surroundings',
        title: lang === 'hi' ? 'प्रातःकालीन बरामदा झलक' : 'Verandah Visual',
        description: '',
        isPlaceholder: true,
      },
    ];
  }, [items, lang]);

  const categories = useMemo(() => {
    const present = new Set(photos.map((p) => p.category));
    const ordered: GalleryCategory[] = ['exterior', 'rooms', 'surroundings', 'amenities'];
    return ordered.filter((c) => present.has(c));
  }, [photos]);

  const visiblePhotos = useMemo(
    () => (filter === 'all' ? photos : photos.filter((p) => p.category === filter)),
    [photos, filter]
  );

  useEffect(() => {
    const track = galleryTrackRef.current;
    if (!track) return;

    track.scrollLeft = 0;
    const updateControls = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      setCanScrollGalleryPrevious(track.scrollLeft > 1);
      setCanScrollGalleryNext(maxScroll - track.scrollLeft > 1);
    };
    const observer = new ResizeObserver(updateControls);
    observer.observe(track);
    const frame = window.requestAnimationFrame(updateControls);

    updateControls();
    track.addEventListener('scroll', updateControls, { passive: true });
    window.addEventListener('resize', updateControls);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      track.removeEventListener('scroll', updateControls);
      window.removeEventListener('resize', updateControls);
    };
  }, [visiblePhotos]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIdx(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % visiblePhotos.length));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, visiblePhotos.length]);

  const hasUploadedPhotos = useMemo(
    () => items.some((g) => g.isPublished && !g.isPlaceholder && Boolean(g.imageUrl)),
    [items]
  );

  const heading = hasUploadedPhotos
    ? pickLang(
        content?.galleryHeading,
        lang,
        lang === 'hi' ? 'हमारे गेस्ट हाउस की झलक' : 'Explore Our Guest House'
      )
    : lang === 'hi'
    ? 'स्थापत्य एवं परिवेश की प्रतीकात्मक झलक'
    : 'Illustrative Visuals';
  const subtitle = hasUploadedPhotos
    ? pickLang(
        content?.gallerySubtitle,
        lang,
        lang === 'hi' ? 'ब्रज में आपके शांत प्रवास की एक झलक।' : 'Take a closer look at your stay in Braj.'
      )
    : lang === 'hi'
    ? 'वास्तविक फ़ोटो शीघ्र जोड़े जाएँगे।'
    : 'Property photographs will replace these illustrative visuals once uploaded.';

  const activePhoto = lightboxIdx !== null ? visiblePhotos[lightboxIdx] : null;

  const scrollGallery = (direction: -1 | 1) => {
    const track = galleryTrackRef.current;
    const firstTile = track?.querySelector<HTMLElement>('.gallery-tile');
    if (!track || !firstTile) return;

    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (firstTile.offsetWidth + gap),
      behavior: 'smooth',
    });
  };

  return (
    <section id="gallery" className="section section--ivory gallery-section">
      <div className="container">
        <div className="section-header section-header--split">
          <div>
            <span className="section-eyebrow">{t.gallery.eyebrow}</span>
            <h2 className="section-title">{heading}</h2>
          </div>
          <p className="section-subtitle">{subtitle}</p>
        </div>

        <div className="gallery-filters" role="tablist" aria-label={t.gallery.eyebrow}>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            className={`gallery-filter-btn ${filter === 'all' ? 'is-active' : ''}`}
            onClick={() => setFilter('all')}
          >
            {t.gallery.all}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filter === cat}
              className={`gallery-filter-btn ${filter === cat ? 'is-active' : ''}`}
              onClick={() => setFilter(cat)}
            >
              {t.gallery.categories[cat]}
            </button>
          ))}
        </div>

        <div
          ref={galleryTrackRef}
          id="gallery-carousel-track"
          className="gallery-grid"
          role="region"
          aria-roledescription="carousel"
          aria-label={t.gallery.eyebrow}
          tabIndex={0}
        >
          {visiblePhotos.map((photo, idx) => {
            const imgProps = getResponsiveImageProps(
              photo.src,
              '(max-width: 639px) 86vw, (max-width: 1024px) 48vw, 33vw'
            );
            return (
              <button
                key={photo.id}
                type="button"
                className="gallery-tile"
                onClick={() => setLightboxIdx(idx)}
                aria-label={photo.title}
              >
                {photo.avifSrc || photo.webpSrc ? (
                  <picture>
                    {photo.avifSrc && <source srcSet={photo.avifSrc} type="image/avif" />}
                    {photo.webpSrc && <source srcSet={photo.webpSrc} type="image/webp" />}
                    <img
                      src={photo.src}
                      alt={photo.title}
                      loading="lazy"
                      decoding="async"
                      className="gallery-tile__img"
                    />
                  </picture>
                ) : (
                  <img
                    src={imgProps.src}
                    srcSet={imgProps.srcSet}
                    sizes={imgProps.sizes}
                    alt={photo.title}
                    loading="lazy"
                    decoding="async"
                    className="gallery-tile__img"
                  />
                )}
                <span className="gallery-tile__caption">
                  {photo.title}
                  {photo.isPlaceholder && (
                    <span className="gallery-tile__ill-tag">{t.gallery.illustrativeLabel}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        {(canScrollGalleryPrevious || canScrollGalleryNext) && (
          <div className="gallery-carousel__controls">
            <button
              type="button"
              className="gallery-carousel__arrow"
              onClick={() => scrollGallery(-1)}
              aria-label={t.gallery.prevImage}
              aria-controls="gallery-carousel-track"
              disabled={!canScrollGalleryPrevious}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="gallery-carousel__arrow"
              onClick={() => scrollGallery(1)}
              aria-label={t.gallery.nextImage}
              aria-controls="gallery-carousel-track"
              disabled={!canScrollGalleryNext}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {activePhoto && lightboxIdx !== null && (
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
              setLightboxIdx((lightboxIdx - 1 + visiblePhotos.length) % visiblePhotos.length);
            } else if (dx < -45) {
              setLightboxIdx((lightboxIdx + 1) % visiblePhotos.length);
            }
            touchStartX.current = null;
          }}
        >
          <div className="gallery-lightbox__topbar">
            <span className="gallery-lightbox__counter">
              {lightboxIdx + 1} / {visiblePhotos.length}
            </span>
            <button
              type="button"
              className="gallery-lightbox__close"
              onClick={() => setLightboxIdx(null)}
              aria-label={t.gallery.closeLightbox}
              autoFocus
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div className="gallery-lightbox__stage">
            {visiblePhotos.length > 1 && (
              <button
                type="button"
                className="gallery-lightbox__nav"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + visiblePhotos.length) % visiblePhotos.length)
                }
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

            {visiblePhotos.length > 1 && (
              <button
                type="button"
                className="gallery-lightbox__nav"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % visiblePhotos.length)}
                aria-label={t.gallery.nextImage}
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            )}
          </div>
          <div />
        </div>
      )}
    </section>
  );
};