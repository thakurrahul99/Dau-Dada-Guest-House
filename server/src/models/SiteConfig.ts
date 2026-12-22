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
    mapsDirectionsUrl: string;
    mapsEmbedUrl: string;
    socialLinks: {
      instagram: string;
      facebook: string;
      youtube: string;
    };
    logoOverrides: {
      lightUrl: string;
      darkUrl: string;
      emblemUrl: string;
    };
  };
  updatedAt: Date;
}

const BilingualSchema = new Schema<BilingualField>(
  {
    en: { type: String, default: '', trim: true },
    hi: { type: String, default: '', trim: true },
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
      mapsDirectionsUrl: { type: String, default: '', trim: true },
      mapsEmbedUrl: { type: String, default: '', trim: true },
      socialLinks: {
        instagram: { type: String, default: '', trim: true },
        facebook: { type: String, default: '', trim: true },
        youtube: { type: String, default: '', trim: true },
      },
      logoOverrides: {
        lightUrl: { type: String, default: '', trim: true },
        darkUrl: { type: String, default: '', trim: true },
        emblemUrl: { type: String, default: '', trim: true },
      },
    },
  },
  { timestamps: true }
);

export const SiteConfig = mongoose.model<ISiteConfig>('SiteConfig', SiteConfigSchema);
