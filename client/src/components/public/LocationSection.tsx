import React from 'react';
import { ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { useReveal } from '../../hooks/useReveal';
import type { PropertySettings, SiteContent } from '../../types/site';
import './LocationSection.css';

interface LocationSectionProps {
  settings: PropertySettings | null;
  content: SiteContent | null;
}

export const LocationSection: React.FC<LocationSectionProps> = ({ settings, content }) => {
  const { lang, t } = useLanguage();
  const { ref, visible } = useReveal<HTMLElement>();

  const address = pickLang(settings?.address, lang, t.location.parikramaNote);
  const contactDesc = pickLang(content?.contactDescription, lang);
  const whatsapp = settings?.whatsappNumber || '+91 9997544294';
  const whatsappDigits = whatsapp.replace(/[^\d]/g, '');
  const mapsDirections =
    settings?.mapsDirectionsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Anyor+Govardhan+Parikrama+Marg+Uttar+Pradesh+India';
  const mapsEmbed =
    settings?.mapsEmbedUrl ||
    'https://maps.google.com/maps?q=Anyor%20Govardhan%20Parikrama%20Marg%20Uttar%20Pradesh&t=&z=14&ie=UTF8&iwloc=&output=embed';

  return (
    <section
      id="contact"
      ref={ref}
      className={`section section--cream location-section reveal ${visible ? 'is-visible' : ''}`}
    >
      <div className="container location-grid">
        <div className="location-info">
          <span className="section-eyebrow">{t.location.eyebrow}</span>
          <h2 className="section-title">{t.location.title}</h2>
          {contactDesc && <p className="location-info__desc">{contactDesc}</p>}

          <div className="location-cards">
            <div className="location-detail-card">
              <div className="location-detail-card__icon">
                <MapPin size={20} aria-hidden="true" />
              </div>
              <div>
                <h3 className="location-detail-card__label">{t.location.addressLabel}</h3>
                <p className="location-detail-card__value">{address}</p>
              </div>
            </div>

            <div className="location-detail-card">
              <div className="location-detail-card__icon">
                <Phone size={20} aria-hidden="true" />
              </div>
              <div>
                <h3 className="location-detail-card__label">{t.location.whatsappLabel}</h3>
                <p className="location-detail-card__value">{whatsapp}</p>
              </div>
            </div>
          </div>

          <div className="location-actions">
            <a
              href={mapsDirections}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary"
            >
              <span>{t.location.openMaps}</span>
              <ExternalLink size={16} aria-hidden="true" />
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

        <div className="location-map-frame">
          <iframe
            title="Shri Dau Dada Guest House Location Map"
            src={mapsEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
};
