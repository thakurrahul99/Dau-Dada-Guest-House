import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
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

  const [activeIdx, setActiveIdx] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());

  const slides: SlideItem[] = useMemo(() => {
    const uploaded = items.filter(
      (item) => !item.isPlaceholder && Boolean(item.imageUrl) && !failedIds.has(item._id)
    );
    // Avoid duplicating the hero photo when other uploaded gallery photos exist
    const deduped =
      excludeId && uploaded.length > 1
        ? uploaded.filter((item) => item._id !== excludeId)
        : uploaded;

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
        alt: pickLang(slide.title, lang),
      }));
  }, [items, excludeId, lang, failedIds]);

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

  // Preload upcoming slide image for seamless crossfade without layout shifts
  useEffect(() => {
    if (slides.length <= 1) return;
    const nextSlide = slides[(activeIdx + 1) % slides.length];
    if (!nextSlide) return;
    const preload = new Image();
    preload.src = nextSlide.webpSrc || nextSlide.src;
  }, [activeIdx, slides]);

  useEffect(() => {
    if (slides.length <= 1 || !isVisible || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, isVisible, prefersReducedMotion]);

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
        <div className="slideshow-viewport">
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
                ) : (
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    onError={() => handleImgError(slide.id)}
                    className="slideshow-slide__img"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
