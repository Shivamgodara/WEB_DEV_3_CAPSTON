import mongoose, { type Document, Schema, type Types } from 'mongoose';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface IBooking extends Document {
  participantId: Types.ObjectId;
  eventId: Types.ObjectId;
  bookingId: string;
  quantity: number;
  totalAmount: number;
  bookingStatus: BookingStatus;
  bookingDate: Date;
  attendeeName: string;
  attendeeEmail: string;
  paymentMode: 'demo_card' | 'demo_upi' | 'free';
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    participantId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Participant reference is required'],
      index: true,
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required'],
      index: true,
    },
    bookingId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Ticket quantity is required'],
      min: [1, 'Must book at least 1 ticket'],
      max: [10, 'Maximum 10 tickets per booking'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Total amount cannot be negative'],
    },
    bookingStatus: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
      index: true,
    },
    bookingDate: {
      type: Date,
      default: Date.now,
    },
    attendeeName: {
      type: String,
      required: [true, 'Attendee name is required'],
      trim: true,
    },
    attendeeEmail: {
      type: String,
      required: [true, 'Attendee email is required'],
      lowercase: true,
      trim: true,
    },
    paymentMode: {
      type: String,
      enum: ['demo_card', 'demo_upi', 'free'],
      default: 'demo_card',
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate confirmed bookings by the same participant for the same event
bookingSchema.index(
  { participantId: 1, eventId: 1 },
  {
    unique: true,
    partialFilterExpression: { bookingStatus: 'confirmed' },
  }
);

export const Booking = mongoose.models.Booking || mongoose.model<IBooking>('Booking', bookingSchema);
