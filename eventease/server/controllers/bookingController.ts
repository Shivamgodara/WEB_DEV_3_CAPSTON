import crypto from 'node:crypto';
import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { Booking } from '../models/Booking.ts';
import { Event } from '../models/Event.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { RECEIPTS_DIR, writeTextFile } from '../utils/fileHelper.ts';
import { appendAuditLog } from '../utils/logger.ts';

function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `EVT-${year}-${suffix}`;
}

export async function createBooking(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const { eventId, quantity, attendeeName, attendeeEmail, paymentMode } = req.body as Record<
      string,
      unknown
    >;

    if (typeof eventId !== 'string' || !mongoose.Types.ObjectId.isValid(eventId)) {
      next(new AppError('Valid eventId is required.', 400));
      return;
    }

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1 || parsedQuantity > 10) {
      next(new AppError('Ticket quantity must be a whole number between 1 and 10.', 400));
      return;
    }

    // Prevent duplicate active booking for the same participant and event
    const duplicateBooking = await Booking.findOne({
      participantId: req.user.id,
      eventId,
      bookingStatus: 'confirmed',
    });

    if (duplicateBooking) {
      next(
        new AppError(
          `You already have an active confirmed booking (${duplicateBooking.bookingId}) for this event.`,
          409
        )
      );
      return;
    }

    // Atomic seat decrement to prevent over-capacity race conditions
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: 'approved',
        availableSeats: { $gte: parsedQuantity },
      },
      {
        $inc: { availableSeats: -parsedQuantity },
      },
      { new: true }
    );

    if (!updatedEvent) {
      const existingEvent = await Event.findById(eventId);
      if (!existingEvent) {
        next(new AppError('Event not found.', 404));
        return;
      }
      if (existingEvent.status !== 'approved') {
        next(new AppError('Bookings are only open for approved events.', 400));
        return;
      }
      next(
        new AppError(
          `Only ${existingEvent.availableSeats} seat(s) remaining for this event.`,
          400
        )
      );
      return;
    }

    const totalAmount = Number((updatedEvent.ticketPrice * parsedQuantity).toFixed(2));
    const bookingId = generateBookingCode();
    const resolvedPaymentMode =
      updatedEvent.ticketPrice === 0
        ? 'free'
        : paymentMode === 'demo_upi'
          ? 'demo_upi'
          : 'demo_card';

    try {
      const booking = await Booking.create({
        participantId: req.user.id,
        eventId: updatedEvent._id,
        bookingId,
        quantity: parsedQuantity,
        totalAmount,
        bookingStatus: 'confirmed',
        bookingDate: new Date(),
        attendeeName:
          typeof attendeeName === 'string' && attendeeName.trim()
            ? attendeeName.trim()
            : req.user.name,
        attendeeEmail:
          typeof attendeeEmail === 'string' && attendeeEmail.trim()
            ? attendeeEmail.trim().toLowerCase()
            : req.user.email,
        paymentMode: resolvedPaymentMode,
      });

      await writeTextFile(
        RECEIPTS_DIR,
        `${bookingId}.json`,
        JSON.stringify(
          {
            bookingId,
            eventTitle: updatedEvent.title,
            eventDate: updatedEvent.eventDate,
            location: updatedEvent.location,
            attendeeName: booking.attendeeName,
            attendeeEmail: booking.attendeeEmail,
            quantity: booking.quantity,
            totalAmount: booking.totalAmount,
            paymentMode: booking.paymentMode,
            issuedAt: booking.bookingDate,
          },
          null,
          2
        )
      );

      await appendAuditLog({
        action: 'BOOKING_CREATED',
        actorId: req.user.id,
        actorRole: req.user.role,
        details: `Confirmed booking ${bookingId} for ${parsedQuantity} ticket(s) on event ${updatedEvent._id.toString()}`,
      });

      const populatedBooking = await Booking.findById(booking._id).populate(
        'eventId',
        'title category location eventDate startTime endTime ticketPrice eventImage status'
      );

      res.status(201).json({
        success: true,
        booking: populatedBooking,
      });
    } catch (bookingErr) {
      // Rollback atomic seat decrement if booking insert failed
      await Event.findByIdAndUpdate(updatedEvent._id, {
        $inc: { availableSeats: parsedQuantity },
      });
      throw bookingErr;
    }
  } catch (err) {
    next(err);
  }
}

export async function getMyBookings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const bookings = await Booking.find({ participantId: req.user.id })
      .populate(
        'eventId',
        'title category location eventDate startTime endTime ticketPrice eventImage status'
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOrganizerBookings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const organizerEvents = await Event.find({ organizerId: req.user.id }).select('_id title');
    const eventIds = organizerEvents.map((e) => e._id);

    const filter: Record<string, unknown> = { eventId: { $in: eventIds } };
    if (typeof req.query.eventId === 'string' && mongoose.Types.ObjectId.isValid(req.query.eventId)) {
      const requestedId = req.query.eventId;
      const ownsEvent = eventIds.some((id) => id.toString() === requestedId);
      if (!ownsEvent && req.user.role !== 'admin') {
        next(new AppError('You do not have permission to view participants for this event.', 403));
        return;
      }
      filter.eventId = requestedId;
    }

    const bookings = await Booking.find(filter)
      .populate('participantId', 'name email phone')
      .populate('eventId', 'title category location eventDate startTime ticketPrice')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const { id } = req.params;
    const bookingQuery = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { bookingId: id };

    const booking = await Booking.findOne(bookingQuery)
      .populate('participantId', 'name email phone')
      .populate(
        'eventId',
        'title category location eventDate startTime endTime ticketPrice eventImage organizerId status'
      );

    if (!booking) {
      next(new AppError('Booking not found.', 404));
      return;
    }

    const participantOwner =
      booking.participantId &&
      '_id' in booking.participantId &&
      booking.participantId._id.toString() === req.user.id;
    const eventObj = booking.eventId as unknown as { organizerId?: mongoose.Types.ObjectId } | null;
    const eventOwner = eventObj?.organizerId?.toString() === req.user.id;

    if (!participantOwner && !eventOwner && req.user.role !== 'admin') {
      next(new AppError('You are not authorized to view this booking.', 403));
      return;
    }

    res.status(200).json({
      success: true,
      booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBooking(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      next(new AppError('Invalid booking ID.', 400));
      return;
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      next(new AppError('Booking not found.', 404));
      return;
    }

    if (booking.participantId.toString() !== req.user.id && req.user.role !== 'admin') {
      next(new AppError('You are not authorized to cancel another user’s booking.', 403));
      return;
    }

    if (booking.bookingStatus === 'cancelled') {
      next(new AppError('This booking has already been cancelled.', 400));
      return;
    }

    const event = await Event.findById(booking.eventId);
    if (event && event.status === 'completed') {
      next(new AppError('Completed events cannot be cancelled.', 400));
      return;
    }

    const updatedBooking = await Booking.findOneAndUpdate(
      { _id: booking._id, bookingStatus: 'confirmed' },
      { $set: { bookingStatus: 'cancelled', cancelledAt: new Date() } },
      { new: true }
    ).populate(
      'eventId',
      'title category location eventDate startTime endTime ticketPrice eventImage status'
    );

    if (!updatedBooking) {
      next(new AppError('Booking could not be cancelled.', 400));
      return;
    }

    if (event) {
      await Event.findByIdAndUpdate(event._id, {
        $inc: { availableSeats: booking.quantity },
      });
    }

    await appendAuditLog({
      action: 'BOOKING_CANCELLED',
      actorId: req.user.id,
      actorRole: req.user.role,
      details: `Cancelled booking ${booking.bookingId} (${booking.quantity} seats restored)`,
    });

    res.status(200).json({
      success: true,
      message: 'Booking cancelled and seats restored.',
      booking: updatedBooking,
    });
  } catch (err) {
    next(err);
  }
}
