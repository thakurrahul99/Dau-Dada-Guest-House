import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import type { YatraGuide } from '../../types/site';
import './YatraGuideSection.css';

interface YatraGuideSectionProps {
  guide?: YatraGuide | null;
}

export const YatraGuideSection: React.FC<YatraGuideSectionProps> = ({ guide }) => {
  const { lang, t } = useLanguage();

  if (!guide) return null;

  const tips = pickLang(guide.parikramaTips, lang).trim();
  const timings = (guide.darshanTimings || []).filter(
    (item) => pickLang(item.templeName, lang).trim() && pickLang(item.timingText, lang).trim()
  );
  const festivals = (guide.festivals || []).filter(
    (item) => pickLang(item.name, lang).trim() || pickLang(item.note, lang).trim()
  );

  if (!tips && timings.length === 0 && festivals.length === 0) return null;

  return (
    <section id="yatra-guide" className="section section--ivory yatra-section">
      <div className="container">
        <div className="section-header section-header--split">
          <div>
            <span className="section-eyebrow">{t.yatraGuide.eyebrow}</span>
            <h2 className="section-title">{t.yatraGuide.title}</h2>
          </div>
          <p className="section-subtitle">{t.yatraGuide.subtitle}</p>
        </div>

        <div className="yatra-blocks">
          {tips && (
            <article className="yatra-block">
              <h3 className="yatra-block__title">{t.yatraGuide.parikramaHeading}</h3>
              <p className="yatra-block__copy">{tips}</p>
            </article>
          )}

          {(timings.length > 0 || festivals.length > 0) && (
            <div className={`yatra-blocks ${timings.length > 0 && festivals.length > 0 ? 'yatra-blocks--split' : ''}`}>
              {timings.length > 0 && (
                <article className="yatra-block">
                  <div className="yatra-block__head">
                    <h3 className="yatra-block__title">{t.yatraGuide.darshanHeading}</h3>
                    {guide.darshanLastVerified && (
                      <span className="yatra-block__verified">
                        {t.yatraGuide.lastVerified} {guide.darshanLastVerified}
                      </span>
                    )}
                  </div>
                  <ul className="yatra-list">
                    {timings.map((row, idx) => (
                      <li key={idx} className="yatra-list__row">
                        <span className="yatra-list__name">{pickLang(row.templeName, lang)}</span>
                        <span className="yatra-list__val">{pickLang(row.timingText, lang)}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              )}

              {festivals.length > 0 && (
                <article className="yatra-block">
                  <h3 className="yatra-block__title">{t.yatraGuide.festivalsHeading}</h3>
                  <ul className="yatra-list">
                    {festivals.map((fest, idx) => (
                      <li key={idx} className="yatra-list__row">
                        <span className="yatra-list__name">{pickLang(fest.name, lang)}</span>
                        {pickLang(fest.note, lang) && (
                          <span className="yatra-list__val">{pickLang(fest.note, lang)}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </article>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};