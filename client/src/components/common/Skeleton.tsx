import React from 'react';
import './Skeleton.css';

export const PublicPageSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Loading guest house information">
    <section className="skeleton-section">
      <div className="container">
        <div className="skeleton-box skeleton-media" />
      </div>
    </section>

    <section className="skeleton-section">
      <div className="container skeleton-grid skeleton-grid--2">
        <div className="skeleton-box skeleton-media" />
        <div style={{ display: 'grid', gap: '0.9rem', alignContent: 'center' }}>
          <span className="skeleton-line skeleton-line--short" />
          <span className="skeleton-line skeleton-line--title" />
          <span className="skeleton-line skeleton-line--medium" />
          <span className="skeleton-line" />
          <span className="skeleton-line skeleton-line--medium" />
        </div>
      </div>
    </section>

    <section className="skeleton-section">
      <div className="container">
        <span className="skeleton-line skeleton-line--title" />
        <div className="skeleton-grid skeleton-grid--2">
          <div className="skeleton-card">
            <span className="skeleton-box skeleton-media" />
            <span className="skeleton-line skeleton-line--short" />
            <span className="skeleton-line" />
          </div>
          <div className="skeleton-card">
            <span className="skeleton-box skeleton-media" />
            <span className="skeleton-line skeleton-line--short" />
            <span className="skeleton-line" />
          </div>
        </div>
      </div>
    </section>
  </div>
);

export const AppRouteSkeleton: React.FC = () => (
  <div className="container" style={{ paddingBlock: '3rem' }} aria-busy="true">
    <div className="skeleton-admin-wrap">
      <span className="skeleton-line skeleton-line--title" />
      <span className="skeleton-line skeleton-line--medium" />
      <span className="skeleton-line" />
    </div>
  </div>
);

export const AdminPanelSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="skeleton-admin-wrap" aria-busy="true" aria-label="Loading panel content">
    <span className="skeleton-line skeleton-line--title" />
    {Array.from({ length: rows }).map((_, idx) => (
      <span key={idx} className="skeleton-line" />
    ))}
  </div>
);