import React from 'react';
import { ExternalLink, Quote } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import type { GuestReviewItem } from '../../types/site';
import './GuestWordsSection.css';

interface GuestWordsSectionProps {
  reviews?: GuestReviewItem[];
  googleReviewsUrl?: string;
}

export const GuestWordsSection: React.FC<GuestWordsSectionProps> = ({
  reviews = [],
  googleReviewsUrl = '',
}) => {
  const { lang } = useLanguage();
  const published = reviews.filter(
    (r) => r.isPublished && r.guestName.trim() && (r.quote.en.trim() || r.quote.hi.trim())
  );

  // Remain completely hidden until real, owner-entered reviews exist
  if (published.length === 0) return null;

  return (
    <section id="guest-words" className="section section--cream guest-words-section">
      <div className="container">
        <div className="section-header section-header--split">
          <div>
            <span className="section-eyebrow">
              {lang === 'hi' ? 'अतिथि अनुभव' : 'Guest Words'}
            </span>
            <h2 className="section-title">
              {lang === 'hi' ? 'हमारे अतिथियों के शब्द' : 'Words from Our Guests'}
            </h2>
          </div>
          {googleReviewsUrl && (
            <a
              href={googleReviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--outline-dark btn--sm"
            >
              <span>{lang === 'hi' ? 'Google समीक्षाएँ देखें' : 'View Google Reviews'}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="guest-words-grid">
          {published.map((item, idx) => (
            <blockquote key={`${item.guestName}-${idx}`} className="guest-word-card">
              <Quote size={18} className="guest-word-card__icon" aria-hidden="true" />
              <p className="guest-word-card__quote">{pickLang(item.quote, lang)}</p>
              <footer className="guest-word-card__meta">
                <strong>{item.guestName}</strong>
                {item.stayDate && <span>{item.stayDate}</span>}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
};
