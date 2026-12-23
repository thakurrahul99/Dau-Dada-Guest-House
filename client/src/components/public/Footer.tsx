import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Globe, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import { defaultBrandAssets } from '../../config/brandAssets';
import type { PropertySettings, SiteContent } from '../../types/site';
import './Footer.css';

interface FooterProps {
  settings: PropertySettings | null;
  content: SiteContent | null;
}

export const Footer: React.FC<FooterProps> = ({ settings, content }) => {
  const { lang, toggleLang, t } = useLanguage();
  const darkLogo = settings?.logoOverrides?.darkUrl || defaultBrandAssets.logoNavPng;
  const name = pickLang(
    settings?.guestHouseName,
    lang,
    lang === 'hi' ? 'श्री दाऊ दादा गेस्ट हाउस' : 'Shri Dau Dada Guest House'
  );
  const address = pickLang(settings?.address, lang, t.footer.spiritualLine);
  const note = pickLang(content?.footerNote, lang);
  const whatsapp = settings?.whatsappNumber || '+91 9997544294';
  const contactPhone = settings?.contactNumber || whatsapp;
  const telHref = `tel:${contactPhone.replace(/[^\d+]/g, '')}`;
  const digits = whatsapp.replace(/[^\d]/g, '');
  const waHref = `https://wa.me/${digits.startsWith('91') ? digits : `91${digits}`}`;
  const mapsDirections =
    settings?.mapsDirectionsUrl ||
    'https://www.google.com/maps/dir/?api=1&destination=27.4731875,77.4504375';

  const social = settings?.socialLinks;
  const instagramUrl = social?.instagram?.trim() || '';
  const facebookUrl = social?.facebook?.trim() || '';
  const telegramUrl = social?.telegram?.trim() || '';
  const hasSocial = Boolean(instagramUrl || facebookUrl || telegramUrl);

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <img
            src={darkLogo}
            alt={name}
            className="site-footer__logo"
            width={300}
            height={83}
            loading="lazy"
          />
          <p className="site-footer__note">{note}</p>
        </div>

        <div className="site-footer__col">
          <h3 className="site-footer__heading">{t.footer.quickLinks}</h3>
          <ul className="site-footer__links">
            <li><a href="#home">{t.nav.home}</a></li>
            <li><a href="#about">{t.nav.about}</a></li>
            <li><a href="#rooms">{t.nav.rooms}</a></li>
            <li><a href="#facilities">{t.nav.facilities}</a></li>
            <li><a href="#gallery">{t.nav.gallery}</a></li>
            <li><a href="#nearby">{t.nav.nearby}</a></li>
            <li><a href="#contact">{t.nav.contact}</a></li>
            <li><a href="#book">{t.nav.bookNow}</a></li>
            <li><Link to="/privacy-policy">{t.privacy.linkLabel}</Link></li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h3 className="site-footer__heading">{t.footer.contactHeading}</h3>
          <div className="site-footer__contact">
            <p className="site-footer__line">
              <MapPin size={16} aria-hidden="true" />
              <span>{address}</span>
            </p>
            <p className="site-footer__line">
              <ExternalLink size={16} aria-hidden="true" />
              <a href={mapsDirections} target="_blank" rel="noopener noreferrer">
                {t.location.openMaps}
              </a>
            </p>
            <p className="site-footer__line">
              <Phone size={16} aria-hidden="true" />
              <a href={telHref}>{contactPhone}</a>
            </p>
            <p className="site-footer__line">
              <MessageCircle size={16} aria-hidden="true" />
              <a href={waHref} target="_blank" rel="noopener noreferrer">
                {whatsapp}
              </a>
            </p>
          </div>

          <div className="site-footer__lang">
            <button type="button" className="lang-toggle" onClick={toggleLang}>
              <Globe size={15} aria-hidden="true" />
              <span>
                {t.footer.languageLabel}: {lang === 'en' ? 'English → हिन्दी' : 'हिन्दी → English'}
              </span>
            </button>
          </div>

          {hasSocial && (
            <div className="site-footer__social">
              <span className="site-footer__social-label">{t.footer.followUs}</span>
              <div className="site-footer__social-list">
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="site-footer__social-link"
                    aria-label={
                      lang === 'hi'
                        ? 'इंस्टाग्राम पर श्री दाऊ दादा गेस्ट हाउस'
                        : 'Shri Dau Dada Guest House on Instagram'
                    }
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>
                )}
                {facebookUrl && (
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="site-footer__social-link"
                    aria-label={
                      lang === 'hi'
                        ? 'फ़ेसबुक पर श्री दाऊ दादा गेस्ट हाउस'
                        : 'Shri Dau Dada Guest House on Facebook'
                    }
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                    </svg>
                  </a>
                )}
                {telegramUrl && (
                  <a
                    href={telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="site-footer__social-link"
                    aria-label={
                      lang === 'hi'
                        ? 'टेलीग्राम पर श्री दाऊ दादा गेस्ट हाउस'
                        : 'Shri Dau Dada Guest House on Telegram'
                    }
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                      <path d="M21.94 4.66a1.5 1.5 0 0 0-2-.41L2.9 11.02a1.25 1.25 0 0 0 .1 2.34l4.38 1.37 1.72 5.48a1 1 0 0 0 1.67.4l2.44-2.48 4.44 3.26a1.5 1.5 0 0 0 2.35-.93l2.22-14.43a1.5 1.5 0 0 0-.28-1.37ZM9.74 14.37l-.72 3.16-1.07-3.41 9.61-6.21-7.82 6.46Z" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="site-footer__bottom">
        <div className="container site-footer__bottom-inner">
          <p>
            © {new Date().getFullYear()} {name}. {t.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
};
