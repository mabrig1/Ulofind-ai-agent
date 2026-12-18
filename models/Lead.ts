import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILead extends Document {
  listingId?: mongoose.Types.ObjectId;
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string;
  message?: string;
  contacted: boolean;
  createdAt: Date;
}

const LeadSchema = new Schema<ILead>({
  listingId: { type: Schema.Types.ObjectId, ref: 'Listing', index: true },
  buyerName: { type: String, required: true, trim: true, maxlength: 100 },
  buyerPhone: { type: String, required: true, trim: true, maxlength: 30 },
  buyerEmail: { type: String, trim: true, maxlength: 120 },
  message: { type: String, trim: true, maxlength: 2000 },
  contacted: { type: Boolean, default: false, index: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

const Lead: Model<ILead> =
  mongoose.models.Lead ?? mongoose.model<ILead>('Lead', LeadSchema);

export default Lead;
