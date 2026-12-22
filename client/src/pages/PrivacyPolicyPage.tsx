import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Globe, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { defaultBrandAssets } from '../config/brandAssets';

export const PrivacyPolicyPage: React.FC = () => {
  const { lang, toggleLang } = useLanguage();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      lang === 'hi'
        ? 'गोपनीयता नीति | श्री दाऊ दादा गेस्ट हाउस'
        : 'Privacy Policy | Shri Dau Dada Guest House';
  }, [lang]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-chandan)', color: 'var(--color-ink)' }}>
      <header
        style={{
          background: 'var(--color-neelambar)',
          color: 'var(--color-on-dark)',
          paddingBlock: '1rem',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}
        >
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
            <img
              src={defaultBrandAssets.logoDarkSvg}
              alt="Shri Dau Dada Guest House"
              style={{ height: '38px', width: 'auto' }}
            />
          </Link>
          <button
            type="button"
            className="lang-toggle"
            onClick={toggleLang}
          >
            <Globe size={14} aria-hidden="true" />
            <span>{lang === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>
        </div>
      </header>

      <main className="container section" style={{ maxWidth: '52rem' }}>
        <Link
          to="/"
          className="btn btn--outline-dark btn--sm"
          style={{ marginBottom: '1.5rem' }}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{lang === 'hi' ? 'मुख्य पृष्ठ पर लौटें' : 'Back to Home'}</span>
        </Link>

        <div style={{ display: 'grid', gap: '1.35rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-yamuna)', fontWeight: 700, fontSize: 'var(--text-xs)', textTransform: 'uppercase', letterSpacing: '0.14em' }}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>{lang === 'hi' ? 'गोपनीयता एवं डेटा सुरक्षा' : 'Guest Privacy & Data Care'}</span>
          </div>

          <h1 style={{ fontSize: 'var(--text-3xl)' }}>
            {lang === 'hi'
              ? 'गोपनीयता नीति — श्री दाऊ दादा गेस्ट हाउस'
              : 'Privacy Policy — Shri Dau Dada Guest House'}
          </h1>

          {lang === 'hi' ? (
            <>
              <p>
                श्री दाऊ दादा गेस्ट हाउस (आन्यौर, गोवर्धन, मथुरा) आपकी गोपनीयता का सम्मान करता है।
                हमारी वेबसाइट केवल आपकी बुकिंग पूछताछ को प्रबंधित करने के लिए आवश्यक न्यूनतम जानकारी एकत्र करती है।
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>1. हम कौन-सी जानकारी एकत्र करते हैं</h2>
              <p>
                जब आप बुकिंग पूछताछ फ़ॉर्म भरते हैं, तो हम आपका नाम, मोबाइल नंबर, चेक-इन एवं चेक-आउट तिथियाँ,
                कक्ष श्रेणी (AC / Non-AC), कक्षों की संख्या, अतिथियों की संख्या तथा आपके द्वारा लिखा गया विशेष अनुरोध सहेजते हैं।
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>2. जानकारी का उपयोग</h2>
              <p>
                इस जानकारी का उपयोग केवल कक्ष उपलब्धता जांचने, व्हाट्सऐप या फ़ोन कॉल द्वारा आपसे संपर्क करने और आपकी बुकिंग की पुष्टि करने के लिए किया जाता है।
                हम आपका व्यक्तिगत डेटा किसी तृतीय-पक्ष विपणन या विज्ञापन कंपनी को न तो बेचते हैं और न ही साझा करते हैं।
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>3. पहचान दस्तावेज़ और सुरक्षित उपयोग</h2>
              <p>
                पूछताछ फ़ॉर्म में प्रत्येक अतिथि के लिए एक पहचान पत्र की तस्वीर देना आवश्यक है। कृपया मास्क्ड आधार
                (पहले 8 अंक छिपाकर), पासपोर्ट या सरकारी राष्ट्रीय पहचान पत्र दें। तस्वीरें निजी रूप से संग्रहित होती हैं
                और केवल अधिकृत गेस्ट हाउस प्रबंधन उन्हें देख सकता है। ये तस्वीरें व्हाट्सऐप संदेश के साथ नहीं भेजी जातीं;
                संदेश में केवल पूछताछ संदर्भ संख्या होती है।
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>4. डेटा सुरक्षा और हटाना</h2>
              <p>
                आपका विवरण सुरक्षित सर्वर पर केवल गेस्ट हाउस प्रबंधन के उपयोग के लिए सहेजा जाता है।
                पहचान तस्वीरें चेक-आउट के 30 दिन बाद अपने-आप हटा दी जाती हैं। अधूरी पूछताछ की तस्वीरें 24 घंटे में हटाई जाती हैं।
                यदि आप अपनी पूछताछ का रिकॉर्ड हटाना या सुधारना चाहते हैं, तो कृपया +91 9997544294 पर फ़ोन या व्हाट्सऐप के माध्यम से संपर्क करें।
              </p>
            </>
          ) : (
            <>
              <p>
                Shri Dau Dada Guest House (Anyor, Govardhan, Mathura) respects your privacy.
                We collect only the minimum information required to respond to your room booking enquiries.
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>1. Information We Collect</h2>
              <p>
                When you submit the booking enquiry form, we record your Full Name, Mobile Number,
                Check-in and Check-out dates, Room Category (AC / Non-AC), Number of Rooms, Number
                of Guests, and any optional Special Requests you provide.
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>2. How We Use Your Details</h2>
              <p>
                Your enquiry details are used strictly by our guest house desk to verify room
                availability, reply via WhatsApp or phone, and coordinate your stay. We do not sell,
                rent, or share guest contact details with third-party marketers or advertisers.
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>3. Identity Documents & Secure Use</h2>
              <p>
                The enquiry form requires one identity image for each guest. Please use a masked Aadhaar
                (hide the first 8 digits), passport, or official national ID. Images are stored privately
                and are visible only to authorized guest house management. They are not attached to the
                WhatsApp message; it contains only an enquiry reference.
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>4. Data Storage & Removal Requests</h2>
              <p>
                Enquiry records are stored securely on our backend database and accessible only to
                authorized guest house management. Identity images are automatically deleted 30 days
                after check-out; images from enquiries that are not submitted are deleted within 24 hours.
                To update or request deletion of your enquiry details, please call or message us on
                WhatsApp at +91 9997544294.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
};