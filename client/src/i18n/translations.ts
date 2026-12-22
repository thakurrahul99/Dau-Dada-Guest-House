export type Language = 'en' | 'hi';

export interface BilingualText {
  en: string;
  hi: string;
}

export function pickLang(text: BilingualText | undefined | null, lang: Language, fallback = ''): string {
  if (!text) return fallback;
  const val = lang === 'hi' ? text.hi || text.en : text.en || text.hi;
  return val || fallback;
}

export const uiStrings = {
  en: {
    nav: {
      home: 'Home',
      rooms: 'Rooms',
      facilities: 'Facilities',
      nearby: 'Nearby Temples',
      about: 'About',
      contact: 'Contact',
      bookNow: 'Book Now',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      languageLabel: 'Switch to Hindi',
    },
    hero: {
      eyebrow: 'Govardhan Parikrama Marg • Anyor, Braj Bhoomi',
      exploreRooms: 'Explore Rooms',
      bookStay: 'Book Your Stay',
      highlights: {
        acRooms: 'AC Rooms',
        nonAcRooms: 'Non-AC Rooms',
        location: 'Near Govardhan Parikrama',
        hospitality: 'Family-Friendly Stay',
      },
    },
    slideshow: {
      ariaLabel: 'Shri Dau Dada Guest House Visual Highlights',
    },
    notFound: {
      eyebrow: 'Page Not Found',
      title: 'This page could not be found',
      subtitle:
        'The link you followed may have moved or is unavailable. Return to Shri Dau Dada Guest House home.',
      backHome: 'Return to Home',
    },
    about: {
      eyebrow: 'Our Guest House',
      categoriesStatLabel: 'Room Categories',
      categoriesStatValue: 'AC & Non-AC',
      tariffStatLabel: 'Indicative Tariff Range',
      tariffStatValue: '₹1,200 – ₹1,500 / night',
      locationStatLabel: 'Location',
      locationStatValue: 'Govardhan Parikrama Marg, Anyor',
    },
    rooms: {
      eyebrow: 'Accommodation',
      title: 'Rooms for Peaceful Rest',
      subtitle:
        'Choose between AC and Non-AC rooms designed for families, pilgrims, and visitors in Braj Bhoomi.',
      perNight: 'per night',
      pricePending: '₹1,200 – ₹1,500 / night (confirmed on enquiry)',
      available: 'Available',
      limited: 'Limited Availability',
      unavailable: 'Currently Unavailable',
      maintenance: 'Under Maintenance',
      availabilityPending: 'Availability confirmed directly on enquiry',
      bookCategory: 'Enquire for This Room',
      capacityNote:
        'Individual rooms are allotted by the guest house upon confirmation.',
    },
    facilities: {
      eyebrow: 'Amenities',
      title: 'Guest House Facilities',
      subtitle: 'Essential comforts provided for a serene and convenient stay in Anyor.',
    },
    nearby: {
      eyebrow: 'Sacred Surroundings',
      title: 'Nearby Temples & Spiritual Places',
      subtitle:
        'Revered landmarks of Govardhan and Braj Bhoomi accessible from our guest house on Parikrama Marg.',
      regionFallback: 'Govardhan • Braj Bhoomi',
      getDirections: 'Directions on Google Maps',
      verifiedDistanceLabel: 'Distance:',
    },
    location: {
      eyebrow: 'Find Us in Anyor',
      title: 'Location & Directions',
      addressLabel: 'Guest House Address',
      whatsappLabel: 'WhatsApp Booking Desk',
      openMaps: 'Get Directions',
      parikramaNote: 'Dau Dada Guest House, Anyor (Govardhan), Mathura',
    },
    booking: {
      eyebrow: 'Direct WhatsApp Enquiry',
      title: 'Plan Your Stay in Braj',
      subtitle:
        'Submit your stay enquiry below. After saving your request, WhatsApp opens with your pre-filled details so our team can check availability and confirm directly.',
      processTitle: 'How Booking Works',
      step1: 'Fill out your stay dates, room category, and guest count.',
      step2: 'Your enquiry is recorded securely at our booking desk.',
      step3: 'WhatsApp opens with your formatted details—send the message manually.',
      step4: 'Our owner verifies room availability and shares final confirmation.',
      disclaimer:
        'Note: Submitting an enquiry or opening WhatsApp does not automatically confirm a reservation. Final confirmation is issued directly by Shri Dau Dada Guest House.',
      fields: {
        fullName: 'Full Name',
        fullNamePlaceholder: 'Enter your full name',
        mobile: 'Mobile Number (WhatsApp)',
        mobilePlaceholder: '10-digit mobile number',
        checkIn: 'Check-in Date',
        checkOut: 'Check-out Date',
        roomType: 'Room Category',
        selectRoomType: 'Select room category',
        numRooms: 'Number of Rooms',
        numGuests: 'Number of Guests',
        specialRequests: 'Special Requests (Optional)',
        specialRequestsPlaceholder: 'Arrival time, ground-floor preference, senior citizen needs, etc.',
      },
      submit: 'Save Enquiry & Continue to WhatsApp',
      submitting: 'Saving your enquiry...',
      successTitle: 'Enquiry Saved — Send on WhatsApp to Complete',
      successBody:
        'Your enquiry has been recorded. Please send the pre-filled WhatsApp message to +91 9997544294. Final booking confirmation will come from the guest house after checking availability.',
      openWhatsappBtn: 'Open WhatsApp Message',
      newEnquiryBtn: 'Submit Another Enquiry',
      errorRetry: 'We could not save your enquiry right now. Please try again.',
      validation: {
        fullNameRequired: 'Please enter your full name (at least 2 characters).',
        mobileInvalid: 'Please enter a valid 10-digit Indian mobile number.',
        checkInRequired: 'Please select a valid check-in date (today or later).',
        checkOutRequired: 'Please select a check-out date.',
        checkOutAfter: 'Check-out date must be after check-in date.',
        roomTypeRequired: 'Please choose AC or Non-AC room category.',
        numRoomsInvalid: 'Please enter a valid number of rooms (minimum 1).',
        numGuestsInvalid: 'Number of guests must be at least 1.',
      },
    },
    footer: {
      quickLinks: 'Quick Links',
      contactHeading: 'Contact & Location',
      whatsappCta: 'Message on WhatsApp',
      languageLabel: 'Language',
      rights: 'All rights reserved.',
      spiritualLine: 'Dau Dada Guest House, Anyor (Govardhan), Mathura',
    },
    status: {
      fallbackTitle: 'Showing essential guest house information.',
      fallbackSlow: 'Live availability is taking longer than usual to load.',
      fallbackOffline: 'Unable to reach live room availability right now.',
      retryBtn: 'Retry',
      retrying: 'Retrying...',
    },
  },
  hi: {
    nav: {
      home: 'मुख्य पृष्ठ',
      rooms: 'कक्ष',
      facilities: 'सुविधाएँ',
      nearby: 'निकटवर्ती मंदिर',
      about: 'परिचय',
      contact: 'संपर्क',
      bookNow: 'बुक करें',
      openMenu: 'मेनू खोलें',
      closeMenu: 'मेनू बंद करें',
      languageLabel: 'अंग्रेज़ी में देखें',
    },
    hero: {
      eyebrow: 'गोवर्धन परिक्रमा मार्ग • आन्यौर, ब्रज भूमि',
      exploreRooms: 'कक्ष देखें',
      bookStay: 'ठहरने की पूछताछ करें',
      highlights: {
        acRooms: 'AC कक्ष',
        nonAcRooms: 'Non-AC कक्ष',
        location: 'गोवर्धन परिक्रमा के निकट',
        hospitality: 'परिवार-अनुकूल विश्राम',
      },
    },
    slideshow: {
      ariaLabel: 'श्री दाऊ दादा गेस्ट हाउस दृश्य झलक',
    },
    notFound: {
      eyebrow: 'पृष्ठ उपलब्ध नहीं',
      title: 'यह पृष्ठ नहीं मिला',
      subtitle:
        'संभवतः यह लिंक बदल गया है या उपलब्ध नहीं है। श्री दाऊ दादा गेस्ट हाउस के मुख्य पृष्ठ पर लौटें।',
      backHome: 'मुख्य पृष्ठ पर जाएँ',
    },
    about: {
      eyebrow: 'हमारा गेस्ट हाउस',
      categoriesStatLabel: 'कक्ष श्रेणियाँ',
      categoriesStatValue: 'AC एवं Non-AC',
      tariffStatLabel: 'अनुमानित शुल्क सीमा',
      tariffStatValue: '₹1,200 – ₹1,500 / रात्रि',
      locationStatLabel: 'स्थान',
      locationStatValue: 'गोवर्धन परिक्रमा मार्ग, आन्यौर',
    },
    rooms: {
      eyebrow: 'आवास व्यवस्था',
      title: 'शांतिपूर्ण विश्राम के लिए कक्ष',
      subtitle:
        'ब्रज भूमि में परिवारों, श्रद्धालुओं और यात्रियों के शांत विश्राम के लिए AC और Non-AC कक्ष श्रेणियाँ।',
      perNight: 'प्रति रात्रि',
      pricePending: '₹1,200 – ₹1,500 / रात्रि (पूछताछ पर पुष्ट)',
      available: 'उपलब्ध',
      limited: 'सीमित उपलब्धता',
      unavailable: 'वर्तमान में अनुपलब्ध',
      maintenance: 'रखरखाव में',
      availabilityPending: 'उपलब्धता की पुष्टि पूछताछ पर की जाती है',
      bookCategory: 'इस कक्ष के लिए पूछताछ करें',
      capacityNote:
        'बुकिंग की पुष्टि होने पर गेस्ट हाउस द्वारा कक्ष आवंटित किया जाता है।',
    },
    facilities: {
      eyebrow: 'अतिथि सुविधाएँ',
      title: 'गेस्ट हाउस की सुविधाएँ',
      subtitle: 'आन्यौर में आपके सहज और शांतिपूर्ण प्रवास के लिए उपलब्ध आवश्यक सुविधाएँ।',
    },
    nearby: {
      eyebrow: 'पावन तीर्थ स्थल',
      title: 'निकटवर्ती मंदिर एवं दर्शनीय स्थल',
      subtitle:
        'परिक्रमा मार्ग स्थित हमारे गेस्ट हाउस से गोवर्धन और ब्रज भूमि के प्रमुख पावन स्थलों की जानकारी।',
      regionFallback: 'गोवर्धन • ब्रज भूमि',
      getDirections: 'Google Maps पर दिशा देखें',
      verifiedDistanceLabel: 'दूरी:',
    },
    location: {
      eyebrow: 'आन्यौर में हमारा पता',
      title: 'स्थान एवं दिशा-निर्देश',
      addressLabel: 'गेस्ट हाउस का पता',
      whatsappLabel: 'व्हाट्सऐप बुकिंग डेस्क',
      openMaps: 'दिशा-निर्देश प्राप्त करें',
      parikramaNote: 'Dau Dada Guest House, Anyor (Govardhan), Mathura',
    },
    booking: {
      eyebrow: 'सीधी व्हाट्सऐप पूछताछ',
      title: 'ब्रज में अपने प्रवास की योजना बनाएँ',
      subtitle:
        'नीचे अपनी प्रवास पूछताछ दर्ज करें। जानकारी सुरक्षित होने के बाद आपका विवरण व्हाट्सऐप पर खुलेगा, ताकि हम उपलब्धता जांच कर पुष्टि कर सकें।',
      processTitle: 'बुकिंग की प्रक्रिया',
      step1: 'अपनी तिथियाँ, कक्ष प्रकार और अतिथि संख्या भरें।',
      step2: 'आपकी पूछताछ हमारे बुकिंग रिकॉर्ड में सुरक्षित हो जाती है।',
      step3: 'पहले से भरे विवरण के साथ व्हाट्सऐप खुलेगा — संदेश स्वयं भेजें।',
      step4: 'गेस्ट हाउस स्वामी उपलब्धता जांच कर अंतिम पुष्टि प्रदान करेंगे।',
      disclaimer:
        'सूचना: पूछताछ दर्ज करने या व्हाट्सऐप खुलने मात्र से बुकिंग स्वतः पक्की नहीं होती। अंतिम पुष्टि श्री दाऊ दादा गेस्ट हाउस द्वारा ही दी जाएगी।',
      fields: {
        fullName: 'पूरा नाम',
        fullNamePlaceholder: 'अपना पूरा नाम लिखें',
        mobile: 'मोबाइल नंबर (व्हाट्सऐप)',
        mobilePlaceholder: '10 अंकों का मोबाइल नंबर',
        checkIn: 'चेक-इन तिथि',
        checkOut: 'चेक-आउट तिथि',
        roomType: 'कक्ष श्रेणी',
        selectRoomType: 'कक्ष श्रेणी चुनें',
        numRooms: 'कक्षों की संख्या',
        numGuests: 'अतिथियों की संख्या',
        specialRequests: 'विशेष अनुरोध (वैकल्पिक)',
        specialRequestsPlaceholder: 'आगमन का समय, ग्राउंड फ्लोर प्राथमिकता, आदि।',
      },
      submit: 'पूछताछ सहेजें और व्हाट्सऐप पर भेजें',
      submitting: 'पूछताछ सहेजी जा रही है...',
      successTitle: 'पूछताछ सहेजी गई — पूर्ण करने के लिए व्हाट्सऐप पर भेजें',
      successBody:
        'आपका विवरण सुरक्षित हो गया है। कृपया तैयार संदेश +91 9997544294 पर भेजें। उपलब्धता जांचने के बाद गेस्ट हाउस से अंतिम पुष्टि मिलेगी।',
      openWhatsappBtn: 'व्हाट्सऐप संदेश खोलें',
      newEnquiryBtn: 'नई पूछताछ दर्ज करें',
      errorRetry: 'अभी पूछताछ सहेजी नहीं जा सकी। कृपया पुनः प्रयास करें।',
      validation: {
        fullNameRequired: 'कृपया अपना पूरा नाम लिखें (कम से कम 2 अक्षर)।',
        mobileInvalid: 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।',
        checkInRequired: 'कृपया सही चेक-इन तिथि चुनें (आज या उसके बाद)।',
        checkOutRequired: 'कृपया चेक-आउट तिथि चुनें।',
        checkOutAfter: 'चेक-आउट तिथि चेक-इन तिथि के बाद की होनी चाहिए।',
        roomTypeRequired: 'कृपया AC या Non-AC कक्ष श्रेणी चुनें।',
        numRoomsInvalid: 'कृपया कक्षों की सही संख्या दर्ज करें (कम से कम 1)।',
        numGuestsInvalid: 'अतिथियों की संख्या कम से कम 1 होनी चाहिए।',
      },
    },
    footer: {
      quickLinks: 'त्वरित लिंक',
      contactHeading: 'संपर्क एवं स्थान',
      whatsappCta: 'व्हाट्सऐप पर संदेश भेजें',
      languageLabel: 'भाषा',
      rights: 'सर्वाधिकार सुरक्षित।',
      spiritualLine: 'Dau Dada Guest House, Anyor (Govardhan), Mathura',
    },
    status: {
      fallbackTitle: 'गेस्ट हाउस की मूल जानकारी दिखाई जा रही है।',
      fallbackSlow: 'लाइव कक्ष उपलब्धता लोड होने में सामान्य से अधिक समय लग रहा है।',
      fallbackOffline: 'इस समय लाइव कक्ष उपलब्धता से संपर्क नहीं हो सका।',
      retryBtn: 'पुनः प्रयास करें',
      retrying: 'पुनः प्रयास हो रहा है...',
    },
  },
} as const;
