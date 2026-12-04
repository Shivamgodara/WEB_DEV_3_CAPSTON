import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Booking } from '../models/Booking.ts';
import { Event } from '../models/Event.ts';
import { Organizer } from '../models/Organizer.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { deleteUploadedEventImage } from '../utils/fileHelper.ts';
import { appendAuditLog } from '../utils/logger.ts';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createEvent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const {
      title,
      description,
      category,
      location,
      eventDate,
      startTime,
      endTime,
      ticketPrice,
      totalSeats,
      presetImage,
    } = req.body as Record<string, unknown>;

    const parsedSeats = Number(totalSeats);
    const parsedPrice = Number(ticketPrice ?? 0);

    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      next(new AppError('Total seats must be a whole number greater than 0.', 400));
      return;
    }

    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      next(new AppError('Ticket price must be 0 or greater.', 400));
      return;
    }

    let organizerProfile = await Organizer.findOne({ userId: req.user.id });
    if (!organizerProfile && req.user.role === 'organizer') {
      organizerProfile = await Organizer.create({
        userId: req.user.id,
        organizationName: `${req.user.name} Events`,
        contactEmail: req.user.email,
      });
    }

    let eventImage = '/src/assets/images/event_tech_summit_1796044384871.jpg';
    if (req.file) {
      eventImage = `/uploads/events/${req.file.filename}`;
    } else if (
      typeof presetImage === 'string' &&
      presetImage.startsWith('/src/assets/images/')
    ) {
      eventImage = presetImage;
    }

    const newEvent = await Event.create({
      organizerId: req.user.id,
      organizerProfileId: organizerProfile?._id,
      title: typeof title === 'string' ? title.trim() : '',
      description: typeof description === 'string' ? description.trim() : '',
      category,
      location: typeof location === 'string' ? location.trim() : '',
      eventDate,
      startTime: typeof startTime === 'string' ? startTime.trim() : '',
      endTime: typeof endTime === 'string' ? endTime.trim() : '',
      ticketPrice: parsedPrice,
      totalSeats: parsedSeats,
      availableSeats: parsedSeats,
      eventImage,
      status: req.user.role === 'admin' ? 'approved' : 'pending',
    });

    await appendAuditLog({
      action: 'EVENT_CREATED',
      actorId: req.user.id,
      actorRole: req.user.role,
      details: `Created event "${newEvent.title}" (${newEvent._id.toString()})`,
    });

    res.status(201).json({
      success: true,
      event: newEvent,
    });
  } catch (err) {
    if (req.file) {
      await deleteUploadedEventImage(`/uploads/events/${req.file.filename}`);
    }
    next(err);
  }
}

export async function getEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const { search, category, location, status, mine } = req.query as Record<string, string | undefined>;

    const filter: Record<string, unknown> = {};

    if (mine === 'true' && authReq.user) {
      filter.organizerId = authReq.user.id;
      if (status && status !== 'all') {
        filter.status = status;
      }
    } else if (authReq.user?.role === 'admin' && status) {
      if (status !== 'all') {
        filter.status = status;
      }
    } else {
      filter.status = 'approved';
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (location && location.trim()) {
      filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };
    }

    if (search && search.trim()) {
      const rx = { $regex: escapeRegex(search.trim()), $options: 'i' };
      filter.$or = [{ title: rx }, { description: rx }, { location: rx }, { category: rx }];
    }

    const events = await Event.find(filter)
      .populate('organizerId', 'name email')
      .populate('organizerProfileId', 'organizationName city verified')
      .sort({ eventDate: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (err) {
    next(err);
  }
}

export async function getEventById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      next(new AppError('Invalid event ID.', 400));
      return;
    }

    const event = await Event.findById(id)
      .populate('organizerId', 'name email')
      .populate('organizerProfileId', 'organizationName bio website city contactEmail verified');

    if (!event) {
      next(new AppError('Event not found.', 404));
      return;
    }

    const isOwner = authReq.user && event.organizerId._id.toString() === authReq.user.id;
    const isAdmin = authReq.user?.role === 'admin';

    if (event.status !== 'approved' && !isOwner && !isAdmin) {
      next(new AppError('This event is not publicly available yet.', 403));
      return;
    }

    res.status(200).json({
      success: true,
      event,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEvent(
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
      next(new AppError('Invalid event ID.', 400));
      return;
    }

    const event = await Event.findById(id);
    if (!event) {
      next(new AppError('Event not found.', 404));
      return;
    }

    const isOwner = event.organizerId.toString() === req.user.id;
    if (!isOwner && req.user.role !== 'admin') {
      next(new AppError('You are not authorized to modify another organizer’s event.', 403));
      return;
    }

    const {
      title,
      description,
      category,
      location,
      eventDate,
      startTime,
      endTime,
      ticketPrice,
      totalSeats,
      status,
      presetImage,
    } = req.body as Record<string, unknown>;

    const bookedSeats = event.totalSeats - event.availableSeats;

    if (totalSeats !== undefined) {
      const parsedTotal = Number(totalSeats);
      if (!Number.isInteger(parsedTotal) || parsedTotal < bookedSeats || parsedTotal < 1) {
        next(
          new AppError(
            `Total seats cannot be reduced below the ${bookedSeats} seats already booked.`,
            400
          )
        );
        return;
      }
      event.totalSeats = parsedTotal;
      event.availableSeats = parsedTotal - bookedSeats;
    }

    if (ticketPrice !== undefined) {
      const parsedPrice = Number(ticketPrice);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        next(new AppError('Ticket price must be 0 or greater.', 400));
        return;
      }
      event.ticketPrice = parsedPrice;
    }

    if (typeof title === 'string' && title.trim()) event.title = title.trim();
    if (typeof description === 'string' && description.trim()) event.description = description.trim();
    if (typeof category === 'string' && category.trim()) event.category = category as typeof event.category;
    if (typeof location === 'string' && location.trim()) event.location = location.trim();
    if (eventDate) event.eventDate = new Date(String(eventDate));
    if (typeof startTime === 'string' && startTime.trim()) event.startTime = startTime.trim();
    if (typeof endTime === 'string' && endTime.trim()) event.endTime = endTime.trim();

    // Organizers can mark own event cancelled or completed, but cannot self-approve
    if (typeof status === 'string') {
      if (req.user.role === 'admin') {
        event.status = status as typeof event.status;
      } else if (status === 'cancelled' || status === 'completed') {
        event.status = status;
      }
    }

    if (req.file) {
      const oldImage = event.eventImage;
      event.eventImage = `/uploads/events/${req.file.filename}`;
      if (oldImage && oldImage !== event.eventImage) {
        await deleteUploadedEventImage(oldImage);
      }
    } else if (
      typeof presetImage === 'string' &&
      presetImage.startsWith('/src/assets/images/')
    ) {
      const oldImage = event.eventImage;
      event.eventImage = presetImage;
      if (oldImage && oldImage.startsWith('/uploads/events/')) {
        await deleteUploadedEventImage(oldImage);
      }
    }

    await event.save();

    await appendAuditLog({
      action: 'EVENT_UPDATED',
      actorId: req.user.id,
      actorRole: req.user.role,
      details: `Updated event "${event.title}" (${event._id.toString()})`,
    });

    res.status(200).json({
      success: true,
      event,
    });
  } catch (err) {
    if (req.file) {
      await deleteUploadedEventImage(`/uploads/events/${req.file.filename}`);
    }
    next(err);
  }
}

export async function deleteEvent(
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
      next(new AppError('Invalid event ID.', 400));
      return;
    }

    const event = await Event.findById(id);
    if (!event) {
      next(new AppError('Event not found.', 404));
      return;
    }

    const isOwner = event.organizerId.toString() === req.user.id;
    if (!isOwner && req.user.role !== 'admin') {
      next(new AppError('You are not authorized to delete another organizer’s event.', 403));
      return;
    }

    const activeBookingsCount = await Booking.countDocuments({
      eventId: event._id,
      bookingStatus: 'confirmed',
    });

    if (activeBookingsCount > 0 && req.user.role !== 'admin') {
      next(
        new AppError(
          'Cannot delete an event with active confirmed bookings. Cancel the event status instead.',
          400
        )
      );
      return;
    }

    await deleteUploadedEventImage(event.eventImage);
    await Booking.deleteMany({ eventId: event._id });
    await Event.findByIdAndDelete(event._id);

    await appendAuditLog({
      action: 'EVENT_DELETED',
      actorId: req.user.id,
      actorRole: req.user.role,
      details: `Deleted event "${event.title}" (${event._id.toString()})`,
    });

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}
