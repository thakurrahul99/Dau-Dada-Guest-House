/**
 * Enhances Cloudinary delivery URLs with automatic format & quality optimization
 * (f_auto,q_auto) and responsive srcset breakpoints without mutating non-Cloudinary paths.
 */
const CLOUDINARY_UPLOAD_MARKER = '/image/upload/';

export function getResponsiveImageProps(
  src?: string,
  sizes = '(max-width: 767px) 100vw, (max-width: 1200px) 80vw, 1280px'
): { src: string; srcSet?: string; sizes?: string } {
  if (!src) return { src: '' };
  if (!src.includes('res.cloudinary.com') || !src.includes(CLOUDINARY_UPLOAD_MARKER)) {
    return { src };
  }

  const [prefix, rest] = src.split(CLOUDINARY_UPLOAD_MARKER);
  if (!rest) return { src };

  const cleanRest = rest.replace(/^f_auto,q_auto[^/]*\//, '');
  const widths = [480, 800, 1280, 1600];
  const srcSet = widths
    .map((w) => `${prefix}${CLOUDINARY_UPLOAD_MARKER}f_auto,q_auto,c_limit,w_${w}/${cleanRest} ${w}w`)
    .join(', ');

  return {
    src: `${prefix}${CLOUDINARY_UPLOAD_MARKER}f_auto,q_auto,c_limit,w_1280/${cleanRest}`,
    srcSet,
    sizes,
  };
}