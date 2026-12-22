import React, { useState } from 'react';
import { defaultBrandAssets } from '../../config/brandAssets';
import { getResponsiveImageProps } from '../../utils/imageUrl';

interface EditorialMediaProps {
  src?: string;
  alt: string;
  isPlaceholder?: boolean;
  fallbackVisualSrc?: string;
  fallbackWebpSrc?: string;
  illustrativeLabel?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

/**
 * Renders an uploaded property photograph (with Cloudinary f_auto,q_auto srcset)
 * or falls back cleanly to a clearly labelled illustrative architectural visual
 * or illustrated emblem arch placeholder until official photos are uploaded.
 */
export const EditorialMedia: React.FC<EditorialMediaProps> = ({
  src,
  alt,
  isPlaceholder = false,
  fallbackVisualSrc,
  fallbackWebpSrc,
  illustrativeLabel,
  className = '',
  loading = 'lazy',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (src && !isPlaceholder && !imgFailed) {
    const imgProps = getResponsiveImageProps(src);
    return (
      <img
        src={imgProps.src}
        srcSet={imgProps.srcSet}
        sizes={imgProps.sizes}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={() => setImgFailed(true)}
        className={className}
      />
    );
  }

  if (fallbackVisualSrc) {
    return (
      <div className="editorial-illustrative-wrap">
        {fallbackWebpSrc ? (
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
        )}
        {illustrativeLabel && (
          <span className="illustrative-badge">{illustrativeLabel}</span>
        )}
      </div>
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