import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAiAnalysis {
  riskLevel: 'safe' | 'caution' | 'danger';
  score: number;
  redFlags: string[];
  greenFlags: string[];
  recommendation: string;
  nextSteps: string[];
  documentsAnalyzed?: number;
}

export interface IFraudReport extends Document {
  listingId?: mongoose.Types.ObjectId;
  documentsUploaded: string[];
  propertyType: 'housing' | 'campus-shop' | 'town-shop';
  userDescription?: string;
  engisResult?: string;
  aiAnalysis?: IAiAnalysis;
  paid: boolean;
  createdAt: Date;
}

const FraudReportSchema = new Schema<IFraudReport>({
  listingId: { type: Schema.Types.ObjectId, ref: 'Listing' },
  documentsUploaded: [{ type: String }],
  propertyType: {
    type: String,
    enum: ['housing', 'campus-shop', 'town-shop'],
    required: true,
  },
  userDescription: { type: String, maxlength: 5000 },
  engisResult: { type: String, maxlength: 3000 },
  aiAnalysis: {
    riskLevel: { type: String, enum: ['safe', 'caution', 'danger'] },
    score: { type: Number },
    redFlags: [{ type: String }],
    greenFlags: [{ type: String }],
    recommendation: { type: String },
    nextSteps: [{ type: String }],
    documentsAnalyzed: { type: Number, default: 0 },
  },
  paid: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, index: true },
});

const FraudReport: Model<IFraudReport> =
  mongoose.models.FraudReport ??
  mongoose.model<IFraudReport>('FraudReport', FraudReportSchema);

export default FraudReport;
