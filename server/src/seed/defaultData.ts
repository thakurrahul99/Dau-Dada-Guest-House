import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { AdminUser } from '../models/AdminUser.js';
import { RoomCategory } from '../models/RoomCategory.js';
import { Facility } from '../models/Facility.js';
import { NearbyPlace } from '../models/NearbyPlace.js';
import { GalleryItem } from '../models/GalleryItem.js';
import { SiteConfig } from '../models/SiteConfig.js';

const VERIFIED_DISPLAY_ADDRESS = 'Dau Dada Guest House, Anyor (Govardhan), Mathura';
const VERIFIED_MAPS_DIRECTIONS_URL =
  'https://www.google.com/maps/dir/?api=1&destination=27.4731875,77.4504375';
const VERIFIED_MAPS_EMBED_URL =
  'https://maps.google.com/maps?q=27.4731875,77.4504375&t=&z=16&ie=UTF8&iwloc=&output=embed';

export async function ensureInitialData(): Promise<void> {
  // 1. Ensure Owner Admin account exists (never seed predictable creds in production)
  const adminCount = await AdminUser.countDocuments();
  if (adminCount === 0) {
    if (!env.adminEmail || !env.adminPassword) {
      if (env.nodeEnv === 'production') {
        throw new Error('Cannot seed initial admin user without ADMIN_EMAIL and ADMIN_PASSWORD.');
      }
      console.warn(
        '[seed] ADMIN_PASSWORD is not set in .env; skipping initial owner admin creation in development.'
      );
    } else {
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);
      await AdminUser.create({
        email: env.adminEmail,
        name: env.adminName,
        passwordHash,
        role: 'owner',
        isActive: true,
      });
    }
  }

  // 2. Ensure SiteConfig exists
  const configExists = await SiteConfig.findOne({ singletonKey: 'primary' });
  if (!configExists) {
    await SiteConfig.create({
      singletonKey: 'primary',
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
          en: 'Reach our booking desk directly on WhatsApp for room availability, family stays, and directions along Govardhan Parikrama Marg in Anyor.',
          hi: 'कक्ष उपलब्धता, परिवार के ठहरने और आन्यौर में परिक्रमा मार्ग के पते की जानकारी के लिए सीधे हमारे व्हाट्सऐप डेस्क से संपर्क करें।',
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
          en: VERIFIED_DISPLAY_ADDRESS,
          hi: VERIFIED_DISPLAY_ADDRESS,
        },
        whatsappNumber: '+91 9997544294',
        contactNumber: '+91 9997544294',
        email: '',
        totalRooms: 27,
        indicativePriceRange: '₹1,200–₹1,500',
        mapsDirectionsUrl: VERIFIED_MAPS_DIRECTIONS_URL,
        mapsEmbedUrl: VERIFIED_MAPS_EMBED_URL,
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
    });
  } else {
    // Migrate uncustomized seed address/map values to the verified Plus Code destination
    let dirty = false;
    if (
      configExists.settings.address?.en ===
      'Govardhan Parikrama Marg, Anyor, Braj Bhoomi, Uttar Pradesh, India'
    ) {
      configExists.settings.address.en = VERIFIED_DISPLAY_ADDRESS;
      dirty = true;
    }
    if (
      configExists.settings.address?.hi ===
      'गोवर्धन परिक्रमा मार्ग, आन्यौर, ब्रज भूमि, उत्तर प्रदेश, भारत'
    ) {
      configExists.settings.address.hi = VERIFIED_DISPLAY_ADDRESS;
      dirty = true;
    }
    if (
      configExists.settings.mapsDirectionsUrl?.includes('Anyor+Govardhan+Parikrama+Marg')
    ) {
      configExists.settings.mapsDirectionsUrl = VERIFIED_MAPS_DIRECTIONS_URL;
      dirty = true;
    }
    if (
      configExists.settings.mapsEmbedUrl?.includes('Anyor%20Govardhan%20Parikrama%20Marg')
    ) {
      configExists.settings.mapsEmbedUrl = VERIFIED_MAPS_EMBED_URL;
      dirty = true;
    }
    if (configExists.content?.aboutBody?.en?.includes('27-room')) {
      configExists.content.aboutBody.en = configExists.content.aboutBody.en.replace(
        'our 27-room guest house',
        'our guest house'
      );
      dirty = true;
    }
    if (configExists.content?.aboutBody?.hi?.includes('27 कक्षों का')) {
      configExists.content.aboutBody.hi = configExists.content.aboutBody.hi.replace(
        'हमारा 27 कक्षों का परिसर',
        'हमारा गेस्ट हाउस परिसर'
      );
      dirty = true;
    }
    const rawConfig = await SiteConfig.collection.findOne<{
      settings?: { socialLinks?: { instagram?: string; facebook?: string; telegram?: string } };
    }>({ singletonKey: 'primary' });
    if (rawConfig?.settings?.socialLinks?.telegram === undefined) {
      configExists.settings.socialLinks = {
        instagram:
          configExists.settings.socialLinks?.instagram || 'https://www.instagram.com/shridaudada',
        facebook:
          configExists.settings.socialLinks?.facebook ||
          'https://www.facebook.com/share/1CeRxRrhim/',
        telegram: 'https://t.me/shridaudada',
        youtube: configExists.settings.socialLinks?.youtube || '',
      };
      dirty = true;
    }
    if (dirty) {
      await configExists.save();
    }
  }

  // 3. Ensure AC and Non-AC Room Categories exist (without inventing fixed counts or prices)
  const roomCount = await RoomCategory.countDocuments();
  if (roomCount === 0) {
    await RoomCategory.insertMany([
      {
        slug: 'ac',
        name: {
          en: 'AC Rooms',
          hi: 'AC कक्ष (वातानुकूलित)',
        },
        description: {
          en: 'Air-conditioned rooms with attached bathroom, geyser, and calm family-friendly comfort for restful stays after Parikrama.',
          hi: 'संलग्न बाथरूम, गीज़र और शांत परिवार-अनुकूल सुविधा से सुसज्जित वातानुकूलित कक्ष।',
        },
        pricePerNight: null, // Owner configures exact rate (higher than Non-AC)
        totalCount: 0,
        availableCount: 0,
        bookedCount: 0,
        maintenanceCount: 0,
        availabilityStatus: 'available',
        images: [
          {
            url: '/gallery/room-3.webp',
            publicId: 'local:room-ac',
            isPlaceholder: false,
            alt: {
              en: 'AC Room at Shri Dau Dada Guest House',
              hi: 'श्री दाऊ दादा गेस्ट हाउस का AC कक्ष',
            },
          },
        ],
        displayOrder: 1,
        isActive: true,
      },
      {
        slug: 'non-ac',
        name: {
          en: 'Non-AC Rooms',
          hi: 'Non-AC कक्ष',
        },
        description: {
          en: 'Well-ventilated, comfortable Non-AC rooms with attached bathroom, geyser, and essential amenities for serene stays in Braj.',
          hi: 'हवादार, स्वच्छ एवं आरामदायक Non-AC कक्ष — संलग्न बाथरूम, गीज़र और आवश्यक सुविधाओं सहित।',
        },
        pricePerNight: null, // Owner configures exact rate
        totalCount: 0,
        availableCount: 0,
        bookedCount: 0,
        maintenanceCount: 0,
        availabilityStatus: 'available',
        images: [
          {
            url: '/gallery/room-2.webp',
            publicId: 'local:room-nonac',
            isPlaceholder: false,
            alt: {
              en: 'Non-AC Room at Shri Dau Dada Guest House',
              hi: 'श्री दाऊ दादा गेस्ट हाउस का Non-AC कक्ष',
            },
          },
        ],
        displayOrder: 2,
        isActive: true,
      },
    ]);
  } else {
    const acRoom = await RoomCategory.findOne({ slug: 'ac' });
    if (
      acRoom &&
      (acRoom.images.length === 0 ||
        acRoom.images.every((img) => img.isPlaceholder || img.publicId?.startsWith('placeholder:')))
    ) {
      acRoom.images = [
        {
          url: '/gallery/room-3.webp',
          publicId: 'local:room-ac',
          isPlaceholder: false,
          alt: {
            en: 'AC Room at Shri Dau Dada Guest House',
            hi: 'श्री दाऊ दादा गेस्ट हाउस का AC कक्ष',
          },
        },
      ];
      await acRoom.save();
    }

    const nonAcRoom = await RoomCategory.findOne({ slug: 'non-ac' });
    if (
      nonAcRoom &&
      (nonAcRoom.images.length === 0 ||
        nonAcRoom.images.every(
          (img) => img.isPlaceholder || img.publicId?.startsWith('placeholder:')
        ))
    ) {
      nonAcRoom.images = [
        {
          url: '/gallery/room-2.webp',
          publicId: 'local:room-nonac',
          isPlaceholder: false,
          alt: {
            en: 'Non-AC Room at Shri Dau Dada Guest House',
            hi: 'श्री दाऊ दादा गेस्ट हाउस का Non-AC कक्ष',
          },
        },
      ];
      await nonAcRoom.save();
    }
  }

  // 4. Seed strictly the 10 confirmed facilities
  const facilityCount = await Facility.countDocuments();
  if (facilityCount === 0) {
    await Facility.insertMany([
      {
        key: 'free-wifi',
        icon: 'wifi',
        title: { en: 'Free Wi-Fi', hi: 'निःशुल्क वाई-फ़ाई' },
        description: {
          en: 'Complimentary wireless internet access for guests during their stay.',
          hi: 'ठहरने के दौरान अतिथियों के लिए निःशुल्क इंटरनेट सुविधा।',
        },
        isActive: true,
        displayOrder: 1,
      },
      {
        key: 'parking',
        icon: 'car',
        title: { en: 'Parking', hi: 'पार्किंग सुविधा' },
        description: {
          en: 'Dedicated parking space available for arriving families and vehicles.',
          hi: 'आगंतुक परिवारों और वाहनों के लिए पार्किंग की सुविधा।',
        },
        isActive: true,
        displayOrder: 2,
      },
      {
        key: 'room-service',
        icon: 'bell',
        title: { en: 'Room Service', hi: 'रूम सर्विस' },
        description: {
          en: 'Attentive assistance and room service support for a comfortable stay.',
          hi: 'सुखद प्रवास के लिए सहज एवं तत्पर कक्ष सेवा सहायता।',
        },
        isActive: true,
        displayOrder: 3,
      },
      {
        key: 'power-backup',
        icon: 'zap',
        title: { en: 'Power Backup', hi: 'पावर बैकअप' },
        description: {
          en: 'Reliable power backup to keep lighting and essential comforts uninterrupted.',
          hi: 'निरंतर प्रकाश और आवश्यक सुविधाओं के लिए विश्वसनीय पावर बैकअप।',
        },
        isActive: true,
        displayOrder: 4,
      },
      {
        key: 'near-parikrama',
        icon: 'landmark',
        title: {
          en: 'Near Govardhan Parikrama Marg',
          hi: 'गोवर्धन परिक्रमा मार्ग के निकट',
        },
        description: {
          en: 'Conveniently situated on Govardhan Parikrama Marg in Anyor.',
          hi: 'आन्यौर में गोवर्धन परिक्रमा मार्ग पर सहज और निकट स्थित।',
        },
        isActive: true,
        displayOrder: 5,
      },
      {
        key: 'family-rooms',
        icon: 'users',
        title: { en: 'Family Rooms', hi: 'परिवार कक्ष' },
        description: {
          en: 'Peaceful accommodation tailored for families and groups of pilgrims.',
          hi: 'परिवारों और श्रद्धालु समूहों के लिए शांत और उपयुक्त आवास।',
        },
        isActive: true,
        displayOrder: 6,
      },
      {
        key: 'geyser',
        icon: 'flame',
        title: { en: 'Geyser', hi: 'गीज़र (गर्म पानी)' },
        description: {
          en: 'Hot water geyser facility for comfortable bathing in every season.',
          hi: 'हर मौसम में सुविधाजनक स्नान के लिए गर्म पानी (गीज़र) की व्यवस्था।',
        },
        isActive: true,
        displayOrder: 7,
      },
      {
        key: 'cctv-security',
        icon: 'shield',
        title: { en: 'CCTV Security', hi: 'CCTV सुरक्षा' },
        description: {
          en: '24/7 CCTV surveillance in common areas for guest peace of mind.',
          hi: 'अतिथियों की सुरक्षा हेतु सामान्य क्षेत्रों में CCTV निगरानी।',
        },
        isActive: true,
        displayOrder: 8,
      },
      {
        key: 'air-conditioning',
        icon: 'wind',
        title: { en: 'Air Conditioning', hi: 'एयर कंडीशनिंग (AC)' },
        description: {
          en: 'AC room category equipped with cooling for warm Braj summers.',
          hi: 'गर्मियों में शीतल विश्राम के लिए AC कक्ष श्रेणी की सुविधा।',
        },
        isActive: true,
        displayOrder: 9,
      },
      {
        key: 'attached-bathroom',
        icon: 'bath',
        title: { en: 'Attached Bathroom', hi: 'संलग्न बाथरूम' },
        description: {
          en: 'Clean private attached bathroom in guest rooms.',
          hi: 'अतिथि कक्षों में स्वच्छ निजी संलग्न बाथरूम।',
        },
        isActive: true,
        displayOrder: 10,
      },
    ]);
  }

  // 5. Seed Nearby Sacred Places (with unverified distances left editable/pending rather than fabricated)
  const placesCount = await NearbyPlace.countDocuments();
  if (placesCount === 0) {
    await NearbyPlace.insertMany([
      {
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
    ]);
  }

  // 6. Seed Guest House Gallery Photographs from /gallery
  const defaultGalleryItems = [
    {
      title: {
        en: 'Guest House Exterior',
        hi: 'गेस्ट हाउस बाहरी दृश्य',
      },
      description: {
        en: 'Exterior view of Shri Dau Dada Guest House at Anyor, Govardhan.',
        hi: 'आन्यौर, गोवर्धन स्थित श्री दाऊ दादा गेस्ट हाउस का बाहरी दृश्य।',
      },
      category: 'exterior' as const,
      imageUrl: '/gallery/exterior.webp',
      publicId: 'local:gallery-exterior-1',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 1,
    },
    {
      title: {
        en: 'Guest House Exterior View',
        hi: 'गेस्ट हाउस का बाहरी रूप',
      },
      description: {
        en: 'Front facade and approach to Shri Dau Dada Guest House.',
        hi: 'श्री दाऊ दादा गेस्ट हाउस का अग्रभाग और प्रवेश मार्ग।',
      },
      category: 'exterior' as const,
      imageUrl: '/gallery/exterior-2.webp',
      publicId: 'local:gallery-exterior-2',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 2,
    },
    {
      title: {
        en: 'Guest House Entrance',
        hi: 'गेस्ट हाउस प्रवेश द्वार',
      },
      description: {
        en: 'Entrance and outer view of the guest house premises.',
        hi: 'गेस्ट हाउस परिसर का प्रवेश द्वार और बाहरी दृश्य।',
      },
      category: 'exterior' as const,
      imageUrl: '/gallery/exterior-3.webp',
      publicId: 'local:gallery-exterior-3',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 3,
    },
    {
      title: {
        en: 'Guest Room',
        hi: 'अतिथि कक्ष',
      },
      description: {
        en: 'Clean, comfortable guest room prepared for families and yatris.',
        hi: 'परिवारों और यात्रियों के लिए स्वच्छ एवं आरामदायक अतिथि कक्ष।',
      },
      category: 'rooms' as const,
      imageUrl: '/gallery/room.webp',
      publicId: 'local:gallery-room-1',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 4,
    },
    {
      title: {
        en: 'Guest Room Interior',
        hi: 'कक्ष आंतरिक दृश्य',
      },
      description: {
        en: 'Spacious room interior with peaceful lighting and bedding.',
        hi: 'शांत प्रकाश और आरामदायक बिस्तर के साथ सुसज्जित कक्ष।',
      },
      category: 'rooms' as const,
      imageUrl: '/gallery/room-2.webp',
      publicId: 'local:gallery-room-2',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 5,
    },
    {
      title: {
        en: 'Family Guest Room',
        hi: 'पारिवारिक अतिथि कक्ष',
      },
      description: {
        en: 'Well-kept guest room suited for family stays in Govardhan.',
        hi: 'गोवर्धन में परिवार के ठहरने हेतु सुव्यवस्थित अतिथि कक्ष।',
      },
      category: 'rooms' as const,
      imageUrl: '/gallery/room-3.webp',
      publicId: 'local:gallery-room-3',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 6,
    },
    {
      title: {
        en: 'Guest House Surroundings',
        hi: 'गेस्ट हाउस परिवेश',
      },
      description: {
        en: 'Peaceful surroundings around the guest house in Anyor, Braj Bhoomi.',
        hi: 'आन्यौर, ब्रज भूमि में गेस्ट हाउस के आसपास का शांत परिवेश।',
      },
      category: 'surroundings' as const,
      imageUrl: '/gallery/surroundings.webp',
      publicId: 'local:gallery-surroundings-1',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 7,
    },
    {
      title: {
        en: 'Braj Surroundings',
        hi: 'ब्रज परिवेश',
      },
      description: {
        en: 'Local view near Govardhan Parikrama Marg in Anyor.',
        hi: 'आन्यौर में गोवर्धन परिक्रमा मार्ग के निकट का स्थानीय दृश्य।',
      },
      category: 'surroundings' as const,
      imageUrl: '/gallery/surroundings-2.webp',
      publicId: 'local:gallery-surroundings-2',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 8,
    },
    {
      title: {
        en: 'Attached Washroom',
        hi: 'संलग्न स्नानघर',
      },
      description: {
        en: 'Clean attached washroom facility available with guest rooms.',
        hi: 'अतिथि कक्षों के साथ स्वच्छ संलग्न स्नानघर सुविधा।',
      },
      category: 'amenities' as const,
      imageUrl: '/gallery/toilet.webp',
      publicId: 'local:gallery-toilet',
      isPlaceholder: false,
      isPublished: true,
      displayOrder: 9,
    },
  ];

  const galleryCount = await GalleryItem.countDocuments();
  const nonPlaceholderGalleryCount = await GalleryItem.countDocuments({
    publicId: { $not: /^placeholder:gallery-/ },
  });
  if (galleryCount === 0) {
    await GalleryItem.insertMany(defaultGalleryItems);
  } else if (nonPlaceholderGalleryCount === 0) {
    await GalleryItem.deleteMany({ publicId: /^placeholder:gallery-/ });
    await GalleryItem.insertMany(defaultGalleryItems);
  }
}
