import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
import { getResponsiveImageProps } from '../../utils/imageUrl';
import type { GalleryItem } from '../../types/site';
import './CinematicSlideshow.css';

interface CinematicSlideshowProps {
  items: GalleryItem[];
  excludeId?: string;
}

interface SlideItem {
  id: string;
  src: string;
  webpSrc?: string;
  alt: string;
}

const SLIDE_INTERVAL_MS = 5000;

export const CinematicSlideshow: React.FC<CinematicSlideshowProps> = ({
  items,
  excludeId,
}) => {
  const { lang, t } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());

  const uploadedSlides = useMemo(
    () => items.filter((item) => !item.isPlaceholder && Boolean(item.imageUrl) && !failedIds.has(item._id)),
    [items, failedIds]
  );

  const isIllustrativeMode = uploadedSlides.length === 0;

  const slides: SlideItem[] = useMemo(() => {
    const deduped =
      excludeId && uploadedSlides.length > 1
        ? uploadedSlides.filter((item) => item._id !== excludeId)
        : uploadedSlides;

    if (deduped.length > 0) {
      return deduped.map((item) => ({
        id: item._id,
        src: item.imageUrl,
        alt: pickLang(item.title, lang, 'Shri Dau Dada Guest House'),
      }));
    }

    return temporaryHospitalityVisuals.slideshowSlides
      .filter((s) => !failedIds.has(s.id))
      .map((slide) => ({
        id: slide.id,
        src: slide.fallbackSrc,
        webpSrc: slide.webpSrc,
        alt: `${pickLang(slide.title, lang)} (${t.gallery.illustrativeLabel})`,
      }));
  }, [uploadedSlides, excludeId, lang, failedIds, t.gallery.illustrativeLabel]);

  useEffect(() => {
    if (activeIdx >= slides.length) {
      setActiveIdx(0);
    }
  }, [slides.length, activeIdx]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const nextSlide = slides[(activeIdx + 1) % slides.length];
    if (!nextSlide) return;
    const preload = new Image();
    preload.src = nextSlide.webpSrc || nextSlide.src;
  }, [activeIdx, slides]);

  useEffect(() => {
    if (slides.length <= 1 || !isVisible || prefersReducedMotion || paused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, isVisible, prefersReducedMotion, paused]);

  const handleImgError = (id: string) => {
    setFailedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  if (slides.length === 0) {
    return (
      <section id="glimpses" ref={sectionRef} className="slideshow-band" aria-label={t.slideshow.ariaLabel}>
        <div className="container">
          <div className="slideshow-viewport slideshow-viewport--fallback" />
        </div>
      </section>
    );
  }

  const nextIdx = (activeIdx + 1) % slides.length;
  const prevIdx = (activeIdx - 1 + slides.length) % slides.length;

  return (
    <section
      id="glimpses"
      ref={sectionRef}
      className="slideshow-band"
      aria-label={t.slideshow.ariaLabel}
    >
      <div className="container">
        <div
          className="slideshow-viewport"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null || slides.length <= 1) return;
            const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
            if (dx > 40) setActiveIdx(prevIdx);
            else if (dx < -40) setActiveIdx(nextIdx);
            touchStartX.current = null;
          }}
        >
          {slides.map((slide, idx) => {
            const isActive = idx === activeIdx;
            const shouldRender =
              slides.length === 1 || idx === activeIdx || idx === nextIdx || idx === prevIdx;
            if (!shouldRender) return null;

            return (
              <div
                key={slide.id}
                className={`slideshow-slide ${isActive ? 'is-active' : ''}`}
                aria-hidden={!isActive}
              >
                {slide.webpSrc ? (
                  <picture className="slideshow-slide__picture">
                    <source srcSet={slide.webpSrc} type="image/webp" />
                    <img
                      src={slide.src}
                      alt={slide.alt}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      onError={() => handleImgError(slide.id)}
                      className="slideshow-slide__img"
                    />
                  </picture>
                ) : (() => {
                  const resp = getResponsiveImageProps(slide.src);
                  return (
                    <img
                      src={resp.src}
                      srcSet={resp.srcSet}
                      sizes={resp.sizes}
                      alt={slide.alt}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      onError={() => handleImgError(slide.id)}
                      className="slideshow-slide__img"
                    />
                  );
                })()}
              </div>
            );
          })}

          {isIllustrativeMode && (
            <span className="illustrative-badge">{t.gallery.illustrativeLabel}</span>
          )}

          {slides.length > 1 && (
            <>
              <button
                type="button"
                className="slideshow-nav-btn slideshow-nav-btn--prev"
                onClick={() => setActiveIdx(prevIdx)}
                aria-label={t.slideshow.prev}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="slideshow-nav-btn slideshow-nav-btn--next"
                onClick={() => setActiveIdx(nextIdx)}
                aria-label={t.slideshow.next}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>

              <div className="slideshow-controls-bar">
                <button
                  type="button"
                  className="slideshow-pause-btn"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? t.slideshow.play : t.slideshow.pause}
                  aria-pressed={paused}
                >
                  {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                </button>
                <div className="slideshow-dots" role="tablist" aria-label={t.slideshow.ariaLabel}>
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIdx}
                      aria-label={`${t.slideshow.goToSlide} ${idx + 1}`}
                      className={`slideshow-dot ${idx === activeIdx ? 'is-active' : ''}`}
                      onClick={() => setActiveIdx(idx)}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};