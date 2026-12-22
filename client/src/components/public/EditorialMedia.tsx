import React from 'react';
import { defaultBrandAssets } from '../../config/brandAssets';
import { useLanguage } from '../../context/LanguageContext';

interface EditorialMediaProps {
  src?: string;
  alt: string;
  isPlaceholder?: boolean;
  className?: string;
  loading?: 'lazy' | 'eager';
  pendingCaption?: string;
}

/**
 * Renders an authentic uploaded photograph cleanly, or a refined sandstone
 * architectural matte frame when a real property photograph is still pending.
 */
export const EditorialMedia: React.FC<EditorialMediaProps> = ({
  src,
  alt,
  isPlaceholder = false,
  className = '',
  loading = 'lazy',
  pendingCaption,
}) => {
  const { lang } = useLanguage();

  if (!src || isPlaceholder) {
    const label =
      pendingCaption ||
      (lang === 'hi'
        ? 'वास्तविक फ़ोटो शीघ्र उपलब्ध होगी'
        : 'Official Photograph Pending Upload');

    return (
      <div className={`editorial-photo-pending ${className}`} role="img" aria-label={alt}>
        <img
          src={defaultBrandAssets.emblemSvg}
          alt=""
          aria-hidden="true"
          className="editorial-photo-pending__crest"
        />
        <span className="editorial-photo-pending__label">{label}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      className={className}
    />
  );
};
