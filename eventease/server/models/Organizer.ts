import mongoose, { type Document, Schema, type Types } from 'mongoose';

export interface IOrganizer extends Document {
  userId: Types.ObjectId;
  organizationName: string;
  bio: string;
  website?: string;
  contactEmail: string;
  contactPhone?: string;
  city?: string;
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const organizerSchema = new Schema<IOrganizer>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    organizationName: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      maxlength: [120, 'Organization name cannot exceed 120 characters'],
    },
    bio: {
      type: String,
      trim: true,
      default: 'Independent event organizer on EventEase.',
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
    },
    website: {
      type: String,
      trim: true,
      maxlength: [250, 'Website URL cannot exceed 250 characters'],
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required'],
      lowercase: true,
      trim: true,
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: [24, 'Contact phone cannot exceed 24 characters'],
    },
    city: {
      type: String,
      trim: true,
      maxlength: [80, 'City cannot exceed 80 characters'],
    },
    verified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const Organizer =
  mongoose.models.Organizer || mongoose.model<IOrganizer>('Organizer', organizerSchema);
