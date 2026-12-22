import type { BilingualText } from '../i18n/translations';

export interface RoomImage {
  url: string;
  publicId: string;
  isPlaceholder: boolean;
  alt: BilingualText;
}

export interface RoomCategory {
  _id: string;
  slug: 'ac' | 'non-ac';
  name: BilingualText;
  description: BilingualText;
  pricePerNight: number | null;
  totalCount: number;
  availableCount: number;
  bookedCount: number;
  maintenanceCount: number;
  availabilityStatus: 'available' | 'limited' | 'booked' | 'maintenance';
  images: RoomImage[];
  displayOrder: number;
  isActive: boolean;
}

export interface Facility {
  _id: string;
  key: string;
  title: BilingualText;
  description: BilingualText;
  icon: string;
  isActive: boolean;
  displayOrder: number;
}

export interface NearbyPlace {
  _id: string;
  name: BilingualText;
  description: BilingualText;
  distanceText: string;
  isDistanceVerified: boolean;
  mapsUrl: string;
  imageUrl: string;
  publicId: string;
  isPlaceholder: boolean;
  isPublished: boolean;
  displayOrder: number;
}

export type GalleryCategory = 'exterior' | 'rooms' | 'surroundings' | 'amenities';

export interface GalleryItem {
  _id: string;
  title: BilingualText;
  description: BilingualText;
  category: GalleryCategory;
  imageUrl: string;
  publicId: string;
  isPlaceholder: boolean;
  isPublished: boolean;
  displayOrder: number;
}

export interface SiteContent {
  heroHeading: BilingualText;
  tagline: BilingualText;
  heroSubtitle: BilingualText;
  galleryHeading: BilingualText;
  gallerySubtitle: BilingualText;
  aboutHeading: BilingualText;
  aboutBody: BilingualText;
  aboutSecondaryBody: BilingualText;
  contactDescription: BilingualText;
  footerNote: BilingualText;
}

export interface PropertySettings {
  guestHouseName: BilingualText;
  address: BilingualText;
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
}

export interface PublicSiteData {
  content: SiteContent | null;
  settings: PropertySettings | null;
  rooms: RoomCategory[];
  facilities: Facility[];
  nearbyPlaces: NearbyPlace[];
  gallery: GalleryItem[];
}

export type EnquiryStatus = 'New' | 'Contacted' | 'Confirmed' | 'Cancelled' | 'Completed';

export interface EnquiryRecord {
  _id: string;
  fullName: string;
  mobile: string;
  checkIn: string;
  checkOut: string;
  roomType: 'ac' | 'non-ac';
  numRooms: number;
  numGuests: number;
  specialRequests: string;
  language: 'en' | 'hi';
  status: EnquiryStatus;
  ownerNotes: string;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'staff';
}
