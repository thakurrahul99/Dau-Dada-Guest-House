import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import type { FaqItem } from '../../types/site';
import './FaqSection.css';

interface FaqSectionProps {
  faqs?: FaqItem[];
}

export const FaqSection: React.FC<FaqSectionProps> = ({ faqs = [] }) => {
  const { lang, t } = useLanguage();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const visibleFaqs = faqs.filter(
    (item) => pickLang(item.question, lang).trim() && pickLang(item.answer, lang).trim()
  );

  if (visibleFaqs.length === 0) return null;

  return (
    <section id="faq" className="section section--cream faq-section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">{t.faq.eyebrow}</span>
          <h2 className="section-title">{t.faq.title}</h2>
          <p className="section-subtitle">{t.faq.subtitle}</p>
        </div>

        <div className="faq-list">
          {visibleFaqs.map((item, idx) => {
            const isOpen = openIdx === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div key={idx} className="faq-item">
                <button
                  type="button"
                  className="faq-item__trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                >
                  <span>{pickLang(item.question, lang)}</span>
                  <ChevronDown size={19} className="faq-item__icon" aria-hidden="true" />
                </button>
                <div
                  id={panelId}
                  className={`faq-item__panel ${isOpen ? 'faq-item__panel--open' : ''}`}
                  aria-hidden={!isOpen}
                >
                  <p>{pickLang(item.answer, lang)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};