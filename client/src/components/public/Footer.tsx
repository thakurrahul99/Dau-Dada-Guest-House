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
  const darkLogo = settings?.logoOverrides?.darkUrl || defaultBrandAssets.logoDarkSvg;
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
  const hasSocial = Boolean(social?.instagram || social?.facebook || social?.youtube);

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <img
            src={darkLogo}
            alt={name}
            className="site-footer__logo"
            width={230}
            height={53}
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
              {social?.instagram && (
                <a href={social.instagram} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              )}
              {social?.facebook && (
                <a href={social.facebook} target="_blank" rel="noopener noreferrer">
                  Facebook
                </a>
              )}
              {social?.youtube && (
                <a href={social.youtube} target="_blank" rel="noopener noreferrer">
                  YouTube
                </a>
              )}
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
