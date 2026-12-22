/**
 * Central Brand Asset Configuration
 * ----------------------------------------------------------------------------
 * Replace these paths (or configure custom logo URLs in the Owner Admin
 * Property Settings) when official photographs or a supplied logo file arrive.
 * Layouts automatically respect these asset references without structural edits.
 */
export interface BrandAssetConfig {
  logoLightSvg: string;
  logoDarkSvg: string;
  logoLightPng: string;
  logoDarkPng: string;
  emblemSvg: string;
  emblemPng: string;
  faviconSvg: string;
}

export const defaultBrandAssets: BrandAssetConfig = {
  logoLightSvg: '/brand/logo-light.svg',
  logoDarkSvg: '/brand/logo-dark.svg',
  logoLightPng: '/brand/logo-light.png',
  logoDarkPng: '/brand/logo-dark.png',
  emblemSvg: '/brand/emblem.svg',
  emblemPng: '/brand/emblem.png',
  faviconSvg: '/brand/favicon.svg',
};
