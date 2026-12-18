// Shared domain types. API responses keep the `_id` field the UI already uses.

export const LISTING_CATEGORIES = ['housing', 'town-shop', 'campus-shop'] as const;
export type ListingCategory = (typeof LISTING_CATEGORIES)[number];

export const PRICE_TYPES = ['per-year', 'per-month'] as const;
export type PriceType = (typeof PRICE_TYPES)[number];

export const HOUSING_TYPES = [
  'room',
  'self-contained',
  'room-and-parlour',
  'flat',
  'apartment',
  'boys-quarter',
  'mini-flat',
] as const;
export type HousingType = (typeof HOUSING_TYPES)[number];

export const TOWN_AREAS = [
  'ogige-market',
  'international-market',
  'university-road',
  'hilltop',
  'odim',
  'town-center',
  'enugu-road',
  'other',
] as const;
export type TownArea = (typeof TOWN_AREAS)[number];

export const CAMPUS_ZONES = [
  'SUB',
  'faculty-canteen',
  'hostel-area',
  'library-axis',
  'engineering-area',
  'medical-area',
  'main-gate',
  'back-gate',
  'sports-complex',
  'other',
] as const;
export type CampusZone = (typeof CAMPUS_ZONES)[number];

export const PROPERTY_TYPES = ['housing', 'campus-shop', 'town-shop'] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export interface Listing {
  _id: string;
  category: ListingCategory;
  title: string;
  description?: string;
  price: number;
  priceType: PriceType;
  negotiable: boolean;

  housingType?: HousingType;
  furnished: boolean;
  nearUNN: boolean;
  distanceFromGate?: string;
  amenities: string[];
  location?: string;

  townArea?: TownArea;
  shopType?: string;

  campusZone?: CampusZone;
  allocationLetterAvailable: boolean;

  photos: string[];
  agentName: string;
  agentPhone: string;
  agentWhatsApp?: string;
  agentEmail?: string;
  available: boolean;
  featured: boolean;
  verified: boolean;
  views: number;
  postedAt: string;
  expiresAt?: string;
}

export interface Lead {
  _id: string;
  listingId?: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string;
  message?: string;
  contacted: boolean;
  createdAt: string;
}

export interface AiAnalysis {
  riskLevel: 'safe' | 'caution' | 'danger';
  score: number;
  redFlags: string[];
  greenFlags: string[];
  recommendation: string;
  nextSteps: string[];
  documentsAnalyzed?: number;
}

export interface FraudReport {
  _id: string;
  listingId?: string;
  documentsUploaded: string[];
  propertyType: PropertyType;
  userDescription?: string;
  engisResult?: string;
  aiAnalysis?: AiAnalysis;
  paid: boolean;
  createdAt: string;
}
