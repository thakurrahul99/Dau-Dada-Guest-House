/**
 * Central Brand & Temporary Visual Asset Configuration
 * ----------------------------------------------------------------------------
 * 1. Brand logos can be replaced here or overridden live in Admin -> Property Settings.
 * 2. Temporary architectural visuals in /temp-visuals/ are used ONLY until official
 *    property photographs are uploaded via Admin -> Gallery / Rooms. Replacing them
 *    requires zero layout changes.
 */
export interface BrandAssetConfig {
  logoLightSvg: string;
  logoDarkSvg: string;
  logoLightPng: string;
  logoDarkPng: string;
  logoNavPng: string;
  emblemSvg: string;
  emblemPng: string;
  faviconSvg: string;
}

export const defaultBrandAssets: BrandAssetConfig = {
  logoLightSvg: '/brand/logo-light.svg',
  logoDarkSvg: '/brand/logo-dark.svg',
  logoLightPng: '/brand/logo-light.png',
  logoDarkPng: '/brand/logo-dark.png',
  logoNavPng: '/brand/golden-peacock-wordmark.png',
  emblemSvg: '/brand/emblem.svg',
  emblemPng: '/brand/golden-peacock-emblem.png',
  faviconSvg: '/brand/favicon.svg',
};

export interface TemporaryVisualSlide {
  id: string;
  webpSrc: string;
  fallbackSrc: string;
  title: { en: string; hi: string };
}

export const temporaryHospitalityVisuals = {
  heroDesktop: {
    avif: '/temp-visuals/hero-desktop.avif',
    webp: '/temp-visuals/hero-desktop.webp',
    fallback: '/temp-visuals/hero-desktop.jpg',
  },
  heroMobile: {
    avif: '/temp-visuals/hero-mobile.avif',
    webp: '/temp-visuals/hero-mobile.webp',
    fallback: '/temp-visuals/hero-mobile.jpg',
  },
  suiteInterior: {
    webp: '/temp-visuals/suite-interior.webp',
    fallback: '/temp-visuals/suite-interior.jpg',
  },
  courtyardDawn: {
    webp: '/temp-visuals/courtyard-dawn.webp',
    fallback: '/temp-visuals/courtyard-dawn.jpg',
  },
  slideshowSlides: [
    {
      id: 'temp-suite',
      webpSrc: '/temp-visuals/suite-interior.webp',
      fallbackSrc: '/temp-visuals/suite-interior.jpg',
      title: {
        en: 'Guest Suite Interior',
        hi: 'अतिथि कक्ष आंतरिक दृश्य',
      },
    },
    {
      id: 'temp-verandah',
      webpSrc: '/temp-visuals/courtyard-dawn.webp',
      fallbackSrc: '/temp-visuals/courtyard-dawn.jpg',
      title: {
        en: 'Morning Verandah',
        hi: 'प्रातःकालीन बरामदा',
      },
    },
  ] satisfies TemporaryVisualSlide[],
};
