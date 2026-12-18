import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IListing extends Document {
  category: 'housing' | 'town-shop' | 'campus-shop';
  title: string;
  description?: string;
  price: number;
  priceType: 'per-year' | 'per-month';
  negotiable: boolean;

  // Housing
  housingType?:
    | 'room'
    | 'self-contained'
    | 'room-and-parlour'
    | 'flat'
    | 'apartment'
    | 'boys-quarter'
    | 'mini-flat';
  furnished?: boolean;
  nearUNN?: boolean;
  distanceFromGate?: string;
  amenities?: string[];
  location?: string;

  // Town shop
  townArea?:
    | 'ogige-market'
    | 'international-market'
    | 'university-road'
    | 'hilltop'
    | 'odim'
    | 'town-center'
    | 'enugu-road'
    | 'other';
  shopType?: string;

  // Campus shop
  campusZone?:
    | 'SUB'
    | 'faculty-canteen'
    | 'hostel-area'
    | 'library-axis'
    | 'engineering-area'
    | 'medical-area'
    | 'main-gate'
    | 'back-gate'
    | 'sports-complex'
    | 'other';
  allocationLetterAvailable?: boolean;

  // Common
  photos: string[];
  agentName: string;
  agentPhone: string;
  agentWhatsApp?: string;
  agentEmail?: string;
  available: boolean;
  featured: boolean;
  verified: boolean;
  views: number;
  postedAt: Date;
  expiresAt?: Date;
}

const ListingSchema = new Schema<IListing>({
  category: {
    type: String,
    enum: ['housing', 'town-shop', 'campus-shop'],
    required: true,
    index: true,
  },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 4000 },
  price: { type: Number, required: true, min: 0, index: true },
  priceType: { type: String, enum: ['per-year', 'per-month'], default: 'per-year' },
  negotiable: { type: Boolean, default: false },

  // Housing fields
  housingType: {
    type: String,
    enum: [
      'room',
      'self-contained',
      'room-and-parlour',
      'flat',
      'apartment',
      'boys-quarter',
      'mini-flat',
    ],
  },
  furnished: { type: Boolean, default: false },
  nearUNN: { type: Boolean, default: false },
  distanceFromGate: { type: String, trim: true, maxlength: 100 },
  amenities: [{ type: String }],
  location: { type: String, trim: true, index: true },

  // Town shop fields
  townArea: {
    type: String,
    enum: [
      'ogige-market',
      'international-market',
      'university-road',
      'hilltop',
      'odim',
      'town-center',
      'enugu-road',
      'other',
    ],
  },
  shopType: { type: String, trim: true, maxlength: 100 },

  // Campus shop fields
  campusZone: {
    type: String,
    enum: [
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
    ],
  },
  allocationLetterAvailable: { type: Boolean, default: false },

  // Common fields
  photos: [{ type: String }],
  agentName: { type: String, required: true, trim: true, maxlength: 100 },
  agentPhone: { type: String, required: true, trim: true, maxlength: 30 },
  agentWhatsApp: { type: String, trim: true, maxlength: 30 },
  agentEmail: { type: String, trim: true, maxlength: 120 },
  available: { type: Boolean, default: true, index: true },
  featured: { type: Boolean, default: false },
  verified: { type: Boolean, default: false },
  views: { type: Number, default: 0 },
  postedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date },
});

ListingSchema.index({ category: 1, available: 1, featured: -1, postedAt: -1 });
ListingSchema.index({ title: 'text', description: 'text', location: 'text', shopType: 'text' });

const Listing: Model<IListing> =
  mongoose.models.Listing ?? mongoose.model<IListing>('Listing', ListingSchema);

export default Listing;
