import mongoose, { type Document, Schema, type Types } from 'mongoose';

export type EventCategory =
  | 'Technology'
  | 'Music'
  | 'Design'
  | 'Business'
  | 'Workshop'
  | 'Sports'
  | 'Arts';

export type EventStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed';

export interface IEvent extends Document {
  organizerId: Types.ObjectId;
  organizerProfileId?: Types.ObjectId;
  title: string;
  description: string;
  category: EventCategory;
  location: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
  eventImage: string;
  status: EventStatus;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    organizerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Organizer reference is required'],
      index: true,
    },
    organizerProfileId: {
      type: Schema.Types.ObjectId,
      ref: 'Organizer',
    },
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Event title must be at least 3 characters'],
      maxlength: [140, 'Event title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [15, 'Description must be at least 15 characters'],
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    category: {
      type: String,
      enum: ['Technology', 'Music', 'Design', 'Business', 'Workshop', 'Sports', 'Arts'],
      required: [true, 'Event category is required'],
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Event location is required'],
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
      index: true,
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true,
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Ticket price cannot be negative'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats capacity is required'],
      min: [1, 'Total seats must be at least 1'],
      max: [100000, 'Total seats cannot exceed 100,000'],
    },
    availableSeats: {
      type: Number,
      required: true,
      min: [0, 'Available seats cannot be negative'],
    },
    eventImage: {
      type: String,
      default: '/src/assets/images/event_tech_summit_1796044384871.jpg',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled', 'completed'],
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [400, 'Rejection reason cannot exceed 400 characters'],
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ title: 'text', description: 'text', location: 'text' });

export const Event = mongoose.models.Event || mongoose.model<IEvent>('Event', eventSchema);
