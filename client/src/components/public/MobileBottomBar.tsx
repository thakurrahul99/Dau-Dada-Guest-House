import React from 'react';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { PropertySettings } from '../../types/site';
import './MobileBottomBar.css';

interface MobileBottomBarProps {
  settings: PropertySettings | null;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({ settings }) => {
  const { t } = useLanguage();
  const phone = settings?.contactNumber || settings?.whatsappNumber || '+91 9997544294';
  const telHref = `tel:${phone.replace(/[^\d+]/g, '')}`;
  const whatsapp = settings?.whatsappNumber || '+91 9997544294';
  const waDigits = whatsapp.replace(/[^\d]/g, '');
  const waHref = `https://wa.me/${waDigits.startsWith('91') ? waDigits : `91${waDigits}`}`;
  const mapsDirections =
    settings?.mapsDirectionsUrl ||
    'https://www.google.com/maps/dir/?api=1&destination=27.4731875,77.4504375';

  return (
    <nav className="mobile-sticky-bar" aria-label="Quick Contact Actions">
      <a href={telHref} className="mobile-sticky-bar__item">
        <Phone size={16} aria-hidden="true" />
        <span>{t.mobileBar.call}</span>
      </a>
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mobile-sticky-bar__item mobile-sticky-bar__item--wa"
      >
        <MessageCircle size={16} aria-hidden="true" />
        <span>{t.mobileBar.whatsapp}</span>
      </a>
      <a
        href={mapsDirections}
        target="_blank"
        rel="noopener noreferrer"
        className="mobile-sticky-bar__item"
      >
        <MapPin size={16} aria-hidden="true" />
        <span>{t.mobileBar.directions}</span>
      </a>
    </nav>
  );
};