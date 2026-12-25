import React, { useCallback, useEffect, useRef, useState } from 'react';
import { publicApi } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { FALLBACK_SITE_DATA } from '../config/fallbackSiteData';
import type { PublicSiteData } from '../types/site';
import { PublicPageSkeleton } from '../components/common/Skeleton';
import { SeoHead } from '../components/common/SeoHead';
import { SacredDivider } from '../components/common/SacredMotifs';
import { ParikramaPath } from '../components/public/ParikramaPath';
import { Navbar } from '../components/public/Navbar';
import { Hero } from '../components/public/Hero';
import { AboutSection } from '../components/public/AboutSection';
import { RoomsSection } from '../components/public/RoomsSection';
import { FacilitiesSection } from '../components/public/FacilitiesSection';
import { GallerySection } from '../components/public/GallerySection';
import { StayInfoSection } from '../components/public/StayInfoSection';
import { NearbySection } from '../components/public/NearbySection';
import { YatraGuideSection } from '../components/public/YatraGuideSection';
import { HowToReachSection } from '../components/public/HowToReachSection';
import { FaqSection } from '../components/public/FaqSection';
import { GuestWordsSection } from '../components/public/GuestWordsSection';
import { LocationSection } from '../components/public/LocationSection';
import { BookingSection } from '../components/public/BookingSection';
import { Footer } from '../components/public/Footer';
import { MobileBottomBar } from '../components/public/MobileBottomBar';

export const HomePage: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<PublicSiteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [slowResponse, setSlowResponse] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoomType, setSelectedRoomType] = useState<'ac' | 'non-ac'>('ac');
  const abortRef = useRef<AbortController | null>(null);

  const loadSiteData = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setSlowResponse(false);

    const slowTimer = window.setTimeout(() => {
      if (!controller.signal.aborted) {
        setSlowResponse(true);
      }
    }, 3000);

    publicApi
      .getSiteData(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          setSlowResponse(false);
          setError(null);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && (err as Error)?.name !== 'AbortError') {
          setError(err instanceof Error ? err.message : t.status.fallbackOffline);
        }
      })
      .finally(() => {
        window.clearTimeout(slowTimer);
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      window.clearTimeout(slowTimer);
      controller.abort();
    };
  }, [t.status.fallbackOffline]);

  useEffect(() => {
    const cleanup = loadSiteData();
    return cleanup;
  }, [loadSiteData]);

  const showFallback = !data && (Boolean(error) || slowResponse);
  const displayData: PublicSiteData | null = data ?? (showFallback ? FALLBACK_SITE_DATA : null);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;

    const targets = document.querySelectorAll<HTMLElement>(
      '.ornament-divider'
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('motion-in-view');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );

    targets.forEach((target) => {
      if (target.classList.contains('motion-in-view')) return;
      target.classList.add('motion-ready');
      observer.observe(target);
    });

    return () => observer.disconnect();
  }, [displayData]);

  const realExteriorPhoto = displayData?.gallery?.find(
    (g) => g.category === 'exterior' && !g.isPlaceholder && !g.imageUrl.startsWith('/gallery/')
  );
  const realAboutPhoto = displayData?.gallery?.find(
    (g) => !g.isPlaceholder && !g.imageUrl.startsWith('/gallery/') && g._id !== realExteriorPhoto?._id
  );

  return (
    <div className="public-shell">
      <SeoHead
        data={displayData ?? FALLBACK_SITE_DATA}
        heroImageUrl={realExteriorPhoto?.imageUrl}
      />
      <Navbar settings={displayData?.settings ?? FALLBACK_SITE_DATA.settings} />
      <main>
        <Hero
          content={displayData?.content ?? FALLBACK_SITE_DATA.content}
          heroImageUrl={realExteriorPhoto?.imageUrl}
          heroImageIsPlaceholder={!realExteriorPhoto}
        />

        {loading && !displayData && <PublicPageSkeleton />}

        {displayData && (
          <ParikramaPath>
            <AboutSection
              content={displayData.content}
              settings={displayData.settings}
              featureImageUrl={realAboutPhoto?.imageUrl || realExteriorPhoto?.imageUrl}
              featureImageIsPlaceholder={!(realAboutPhoto || realExteriorPhoto)}
            />
            <SacredDivider variant="plough" />
            <RoomsSection
              rooms={displayData.rooms}
              onSelectRoomType={(roomType) => setSelectedRoomType(roomType)}
            />
            <FacilitiesSection facilities={displayData.facilities} />
            <GallerySection items={displayData.gallery} content={displayData.content} />
            <StayInfoSection stayInfo={displayData.stayInfo} />
            {displayData.nearbyPlaces.length > 0 && <NearbySection places={displayData.nearbyPlaces} />}
            <YatraGuideSection guide={displayData.yatraGuide} />
            <HowToReachSection howToReach={displayData.howToReach} />
            <SacredDivider variant="lotus" />
            <LocationSection settings={displayData.settings} content={displayData.content} />
            <GuestWordsSection
              reviews={displayData.guestReviews}
              googleReviewsUrl={displayData.settings?.googleReviewsUrl}
            />
            <FaqSection faqs={displayData.faqs} />
            <BookingSection
              selectedRoomType={selectedRoomType}
              onChangeRoomType={setSelectedRoomType}
              whatsappNumber={displayData.settings?.whatsappNumber}
              settings={displayData.settings}
              cancellationPolicy={displayData.stayInfo?.cancellationPolicy}
            />
          </ParikramaPath>
        )}
      </main>
      <Footer
        settings={displayData?.settings ?? FALLBACK_SITE_DATA.settings}
        content={displayData?.content ?? FALLBACK_SITE_DATA.content}
      />
      <MobileBottomBar settings={displayData?.settings ?? FALLBACK_SITE_DATA.settings} />
    </div>
  );
};
