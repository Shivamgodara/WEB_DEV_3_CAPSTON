import type { NextFunction, Response } from 'express';
import { Booking } from '../models/Booking.ts';
import { Event } from '../models/Event.ts';
import { Organizer } from '../models/Organizer.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';

export async function getMyOrganizerProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    const profile = await Organizer.findOne({ userId: req.user.id });
    res.status(200).json({
      success: true,
      profile,
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertOrganizerProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const { organizationName, bio, website, contactEmail, contactPhone, city } = req.body as Record<
      string,
      unknown
    >;

    if (typeof organizationName !== 'string' || !organizationName.trim()) {
      next(new AppError('Organization name is required.', 400));
      return;
    }

    let safeWebsite = '';
    if (typeof website === 'string' && website.trim()) {
      const trimmed = website.trim();
      try {
        const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          safeWebsite = parsed.toString();
        }
      } catch {
        next(new AppError('Please enter a valid website URL.', 400));
        return;
      }
    }

    const profile = await Organizer.findOneAndUpdate(
      { userId: req.user.id },
      {
        $set: {
          userId: req.user.id,
          organizationName: organizationName.trim(),
          bio: typeof bio === 'string' ? bio.trim() : '',
          website: safeWebsite,
          contactEmail:
            typeof contactEmail === 'string' && contactEmail.trim()
              ? contactEmail.trim().toLowerCase()
              : req.user.email,
          contactPhone: typeof contactPhone === 'string' ? contactPhone.trim() : '',
          city: typeof city === 'string' ? city.trim() : '',
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      profile,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOrganizerStats(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const events = await Event.find({ organizerId: req.user.id }).sort({ eventDate: 1 });
    const eventIds = events.map((e) => e._id);

    const bookings = await Booking.find({
      eventId: { $in: eventIds },
      bookingStatus: 'confirmed',
    });

    const totalEvents = events.length;
    const approvedEvents = events.filter((e) => e.status === 'approved').length;
    const pendingEvents = events.filter((e) => e.status === 'pending').length;
    const totalTicketsSold = bookings.reduce((sum, b) => sum + b.quantity, 0);
    const totalRevenue = bookings.reduce((sum, b) => sum + b.totalAmount, 0);

    const eventPerformance = events.map((ev) => {
      const evBookings = bookings.filter((b) => b.eventId.toString() === ev._id.toString());
      const ticketsSold = evBookings.reduce((sum, b) => sum + b.quantity, 0);
      const revenue = evBookings.reduce((sum, b) => sum + b.totalAmount, 0);
      return {
        eventId: ev._id.toString(),
        title: ev.title.length > 22 ? `${ev.title.slice(0, 22)}...` : ev.title,
        ticketsSold,
        availableSeats: ev.availableSeats,
        totalSeats: ev.totalSeats,
        revenue,
      };
    });

    res.status(200).json({
      success: true,
      stats: {
        totalEvents,
        approvedEvents,
        pendingEvents,
        totalTicketsSold,
        totalRevenue,
      },
      eventPerformance,
      events,
    });
  } catch (err) {
    next(err);
  }
}
