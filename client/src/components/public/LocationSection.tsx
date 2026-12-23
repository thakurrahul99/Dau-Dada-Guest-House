import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import type { PropertySettings, SiteContent } from '../../types/site';
import './LocationSection.css';

interface LocationSectionProps {
  settings: PropertySettings | null;
  content: SiteContent | null;
}

export const LocationSection: React.FC<LocationSectionProps> = ({ settings, content }) => {
  const { lang, t } = useLanguage();
  const mapWrapRef = useRef<HTMLDivElement | null>(null);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    const el = mapWrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShowMap(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShowMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const address = pickLang(settings?.address, lang, t.location.parikramaNote);
  const contactDesc = pickLang(content?.contactDescription, lang);
  const whatsapp = settings?.whatsappNumber || '+91 9997544294';
  const contactPhone = settings?.contactNumber || whatsapp;
  const whatsappDigits = whatsapp.replace(/[^\d]/g, '');
  const telHref = `tel:${contactPhone.replace(/[^\d+]/g, '')}`;
  const mapsDirections =
    settings?.mapsDirectionsUrl ||
    'https://www.google.com/maps/dir/?api=1&destination=27.4731875,77.4504375';
  const mapsEmbed =
    settings?.mapsEmbedUrl ||
    'https://maps.google.com/maps?q=27.4731875,77.4504375&t=&z=16&ie=UTF8&iwloc=&output=embed';

  return (
    <section id="contact" className="section section--sandstone location-section">
      <div className="container location-folio">
        <div className="location-folio__info">
          <span className="section-eyebrow">{t.location.eyebrow}</span>
          <h2 className="section-title">{t.location.title}</h2>
          {contactDesc && <p className="location-folio__desc">{contactDesc}</p>}

          <div className="location-folio__ledger">
            <div className="location-folio__row">
              <div className="location-folio__row-head">
                <MapPin size={15} aria-hidden="true" />
                <span>{t.location.addressLabel}</span>
              </div>
              <p className="location-folio__row-val">{address}</p>
            </div>

            <div className="location-folio__row">
              <div className="location-folio__row-head">
                <Phone size={15} aria-hidden="true" />
                <span>{t.location.phoneLabel}</span>
              </div>
              <p className="location-folio__row-val">
                <a href={telHref} style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                  {contactPhone}
                </a>
              </p>
            </div>

            <div className="location-folio__row">
              <div className="location-folio__row-head">
                <MessageCircle size={15} aria-hidden="true" />
                <span>{t.location.whatsappLabel}</span>
              </div>
              <p className="location-folio__row-val">{whatsapp}</p>
            </div>
          </div>

          <div className="location-folio__actions">
            <a
              href={mapsDirections}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary"
            >
              <span>{t.location.openMaps}</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
            <a href={telHref} className="btn btn--outline-dark">
              <Phone size={16} aria-hidden="true" />
              <span>{t.location.callCta}</span>
            </a>
            <a
              href={`https://wa.me/${whatsappDigits.startsWith('91') ? whatsappDigits : `91${whatsappDigits}`}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--outline-dark"
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>{t.footer.whatsappCta}</span>
            </a>
          </div>
        </div>

        <div className="location-folio__map" ref={mapWrapRef}>
          {showMap && (
            <iframe
              title="Shri Dau Dada Guest House Location Map"
              src={mapsEmbed}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          )}
        </div>
      </div>
    </section>
  );
};
