import mongoose, { Schema, type Document } from 'mongoose';
import type { BilingualField } from './RoomCategory.js';

export interface ISiteConfig extends Document {
  singletonKey: string;
  content: {
    heroHeading: BilingualField;
    tagline: BilingualField;
    heroSubtitle: BilingualField;
    galleryHeading: BilingualField;
    gallerySubtitle: BilingualField;
    aboutHeading: BilingualField;
    aboutBody: BilingualField;
    aboutSecondaryBody: BilingualField;
    contactDescription: BilingualField;
    footerNote: BilingualField;
  };
  settings: {
    guestHouseName: BilingualField;
    address: BilingualField;
    whatsappNumber: string;
    contactNumber: string;
    email: string;
    totalRooms: number;
    indicativePriceRange: string;
    idRetentionDays: number;
    noAdvancePaymentOnSite: boolean;
    googleReviewsUrl: string;
    mapsDirectionsUrl: string;
    mapsEmbedUrl: string;
    socialLinks: {
      instagram: string;
      facebook: string;
      telegram: string;
      youtube: string;
    };
    logoOverrides: {
      lightUrl: string;
      darkUrl: string;
      emblemUrl: string;
    };
  };
  stayInfo: {
    checkInTime: BilingualField;
    checkOutTime: BilingualField;
    idProof: BilingualField;
    cancellationPolicy: BilingualField;
    advancePayment: BilingualField;
    parkingInfo: BilingualField;
    foodNearby: BilingualField;
  };
  yatraGuide: {
    parikramaTips: BilingualField;
    darshanLastVerified: string;
    darshanTimings: Array<{
      templeName: BilingualField;
      timingText: BilingualField;
    }>;
    festivals: Array<{
      name: BilingualField;
      note: BilingualField;
    }>;
  };
  howToReach: {
    fromMathura: { distanceText: string; note: BilingualField };
    fromDelhi: { distanceText: string; note: BilingualField };
    fromAgra: { distanceText: string; note: BilingualField };
  };
  faqs: Array<{
    question: BilingualField;
    answer: BilingualField;
  }>;
  guestReviews: Array<{
    guestName: string;
    stayDate: string;
    quote: BilingualField;
    isPublished: boolean;
  }>;
  updatedAt: Date;
}

const BilingualSchema = new Schema<BilingualField>(
  {
    en: { type: String, default: '', trim: true },
    hi: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const DarshanTimingSchema = new Schema(
  {
    templeName: { type: BilingualSchema, default: () => ({}) },
    timingText: { type: BilingualSchema, default: () => ({}) },
  },
  { _id: false }
);

const FestivalEntrySchema = new Schema(
  {
    name: { type: BilingualSchema, default: () => ({}) },
    note: { type: BilingualSchema, default: () => ({}) },
  },
  { _id: false }
);

const RouteEntrySchema = new Schema(
  {
    distanceText: { type: String, default: '', trim: true },
    note: { type: BilingualSchema, default: () => ({}) },
  },
  { _id: false }
);

const FaqEntrySchema = new Schema(
  {
    question: { type: BilingualSchema, default: () => ({}) },
    answer: { type: BilingualSchema, default: () => ({}) },
  },
  { _id: false }
);

const SiteConfigSchema = new Schema<ISiteConfig>(
  {
    singletonKey: { type: String, default: 'primary', unique: true },
    content: {
      heroHeading: { type: BilingualSchema, default: () => ({}) },
      tagline: { type: BilingualSchema, default: () => ({}) },
      heroSubtitle: { type: BilingualSchema, default: () => ({}) },
      galleryHeading: { type: BilingualSchema, default: () => ({}) },
      gallerySubtitle: { type: BilingualSchema, default: () => ({}) },
      aboutHeading: { type: BilingualSchema, default: () => ({}) },
      aboutBody: { type: BilingualSchema, default: () => ({}) },
      aboutSecondaryBody: { type: BilingualSchema, default: () => ({}) },
      contactDescription: { type: BilingualSchema, default: () => ({}) },
      footerNote: { type: BilingualSchema, default: () => ({}) },
    },
    settings: {
      guestHouseName: { type: BilingualSchema, default: () => ({}) },
      address: { type: BilingualSchema, default: () => ({}) },
      whatsappNumber: { type: String, default: '+91 9997544294', trim: true },
      contactNumber: { type: String, default: '+91 9997544294', trim: true },
      email: { type: String, default: '', trim: true },
      totalRooms: { type: Number, default: 27, min: 1, max: 27 },
      indicativePriceRange: { type: String, default: '₹1,200–₹1,500', trim: true },
      idRetentionDays: { type: Number, default: 30, min: 1, max: 365 },
      noAdvancePaymentOnSite: { type: Boolean, default: false },
      googleReviewsUrl: { type: String, default: '', trim: true },
      mapsDirectionsUrl: { type: String, default: '', trim: true },
      mapsEmbedUrl: { type: String, default: '', trim: true },
      socialLinks: {
        instagram: { type: String, default: '', trim: true },
        facebook: { type: String, default: '', trim: true },
        telegram: { type: String, default: '', trim: true },
        youtube: { type: String, default: '', trim: true },
      },
      logoOverrides: {
        lightUrl: { type: String, default: '', trim: true },
        darkUrl: { type: String, default: '', trim: true },
        emblemUrl: { type: String, default: '', trim: true },
      },
    },
    stayInfo: {
      checkInTime: { type: BilingualSchema, default: () => ({}) },
      checkOutTime: { type: BilingualSchema, default: () => ({}) },
      idProof: { type: BilingualSchema, default: () => ({}) },
      cancellationPolicy: { type: BilingualSchema, default: () => ({}) },
      advancePayment: { type: BilingualSchema, default: () => ({}) },
      parkingInfo: { type: BilingualSchema, default: () => ({}) },
      foodNearby: { type: BilingualSchema, default: () => ({}) },
    },
    yatraGuide: {
      parikramaTips: { type: BilingualSchema, default: () => ({}) },
      darshanLastVerified: { type: String, default: '', trim: true },
      darshanTimings: { type: [DarshanTimingSchema], default: [] },
      festivals: { type: [FestivalEntrySchema], default: [] },
    },
    howToReach: {
      fromMathura: { type: RouteEntrySchema, default: () => ({}) },
      fromDelhi: { type: RouteEntrySchema, default: () => ({}) },
      fromAgra: { type: RouteEntrySchema, default: () => ({}) },
    },
    faqs: { type: [FaqEntrySchema], default: [] },
    guestReviews: {
      type: [
        new Schema(
          {
            guestName: { type: String, default: '', trim: true, maxlength: 80 },
            stayDate: { type: String, default: '', trim: true, maxlength: 40 },
            quote: { type: BilingualSchema, default: () => ({}) },
            isPublished: { type: Boolean, default: false },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export const SiteConfig = mongoose.model<ISiteConfig>('SiteConfig', SiteConfigSchema);
