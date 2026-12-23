import React, { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pickLang } from '../../i18n/translations';
import type { PublicSiteData } from '../../types/site';

interface SeoHeadProps {
  data: PublicSiteData;
  heroImageUrl?: string;
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export const SeoHead: React.FC<SeoHeadProps> = ({ data, heroImageUrl }) => {
  const { lang } = useLanguage();

  useEffect(() => {
    const siteBase = (
      (import.meta.env.VITE_SITE_URL as string | undefined) || window.location.origin
    ).replace(/\/$/, '');
    const canonicalUrl = `${siteBase}/`;

    const name = pickLang(
      data.settings?.guestHouseName,
      lang,
      lang === 'hi' ? 'श्री दाऊ दादा गेस्ट हाउस' : 'Shri Dau Dada Guest House'
    );
    const address = pickLang(
      data.settings?.address,
      lang,
      'Dau Dada Guest House, Anyor (Govardhan), Mathura'
    );
    const tagline = pickLang(
      data.content?.tagline,
      lang,
      lang === 'hi' ? 'भक्ति की भूमि, सुकून का ठिकाना।' : 'Stay in the Divine Land of Govardhan.'
    );
    const subtitle = pickLang(
      data.content?.heroSubtitle,
      lang,
      lang === 'hi'
        ? 'गोवर्धन परिक्रमा मार्ग, आन्यौर में शांत, स्वच्छ और परिवार-अनुकूल आतिथ्य।'
        : 'Peaceful family-friendly AC & Non-AC rooms on Govardhan Parikrama Marg, Anyor, Mathura.'
    );

    const pageTitle =
      lang === 'hi'
        ? `${name} | गोवर्धन परिक्रमा मार्ग, आन्यौर, ब्रज भूमि`
        : `${name} | Govardhan Parikrama Marg, Anyor, Braj Bhoomi`;
    const metaDesc = `${address}. ${tagline} ${subtitle}`.slice(0, 160);
    const ogImage = heroImageUrl?.startsWith('http')
      ? heroImageUrl
      : `${siteBase}${heroImageUrl || '/temp-visuals/hero-desktop.jpg'}`;

    document.title = pageTitle;
    setMetaTag('name', 'description', metaDesc);
    setMetaTag('property', 'og:title', `${name} — ${tagline}`);
    setMetaTag('property', 'og:description', metaDesc);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', ogImage);
    setMetaTag('property', 'og:locale', lang === 'hi' ? 'hi_IN' : 'en_IN');
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', pageTitle);
    setMetaTag('name', 'twitter:description', metaDesc);
    setMetaTag('name', 'twitter:image', ogImage);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const telephone = (data.settings?.contactNumber || data.settings?.whatsappNumber || '+91 9997544294').replace(
      /\s+/g,
      '-'
    );
    const sameAs = [
      data.settings?.socialLinks?.instagram?.trim(),
      data.settings?.socialLinks?.facebook?.trim(),
      data.settings?.socialLinks?.telegram?.trim(),
    ].filter((url): url is string => Boolean(url));

    const lodgingEntity: Record<string, unknown> = {
      '@type': 'LodgingBusiness',
      '@id': `${canonicalUrl}#lodging`,
      name,
      url: canonicalUrl,
      image: ogImage,
      description: metaDesc,
      address: {
        '@type': 'PostalAddress',
        streetAddress: address,
        addressLocality: 'Mathura',
        addressRegion: 'Uttar Pradesh',
        addressCountry: 'IN',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 27.4731875,
        longitude: 77.4504375,
      },
      hasMap:
        data.settings?.mapsDirectionsUrl ||
        'https://www.google.com/maps/dir/?api=1&destination=27.4731875,77.4504375',
      telephone,
      priceRange: data.settings?.indicativePriceRange || '₹1,200 - ₹1,500',
      ...(sameAs.length > 0 ? { sameAs } : {}),
      amenityFeature: data.facilities.map((fac) => ({
        '@type': 'LocationFeatureSpecification',
        name: pickLang(fac.title, lang),
        value: true,
      })),
    };

    const validFaqs = (data.faqs || []).filter(
      (f) => pickLang(f.question, lang).trim() && pickLang(f.answer, lang).trim()
    );
    const graph: Array<Record<string, unknown>> = [lodgingEntity];
    if (validFaqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: validFaqs.map((f) => ({
          '@type': 'Question',
          name: pickLang(f.question, lang),
          acceptedAnswer: {
            '@type': 'Answer',
            text: pickLang(f.answer, lang),
          },
        })),
      });
    }

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': graph,
    };

    let script = document.getElementById('seo-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'seo-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(jsonLd);
  }, [data, heroImageUrl, lang]);

  return null;
};