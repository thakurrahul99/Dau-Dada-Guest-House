import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { defaultBrandAssets } from '../config/brandAssets';

export const NotFoundPage: React.FC = () => {
  const { t } = useLanguage();

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem',
        backgroundColor: 'var(--color-ivory)',
      }}
    >
      <div
        style={{
          maxWidth: '34rem',
          textAlign: 'center',
          display: 'grid',
          gap: '1rem',
          justifyItems: 'center',
        }}
      >
        <img
          src={defaultBrandAssets.emblemSvg}
          alt="Shri Dau Dada Guest House"
          style={{ width: '56px', height: '56px' }}
        />
        <span className="section-eyebrow" style={{ marginBottom: 0 }}>
          {t.notFound.eyebrow}
        </span>
        <h1 style={{ fontSize: 'var(--text-2xl)' }}>{t.notFound.title}</h1>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-base)' }}>
          {t.notFound.subtitle}
        </p>
        <Link to="/" className="btn btn--primary" style={{ marginTop: '0.5rem' }}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{t.notFound.backHome}</span>
        </Link>
      </div>
    </main>
  );
};
