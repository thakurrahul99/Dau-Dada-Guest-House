import React, { useEffect, useState } from 'react';
import { publicApi } from '../api/client';
import type { PublicSiteData } from '../types/site';
import { Navbar } from '../components/public/Navbar';
import { Hero } from '../components/public/Hero';
import { CinematicSlideshow } from '../components/public/CinematicSlideshow';
import { AboutSection } from '../components/public/AboutSection';
import { RoomsSection } from '../components/public/RoomsSection';
import { FacilitiesSection } from '../components/public/FacilitiesSection';
import { NearbySection } from '../components/public/NearbySection';
import { LocationSection } from '../components/public/LocationSection';
import { BookingSection } from '../components/public/BookingSection';
import { Footer } from '../components/public/Footer';

export const HomePage: React.FC = () => {
  const [data, setData] = useState<PublicSiteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoomType, setSelectedRoomType] = useState<'ac' | 'non-ac'>('ac');

  useEffect(() => {
    let active = true;
    publicApi
      .getSiteData()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load guest house details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const realExteriorPhoto = data?.gallery?.find(
    (g) => g.category === 'exterior' && !g.isPlaceholder
  );
  const realAboutPhoto = data?.gallery?.find(
    (g) => !g.isPlaceholder && g._id !== realExteriorPhoto?._id
  );

  return (
    <div className="public-shell">
      <Navbar settings={data?.settings ?? null} />
      <main>
        <Hero
          content={data?.content ?? null}
          heroImageUrl={realExteriorPhoto?.imageUrl}
          heroImageIsPlaceholder={!realExteriorPhoto}
        />

        {loading && (
          <div className="container" style={{ paddingBlock: '3rem', textAlign: 'center' }}>
            <p>Loading guest house details...</p>
          </div>
        )}

        {error && !loading && (
          <div className="container" style={{ paddingBlock: '2rem', textAlign: 'center' }}>
            <p style={{ color: 'var(--color-danger)' }}>{error}</p>
          </div>
        )}

        {data && (
          <>
            <CinematicSlideshow items={data.gallery} excludeId={realExteriorPhoto?._id} />
            <AboutSection
              content={data.content}
              settings={data.settings}
              featureImageUrl={realAboutPhoto?.imageUrl || realExteriorPhoto?.imageUrl}
              featureImageIsPlaceholder={!(realAboutPhoto || realExteriorPhoto)}
            />
            <RoomsSection
              rooms={data.rooms}
              onSelectRoomType={(roomType) => setSelectedRoomType(roomType)}
            />
            <FacilitiesSection facilities={data.facilities} />
            <NearbySection places={data.nearbyPlaces} />
            <LocationSection settings={data.settings} content={data.content} />
            <BookingSection
              selectedRoomType={selectedRoomType}
              onChangeRoomType={setSelectedRoomType}
              whatsappNumber={data.settings?.whatsappNumber}
            />
          </>
        )}
      </main>
      <Footer settings={data?.settings ?? null} content={data?.content ?? null} />
    </div>
  );
};
