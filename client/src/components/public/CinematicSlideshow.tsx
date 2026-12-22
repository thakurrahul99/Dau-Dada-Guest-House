import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { temporaryHospitalityVisuals } from '../../config/brandAssets';
import type { GalleryItem } from '../../types/site';
import './CinematicSlideshow.css';

interface CinematicSlideshowProps {
  items: GalleryItem[];
}

interface SlideItem {
  id: string;
  src: string;
  webpSrc?: string;
  alt: string;
}

const SLIDE_INTERVAL_MS = 5000;

export const CinematicSlideshow: React.FC<CinematicSlideshowProps> = ({ items }) => {
  const { lang, t } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const slides: SlideItem[] = useMemo(() => {
    const uploadedPhotos = items.filter((item) => !item.isPlaceholder && Boolean(item.imageUrl));
    if (uploadedPhotos.length > 0) {
      return uploadedPhotos.map((item) => ({
        id: item._id,
        src: item.imageUrl,
        alt: pickLang(item.title, lang, 'Shri Dau Dada Guest House'),
      }));
    }

    return temporaryHospitalityVisuals.slideshowSlides.map((slide) => ({
      id: slide.id,
      src: slide.fallbackSrc,
      webpSrc: slide.webpSrc,
      alt: pickLang(slide.title, lang),
    }));
  }, [items, lang]);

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

  // Preload the next slide image ahead of the crossfade for zero flash or blank gap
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

  if (slides.length === 0) return null;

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
            // Mount active and immediate neighbors so transitions stay seamless without loading all images at once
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
                      className="slideshow-slide__img"
                    />
                  </picture>
                ) : (
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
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
