import type { PublicSiteData } from '../types/site';

/**
 * Verified static fallback dataset used when /api/public/site-data fails or
 * responds slowly (e.g., server cold start). Contains ONLY confirmed property
 * facts and verified location coordinates; never fabricates prices, counts,
 * nearby distances, or reviews.
 */
export const FALLBACK_SITE_DATA: PublicSiteData = {
  content: {
    heroHeading: {
      en: 'Shri Dau Dada Guest House',
      hi: 'श्री दाऊ दादा गेस्ट हाउस',
    },
    tagline: {
      en: 'Stay in the Divine Land of Govardhan.',
      hi: 'भक्ति की भूमि, सुकून का ठिकाना।',
    },
    heroSubtitle: {
      en: 'Thoughtful spiritual hospitality on Govardhan Parikrama Marg, Anyor — offering calm, family-friendly stays in the sacred heart of Braj Bhoomi.',
      hi: 'गोवर्धन परिक्रमा मार्ग, आन्यौर में शांत, स्वच्छ और परिवार-अनुकूल आतिथ्य — ब्रज भूमि की पावन गोद में सुकून भरा विश्राम।',
    },
    galleryHeading: {
      en: 'Explore Our Guest House',
      hi: 'हमारे गेस्ट हाउस की झलक',
    },
    gallerySubtitle: {
      en: '',
      hi: '',
    },
    aboutHeading: {
      en: 'Peaceful Hospitality in the Sacred Land of Braj',
      hi: 'ब्रज की पावन भूमि में शांतिपूर्ण आतिथ्य',
    },
    aboutBody: {
      en: 'Situated along Govardhan Parikrama Marg in Anyor, Shri Dau Dada Guest House welcomes pilgrims, families, and visitors with quiet comfort and heartfelt warmth. Rooted in the devotional spirit of Braj Bhoomi and inspired by Shri Dau Dada (Shri Balram Ji), our guest house is designed as a serene refuge after your darshan and parikrama.',
      hi: 'गोवर्धन परिक्रमा मार्ग, आन्यौर में स्थित श्री दाऊ दादा गेस्ट हाउस श्रद्धालुओं, परिवारों और यात्रियों का शांत सुविधा और आत्मीयता के साथ स्वागत करता है। श्री दाऊ दादा (श्री बलराम जी) की भक्ति भावना से प्रेरित हमारा गेस्ट हाउस परिसर दर्शन और परिक्रमा के पश्चात विश्राम का एक पावन और सहज ठिकाना है।',
    },
    aboutSecondaryBody: {
      en: 'Whether you are visiting for Govardhan Parikrama or spending unhurried days in temple towns nearby, our clean AC and Non-AC rooms, essential modern amenities, and attentive family-friendly care help you feel at ease.',
      hi: 'चाहे आप गोवर्धन परिक्रमा के लिए पधार रहे हों या ब्रज के मंदिरों के दर्शन हेतु, हमारे स्वच्छ AC और Non-AC कक्ष, आवश्यक सुविधाएँ और परिवार-अनुकूल सेवा आपको घर जैसा सुकून प्रदान करते हैं।',
    },
    contactDescription: {
      en: 'Reach our booking desk directly on phone or WhatsApp for room availability, family stays, and directions along Govardhan Parikrama Marg in Anyor.',
      hi: 'कक्ष उपलब्धता, परिवार के ठहरने और आन्यौर में परिक्रमा मार्ग के पते की जानकारी के लिए सीधे हमारे फ़ोन या व्हाट्सऐप डेस्क से संपर्क करें।',
    },
    footerNote: {
      en: 'Dedicated to peaceful, authentic hospitality for pilgrims and families visiting Govardhan, Braj Bhoomi.',
      hi: 'गोवर्धन, ब्रज भूमि पधारने वाले श्रद्धालुओं और परिवारों के लिए शांतिपूर्ण एवं आत्मीय आतिथ्य हेतु समर्पित।',
    },
  },
  settings: {
    guestHouseName: {
      en: 'Shri Dau Dada Guest House',
      hi: 'श्री दाऊ दादा गेस्ट हाउस',
    },
    address: {
      en: 'Dau Dada Guest House, Anyor (Govardhan), Mathura',
      hi: 'दाऊ दादा गेस्ट हाउस, आन्यौर (गोवर्धन), मथुरा',
    },
    whatsappNumber: '+91 9997544294',
    contactNumber: '+91 9997544294',
    email: '',
    totalRooms: 0,
    indicativePriceRange: '₹1,200–₹1,500',
    noAdvancePaymentOnSite: false,
    googleReviewsUrl: '',
    mapsDirectionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=27.4731875,77.4504375',
    mapsEmbedUrl:
      'https://maps.google.com/maps?q=27.4731875,77.4504375&t=&z=16&ie=UTF8&iwloc=&output=embed',
    socialLinks: {
      instagram: 'https://www.instagram.com/shridaudada',
      facebook: 'https://www.facebook.com/share/1CeRxRrhim/',
      telegram: 'https://t.me/shridaudada',
      youtube: '',
    },
    logoOverrides: {
      lightUrl: '',
      darkUrl: '',
      emblemUrl: '',
    },
  },
  rooms: [
    {
      _id: 'fallback-ac',
      slug: 'ac',
      name: { en: 'AC Rooms', hi: 'AC कक्ष' },
      description: {
        en: 'Air-conditioned family-friendly rooms with attached bathroom and essential comfort for a restful stay in Govardhan.',
        hi: 'गोवर्धन में आरामदायक प्रवास के लिए संलग्न बाथरूम और आवश्यक सुविधाओं से युक्त वातानुकूलित परिवार-अनुकूल कक्ष।',
      },
      pricePerNight: null,
      totalCount: 0,
      availableCount: 0,
      bookedCount: 0,
      maintenanceCount: 0,
      availabilityStatus: 'available',
      hasConfiguredInventory: false,
      images: [],
      displayOrder: 1,
      isActive: true,
    },
    {
      _id: 'fallback-non-ac',
      slug: 'non-ac',
      name: { en: 'Non-AC Rooms', hi: 'Non-AC कक्ष' },
      description: {
        en: 'Well-ventilated Non-AC rooms offering clean, peaceful accommodation along Govardhan Parikrama Marg.',
        hi: 'गोवर्धन परिक्रमा मार्ग पर स्वच्छ, हवादार और शांतिपूर्ण आवास प्रदान करने वाले Non-AC कक्ष।',
      },
      pricePerNight: null,
      totalCount: 0,
      availableCount: 0,
      bookedCount: 0,
      maintenanceCount: 0,
      availabilityStatus: 'available',
      hasConfiguredInventory: false,
      images: [],
      displayOrder: 2,
      isActive: true,
    },
  ],
  facilities: [
    { _id: 'fb-1', key: 'wifi', title: { en: 'Free Wi-Fi', hi: 'मुफ्त वाई-फाई' }, description: { en: 'Complimentary Wi-Fi access', hi: 'निःशुल्क इंटरनेट सुविधा' }, icon: 'wifi', isActive: true, displayOrder: 1 },
    { _id: 'fb-2', key: 'parking', title: { en: 'Parking', hi: 'पार्किंग' }, description: { en: 'Convenient guest parking', hi: 'सुविधाजनक वाहन पार्किंग' }, icon: 'car', isActive: true, displayOrder: 2 },
    { _id: 'fb-3', key: 'room-service', title: { en: 'Room Service', hi: 'रूम सर्विस' }, description: { en: 'Attentive in-room service', hi: 'कक्ष सेवा उपलब्ध' }, icon: 'bell', isActive: true, displayOrder: 3 },
    { _id: 'fb-4', key: 'power', title: { en: 'Power Backup', hi: 'पावर बैकअप' }, description: { en: 'Uninterrupted power backup', hi: 'निरंतर बिजली बैकअप' }, icon: 'zap', isActive: true, displayOrder: 4 },
    { _id: 'fb-5', key: 'parikrama', title: { en: 'Near Parikrama Marg', hi: 'परिक्रमा मार्ग के समीप' }, description: { en: 'Close to Govardhan Parikrama Marg', hi: 'गोवर्धन परिक्रमा मार्ग के पास' }, icon: 'landmark', isActive: true, displayOrder: 5 },
    { _id: 'fb-6', key: 'family', title: { en: 'Family Rooms', hi: 'पारिवारिक कक्ष' }, description: { en: 'Calm family-friendly atmosphere', hi: 'परिवारों के अनुकूल वातावरण' }, icon: 'users', isActive: true, displayOrder: 6 },
    { _id: 'fb-7', key: 'geyser', title: { en: 'Geyser', hi: 'गीज़र' }, description: { en: 'Hot water facility', hi: 'गर्म पानी की सुविधा' }, icon: 'flame', isActive: true, displayOrder: 7 },
    { _id: 'fb-8', key: 'cctv', title: { en: 'CCTV Security', hi: 'सीसीटीवी सुरक्षा' }, description: { en: 'Monitored common areas', hi: 'सुरक्षित परिसर निगरानी' }, icon: 'shield', isActive: true, displayOrder: 8 },
    { _id: 'fb-9', key: 'ac', title: { en: 'Air Conditioning', hi: 'एयर कंडीशनिंग' }, description: { en: 'Available in AC room category', hi: 'AC कक्ष श्रेणी में उपलब्ध' }, icon: 'wind', isActive: true, displayOrder: 9 },
    { _id: 'fb-10', key: 'bath', title: { en: 'Attached Bathroom', hi: 'संलग्न बाथरूम' }, description: { en: 'Private attached bathrooms', hi: 'निजी संलग्न स्नानघर' }, icon: 'bath', isActive: true, displayOrder: 10 },
  ],
  nearbyPlaces: [
    {
      _id: 'fb-place-parikrama',
      name: { en: 'Govardhan Parikrama Marg', hi: 'गोवर्धन परिक्रमा मार्ग' },
      description: {
        en: 'The sacred parikrama path encircling Giriraj Ji through Anyor and revered Braj groves.',
        hi: 'आन्यौर से होकर गुजरने वाला पावन गिरिराज जी परिक्रमा मार्ग।',
      },
      distanceText: '',
      isDistanceVerified: false,
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Govardhan+Parikrama+Marg+Anyor+Uttar+Pradesh',
      imageUrl: '/places/govardhan-parikrama.webp',
      publicId: 'local:place-parikrama',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 1,
    },
    {
      _id: 'fb-place-daanghati',
      name: { en: 'Daan Ghati Temple', hi: 'दान घाटी मंदिर' },
      description: {
        en: 'One of Govardhan’s most revered Giriraj Ji temples along the parikrama route.',
        hi: 'गोवर्धन के प्रमुख और पावन श्री गिरिराज जी मंदिरों में से एक।',
      },
      distanceText: '',
      isDistanceVerified: false,
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Daan+Ghati+Temple+Govardhan+Uttar+Pradesh',
      imageUrl: '/places/daan-ghati.webp',
      publicId: 'local:place-daanghati',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 2,
    },
    {
      _id: 'fb-place-radhakund',
      name: { en: 'Radha Kund', hi: 'राधा कुंड' },
      description: {
        en: 'Sacred twin kund celebrated in Braj devotion for evening aarti and quiet contemplation.',
        hi: 'ब्रज भक्ति में अत्यंत पावन सरोवर, संध्या आरती और शांत दर्शन के लिए प्रसिद्ध।',
      },
      distanceText: '',
      isDistanceVerified: false,
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Radha+Kund+Govardhan+Uttar+Pradesh',
      imageUrl: '/places/radha-kund.webp',
      publicId: 'local:place-radhakund',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 3,
    },
    {
      _id: 'fb-place-shyamkund',
      name: { en: 'Shyam Kund', hi: 'श्याम कुंड' },
      description: {
        en: 'Sacred tank adjoining Radha Kund, visited by devotees during the Govardhan pilgrimage.',
        hi: 'राधा कुंड के समीप स्थित पावन सरोवर, गोवर्धन यात्रा का प्रमुख दर्शन स्थल।',
      },
      distanceText: '',
      isDistanceVerified: false,
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Shyam+Kund+Govardhan+Uttar+Pradesh',
      imageUrl: '/places/shyam-kund.webp',
      publicId: 'local:place-shyamkund',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 4,
    },
    {
      _id: 'fb-place-kusumsarovar',
      name: { en: 'Kusum Sarovar', hi: 'कुसुम सरोवर' },
      description: {
        en: 'Historic sandstone reservoir and serene heritage ghats between Radha Kund and Govardhan.',
        hi: 'राधा कुंड और गोवर्धन के मध्य स्थित ऐतिहासिक बलुआ पत्थर सरोवर और शांत घाट।',
      },
      distanceText: '',
      isDistanceVerified: false,
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Kusum+Sarovar+Govardhan+Uttar+Pradesh',
      imageUrl: '/places/kusum-sarovar.webp',
      publicId: 'local:place-kusumsarovar',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 5,
    },
    {
      _id: 'fb-place-mukharvind',
      name: { en: 'Shri Giriraj Mukharvind Temple', hi: 'श्री गिरिराज मुखारबिंद मंदिर' },
      description: {
        en: 'Revered Mukharvind shrine of Giriraj Maharaj near Jatipura along the parikrama path.',
        hi: 'जतीपुरा में परिक्रमा मार्ग पर स्थित श्री गिरिराज महाराज का पावन मुखारबिंद मंदिर।',
      },
      distanceText: '',
      isDistanceVerified: false,
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Mukharvind+Temple+Jatipura+Govardhan+Uttar+Pradesh',
      imageUrl: '/places/mukharvind.webp',
      publicId: 'local:place-mukharvind',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 6,
    },
  ],
  gallery: [],
  stayInfo: null,
  yatraGuide: null,
  howToReach: null,
  faqs: [],
  guestReviews: [],
};