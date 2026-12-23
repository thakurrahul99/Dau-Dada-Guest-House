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
              src={defaultBrandAssets.logoNavPng}
              alt="Shri Dau Dada Guest House"
              style={{ height: '42px', width: 'auto' }}
            />
          </Link>
          <button type="button" className="lang-toggle" onClick={toggleLang}>
            <Globe size={14} aria-hidden="true" />
            <span>{lang === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>
        </div>
      </header>

      <main className="container section" style={{ maxWidth: '52rem' }}>
        <Link to="/" className="btn btn--outline-dark btn--sm" style={{ marginBottom: '1.5rem' }}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{lang === 'hi' ? 'मुख्य पृष्ठ पर लौटें' : 'Back to Home'}</span>
        </Link>

        <div style={{ display: 'grid', gap: '1.35rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'var(--color-yamuna)',
              fontWeight: 700,
              fontSize: 'var(--text-xs)',
              textTransform: 'uppercase',
              letterSpacing: '0.14em',
            }}
          >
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
                प्रारंभिक बुकिंग पूछताछ के समय केवल बुकिंग प्रबंधन हेतु आवश्यक न्यूनतम जानकारी ही ली जाती है;
                कोई पहचान पत्र शुरुआत में नहीं मांगा जाता।
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>1. हम कौन-सी जानकारी एकत्र करते हैं</h2>
              <p>
                पूछताछ फ़ॉर्म में हम आपका नाम, मोबाइल नंबर, चेक-इन एवं चेक-आउट तिथियाँ, कक्ष श्रेणी (AC / Non-AC),
                कक्षों की संख्या, अतिथियों की संख्या तथा विशेष अनुरोध सहेजते हैं।
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>2. बुकिंग कन्फर्म होने के बाद पहचान पत्र सत्यापन</h2>
              <p>
                बुकिंग कन्फर्म होने के बाद गेस्ट हाउस आपको एक बार उपयोग होने वाला सुरक्षित पहचान पत्र अपलोड लिंक
                (48 घंटे तक मान्य) भेजता है। हम केवल मतदाता पहचान पत्र (Voter ID), ड्राइविंग लाइसेंस या पासपोर्ट
                स्वीकार करते हैं। <strong>आधार कार्ड अपलोड न करें</strong> — यदि आपके पास केवल आधार कार्ड है, तो
                कृपया चेक-इन के समय सीधे दिखाएँ।
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>3. सुरक्षा, पहुँच और स्वतः विलोपन (Auto-Deletion)</h2>
              <p>
                अपलोड किए गए पहचान पत्र निजी सुरक्षित संग्रहण में रखे जाते हैं, किसी सार्वजनिक लिंक से उपलब्ध नहीं होते,
                और इन्हें केवल गेस्ट हाउस के <strong>स्वामी (Owner)</strong> देख सकते हैं (हर बार देखने या हटाने का लॉग रखा जाता है)।
                चेक-आउट के बाद निर्धारित अवधि (डिफ़ॉल्ट 30 दिन) पूर्ण होने पर, या बुकिंग रद्द होने पर तुरंत, सभी दस्तावेज़
                स्थायी रूप से हटा दिए जाते हैं।
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>4. सहमति एवं संपर्क</h2>
              <p>
                पहचान पत्र हटाने का अनुरोध करने या गोपनीयता संबंधी किसी प्रश्न के लिए आप +91 9997544294 पर कॉल या
                व्हाट्सऐप कर सकते हैं।
              </p>
            </>
          ) : (
            <>
              <p>
                Shri Dau Dada Guest House (Anyor, Govardhan, Mathura) respects your privacy. During
                initial booking enquiry, we collect only basic stay details and never ask for ID
                documents upfront.
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>1. Information We Collect</h2>
              <p>
                When you submit a booking enquiry, we store your full name, mobile number, check-in
                and check-out dates, room category (AC / Non-AC), number of rooms, number of guests,
                and optional special requests.
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>2. Post-Confirmation Guest ID Upload</h2>
              <p>
                Only after your booking is confirmed, our team may share a single-use, 48-hour
                encrypted upload link. We accept only <strong>Voter ID</strong>,{' '}
                <strong>Driving Licence</strong>, or <strong>Passport</strong>.{' '}
                <strong>Please do not upload Aadhaar.</strong> If Aadhaar is your only ID, show it at
                check-in.
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>3. Storage, Access &amp; Retention</h2>
              <p>
                Uploaded ID images are stripped of EXIF metadata, stored in private authenticated
                storage with no public URLs, and accessible only to the guest house{' '}
                <strong>Owner</strong> (every view or deletion is logged). Files are automatically
                deleted a configured number of days after check-out (default 30 days), or
                immediately upon booking cancellation or owner deletion.
              </p>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>4. Your Rights &amp; Contact</h2>
              <p>
                To request immediate deletion of your uploaded ID documents or ask any privacy
                question, contact us at +91 9997544294.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
