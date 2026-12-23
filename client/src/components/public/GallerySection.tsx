import React, { Suspense, lazy, useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
import { getResponsiveImageProps } from '../../utils/imageUrl';
import type { GalleryCategory, GalleryItem, SiteContent } from '../../types/site';
import './GallerySection.css';

const GalleryLightbox = lazy(() =>
  import('./GalleryLightbox').then((m) => ({ default: m.GalleryLightbox }))
);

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

        <div className="gallery-grid">
          {visiblePhotos.map((photo, idx) => {
            const imgProps = getResponsiveImageProps(
              photo.src,
              '(max-width: 639px) 100vw, (max-width: 1024px) 50vw, 33vw'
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
                      width={800}
                      height={600}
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
                    width={800}
                    height={600}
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
      </div>

      {lightboxIdx !== null && (
        <Suspense fallback={null}>
          <GalleryLightbox
            photos={visiblePhotos}
            activeIdx={lightboxIdx}
            onChangeIdx={setLightboxIdx}
            onClose={() => setLightboxIdx(null)}
          />
        </Suspense>
      )}
    </section>
  );
};
