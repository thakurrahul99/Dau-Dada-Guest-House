import React, { useState } from 'react';
import { defaultBrandAssets } from '../../config/brandAssets';

interface EditorialMediaProps {
  src?: string;
  alt: string;
  isPlaceholder?: boolean;
  fallbackVisualSrc?: string;
  fallbackWebpSrc?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

/**
 * Renders an uploaded property photograph with graceful fallback to an unlabelled
 * architectural visual or clean sandstone emblem matte if missing or broken.
 */
export const EditorialMedia: React.FC<EditorialMediaProps> = ({
  src,
  alt,
  isPlaceholder = false,
  fallbackVisualSrc,
  fallbackWebpSrc,
  className = '',
  loading = 'lazy',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (src && !isPlaceholder && !imgFailed) {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={() => setImgFailed(true)}
        className={className}
      />
    );
  }

  if (fallbackVisualSrc) {
    return fallbackWebpSrc ? (
      <picture style={{ display: 'block', width: '100%', height: '100%' }}>
        <source srcSet={fallbackWebpSrc} type="image/webp" />
        <img
          src={fallbackVisualSrc}
          alt={alt}
          loading={loading}
          decoding="async"
          className={className}
        />
      </picture>
    ) : (
      <img
        src={fallbackVisualSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        className={className}
      />
    );
  }

  return (
    <div className={`editorial-photo-pending ${className}`} role="img" aria-label={alt}>
      <img
        src={defaultBrandAssets.emblemSvg}
        alt=""
        aria-hidden="true"
        className="editorial-photo-pending__crest"
      />
    </div>
  );
};
