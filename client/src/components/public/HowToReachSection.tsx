import React from 'react';
import { Navigation } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import type { HowToReach } from '../../types/site';
import './HowToReachSection.css';

interface HowToReachSectionProps {
  howToReach?: HowToReach | null;
}

export const HowToReachSection: React.FC<HowToReachSectionProps> = ({ howToReach }) => {
  const { lang, t } = useLanguage();

  if (!howToReach) return null;

  const routes = [
    { key: 'mathura', label: t.howToReach.fromMathura, entry: howToReach.fromMathura },
    { key: 'delhi', label: t.howToReach.fromDelhi, entry: howToReach.fromDelhi },
    { key: 'agra', label: t.howToReach.fromAgra, entry: howToReach.fromAgra },
  ].filter(
    (r) => Boolean(r.entry?.distanceText?.trim()) || Boolean(pickLang(r.entry?.note, lang).trim())
  );

  if (routes.length === 0) return null;

  return (
    <section id="how-to-reach" className="section section--cream reach-section">
      <div className="container">
        <div className="section-header section-header--split">
          <div>
            <span className="section-eyebrow">{t.howToReach.eyebrow}</span>
            <h2 className="section-title">{t.howToReach.title}</h2>
          </div>
          <p className="section-subtitle">{t.howToReach.subtitle}</p>
        </div>

        <div className="reach-grid">
          {routes.map((route) => {
            const note = pickLang(route.entry?.note, lang).trim();
            return (
              <article key={route.key} className="reach-card">
                <h3 className="reach-card__title">{route.label}</h3>
                {route.entry?.distanceText && (
                  <p className="reach-card__distance">
                    <Navigation size={15} aria-hidden="true" />
                    <span>
                      {t.howToReach.distanceLabel} {route.entry.distanceText}
                    </span>
                  </p>
                )}
                {note && <p className="reach-card__note">{note}</p>}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};