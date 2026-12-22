import React, { useEffect, useState } from 'react';
import { Globe, Menu, Phone, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { defaultBrandAssets } from '../../config/brandAssets';
import type { PropertySettings } from '../../types/site';
import './Navbar.css';

interface NavbarProps {
  settings: PropertySettings | null;
}

export const Navbar: React.FC<NavbarProps> = ({ settings }) => {
  const { lang, toggleLang, t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 44);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const navLinks = [
    { href: '#home', label: t.nav.home },
    { href: '#about', label: t.nav.about },
    { href: '#rooms', label: t.nav.rooms },
    { href: '#facilities', label: t.nav.facilities },
    { href: '#gallery', label: t.nav.gallery },
    { href: '#contact', label: t.nav.contact },
  ];

  const phone = settings?.contactNumber || settings?.whatsappNumber || '+91 9997544294';
  const telHref = `tel:${phone.replace(/[^\d+]/g, '')}`;

  const darkLogo = settings?.logoOverrides?.darkUrl || defaultBrandAssets.logoDarkSvg;
  const logoSrc = darkLogo;

  return (
    <header className={`site-nav ${scrolled ? 'site-nav--scrolled' : ''}`}>
      <div className="container site-nav__inner">
        <a
          href="#home"
          className="site-nav__brand"
          aria-label="Shri Dau Dada Guest House Home"
          onClick={() => setMenuOpen(false)}
        >
          <img
            src={logoSrc}
            alt="Shri Dau Dada Guest House"
            className="site-nav__logo"
            width={220}
            height={50}
          />
        </a>

        <nav className="site-nav__desktop" aria-label="Primary Navigation">
          <ul className="site-nav__list">
            {navLinks.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="site-nav__link">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-nav__actions">
          <button
            type="button"
            className="lang-toggle"
            onClick={toggleLang}
            aria-label={t.nav.languageLabel}
            title={t.nav.languageLabel}
          >
            <Globe size={14} aria-hidden="true" />
            <span>{lang === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>

          <a href={telHref} className="btn btn--outline-light btn--sm site-nav__call">
            <Phone size={14} aria-hidden="true" />
            <span>{t.nav.callNow}</span>
          </a>

          <a href="#book" className="btn btn--gold btn--sm site-nav__cta">
            {t.nav.bookNow}
          </a>

          <button
            type="button"
            className="site-nav__hamburger"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <div
        id="mobile-nav-drawer"
        className={`mobile-drawer ${menuOpen ? 'mobile-drawer--open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <nav aria-label="Mobile Navigation" className="mobile-drawer__nav">
          <ul className="mobile-drawer__list">
            {navLinks.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="mobile-drawer__link"
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mobile-drawer__footer" style={{ display: 'grid', gap: '0.65rem' }}>
            <a
              href={telHref}
              className="btn btn--outline-light mobile-drawer__book"
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => setMenuOpen(false)}
            >
              <Phone size={16} aria-hidden="true" />
              <span>{t.nav.callNow} ({phone})</span>
            </a>
            <a
              href="#book"
              className="btn btn--primary mobile-drawer__book"
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => setMenuOpen(false)}
            >
              {t.nav.bookNow}
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
};
