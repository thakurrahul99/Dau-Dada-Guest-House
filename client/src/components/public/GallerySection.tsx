import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import type { GalleryCategory, GalleryItem, SiteContent } from '../../types/site';
import { EditorialMedia } from './EditorialMedia';
import './GallerySection.css';

interface GallerySectionProps {
  items: GalleryItem[];
  content: SiteContent | null;
}

export const GallerySection: React.FC<GallerySectionProps> = ({ items, content }) => {
  const { lang, t } = useLanguage();
  const { ref, visible } = useReveal<HTMLElement>();
  const [activeCategory, setActiveCategory] = useState<'all' | GalleryCategory>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const categories = useMemo(() => {
    const present = new Set(items.map((i) => i.category));
    const list: Array<{ key: 'all' | GalleryCategory; label: string }> = [
      { key: 'all', label: t.gallery.allCategory },
    ];
    (['exterior', 'rooms', 'surroundings', 'amenities'] as GalleryCategory[]).forEach((cat) => {
      if (present.has(cat)) {
        list.push({ key: cat, label: t.gallery.categories[cat] });
      }
    });
    return list;
  }, [items, t]);

  const filtered = useMemo(
    () => (activeCategory === 'all' ? items : items.filter((item) => item.category === activeCategory)),
    [items, activeCategory]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filtered.length]);

  const heading = pickLang(
    content?.galleryHeading,
    lang,
    lang === 'hi' ? 'हमारे गेस्ट हाउस की झलक' : 'Explore Our Guest House'
  );
  const subtitle = pickLang(
    content?.gallerySubtitle,
    lang,
    lang === 'hi'
      ? 'ब्रज में आपके शांत प्रवास की एक झलक।'
      : 'Take a closer look at your stay in Braj.'
  );

  const activeItem = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  const getFrameVariant = (idx: number): string => {
    const pattern = ['lead', 'portrait', 'balanced', 'wide'];
    return pattern[idx % pattern.length];
  };

  return (
    <section
      id="gallery"
      ref={ref}
      className={`section section--ivory gallery-section reveal ${visible ? 'is-visible' : ''}`}
    >
      <div className="container">
        <div className="section-header section-header--split gallery-header">
          <div>
            <span className="section-eyebrow">{t.gallery.eyebrow}</span>
            <h2 className="section-title">{heading}</h2>
          </div>

          <div className="gallery-header__aside">
            <p className="section-subtitle">{subtitle}</p>
            {categories.length > 2 && (
              <div className="gallery-filters" role="tablist" aria-label="Gallery categories">
                {categories.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === cat.key}
                    className={`gallery-filter-btn ${activeCategory === cat.key ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveCategory(cat.key);
                      setLightboxIndex(null);
                    }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="gallery-empty">{t.gallery.empty}</p>
        ) : (
          <div className="gallery-mosaic">
            {filtered.map((item, idx) => {
              const title = pickLang(item.title, lang);
              const desc = pickLang(item.description, lang);
              const num = String(idx + 1).padStart(2, '0');
              const variant = getFrameVariant(idx);

              return (
                <article
                  key={item._id}
                  className={`gallery-frame gallery-frame--${variant}`}
                >
                  <button
                    type="button"
                    className="gallery-frame__trigger"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`${title} — ${t.gallery.eyebrow}`}
                  >
                    <div className="gallery-frame__media">
                      <EditorialMedia
                        src={item.imageUrl}
                        alt={title}
                        isPlaceholder={item.isPlaceholder}
                        className="gallery-frame__img"
                        pendingCaption={t.gallery.placeholderBadge}
                      />
                      <span className="gallery-frame__expand" aria-hidden="true">
                        <Expand size={15} />
                      </span>
                    </div>

                    <div className="gallery-frame__caption">
                      <div className="gallery-frame__meta">
                        <span className="gallery-frame__index">{num}</span>
                        <span className="gallery-frame__cat">
                          {t.gallery.categories[item.category]}
                        </span>
                      </div>
                      <h3 className="gallery-frame__title">{title}</h3>
                      {desc && <p className="gallery-frame__desc">{desc}</p>}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Editorial Lightbox Viewer */}
      {activeItem && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={pickLang(activeItem.title, lang)}
          onClick={() => setLightboxIndex(null)}
        >
          <div className="lightbox__dialog" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox__topbar">
              <span className="lightbox__counter">
                {String((lightboxIndex ?? 0) + 1).padStart(2, '0')} /{' '}
                {String(filtered.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                className="lightbox__close"
                onClick={() => setLightboxIndex(null)}
                aria-label={t.gallery.closeLightbox}
              >
                <X size={20} />
              </button>
            </div>

            {filtered.length > 1 && (
              <>
                <button
                  type="button"
                  className="lightbox__nav lightbox__nav--prev"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev - 1 + filtered.length) % filtered.length
                    )
                  }
                  aria-label={t.gallery.prevImage}
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  className="lightbox__nav lightbox__nav--next"
                  onClick={() =>
                    setLightboxIndex((prev) => (prev === null ? 0 : (prev + 1) % filtered.length))
                  }
                  aria-label={t.gallery.nextImage}
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}

            <div className="lightbox__media">
              <EditorialMedia
                src={activeItem.imageUrl}
                alt={pickLang(activeItem.title, lang)}
                isPlaceholder={activeItem.isPlaceholder}
                className="lightbox__img"
                pendingCaption={t.gallery.placeholderBadge}
              />
            </div>

            <div className="lightbox__caption">
              <h3>{pickLang(activeItem.title, lang)}</h3>
              {pickLang(activeItem.description, lang) && (
                <p>{pickLang(activeItem.description, lang)}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
