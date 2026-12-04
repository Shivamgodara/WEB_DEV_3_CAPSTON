import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { Booking } from '../models/Booking.ts';
import { Event } from '../models/Event.ts';
import { Organizer } from '../models/Organizer.ts';
import { User } from '../models/User.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { deleteUploadedEventImage } from '../utils/fileHelper.ts';
import { appendAuditLog, readRecentAuditLogs } from '../utils/logger.ts';

export async function getAdminDashboard(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [
      totalUsers,
      totalOrganizers,
      totalEvents,
      pendingEvents,
      approvedEvents,
      totalBookings,
      confirmedBookings,
      allConfirmedBookings,
      allEvents,
    ] = await Promise.all([
      User.countDocuments(),
      Organizer.countDocuments(),
      Event.countDocuments(),
      Event.countDocuments({ status: 'pending' }),
      Event.countDocuments({ status: 'approved' }),
      Booking.countDocuments(),
      Booking.countDocuments({ bookingStatus: 'confirmed' }),
      Booking.find({ bookingStatus: 'confirmed' }).select('totalAmount quantity bookingDate'),
      Event.find().select('category status totalSeats availableSeats'),
    ]);

    const totalRevenue = allConfirmedBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalTicketsSold = allConfirmedBookings.reduce((sum, b) => sum + b.quantity, 0);

    const categoryMap = new Map<string, { category: string; events: number; seatsSold: number }>();
    for (const ev of allEvents) {
      const current = categoryMap.get(ev.category) || {
        category: ev.category,
        events: 0,
        seatsSold: 0,
      };
      current.events += 1;
      current.seatsSold += Math.max(0, ev.totalSeats - ev.availableSeats);
      categoryMap.set(ev.category, current);
    }

    const monthlyMap = new Map<string, { month: string; bookings: number; revenue: number }>();
    for (const bk of allConfirmedBookings) {
      const date = new Date(bk.bookingDate);
      const label = date.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      const current = monthlyMap.get(label) || { month: label, bookings: 0, revenue: 0 };
      current.bookings += bk.quantity;
      current.revenue += bk.totalAmount;
      monthlyMap.set(label, current);
    }

    const auditLogs = await readRecentAuditLogs(15);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalOrganizers,
        totalEvents,
        pendingEvents,
        approvedEvents,
        totalBookings,
        confirmedBookings,
        totalTicketsSold,
        totalRevenue,
      },
      categoryBreakdown: Array.from(categoryMap.values()),
      monthlyTrends: Array.from(monthlyMap.values()),
      auditLogs,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllUsers(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const users = await User.find()
      .select('name email role phone createdAt')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllEventsAdmin(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const events = await Event.find()
      .populate('organizerId', 'name email')
      .populate('organizerProfileId', 'organizationName city')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllBookingsAdmin(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bookings = await Booking.find()
      .populate('participantId', 'name email')
      .populate('eventId', 'title category location eventDate ticketPrice')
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

export async function approveOrRejectEvent(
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
    const { status, rejectionReason } = req.body as Record<string, unknown>;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      next(new AppError('Invalid event ID.', 400));
      return;
    }

    if (status !== 'approved' && status !== 'rejected') {
      next(new AppError('Approval status must be either "approved" or "rejected".', 400));
      return;
    }

    const event = await Event.findByIdAndUpdate(
      id,
      {
        $set: {
          status,
          rejectionReason:
            status === 'rejected' && typeof rejectionReason === 'string'
              ? rejectionReason.trim()
              : undefined,
        },
      },
      { new: true }
    ).populate('organizerId', 'name email');

    if (!event) {
      next(new AppError('Event not found.', 404));
      return;
    }

    await appendAuditLog({
      action: status === 'approved' ? 'EVENT_APPROVED' : 'EVENT_REJECTED',
      actorId: req.user.id,
      actorRole: 'admin',
      details: `${status.toUpperCase()} event "${event.title}" (${event._id.toString()})`,
    });

    res.status(200).json({
      success: true,
      event,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventAdmin(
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

    await deleteUploadedEventImage(event.eventImage);
    await Booking.deleteMany({ eventId: event._id });
    await Event.findByIdAndDelete(event._id);

    await appendAuditLog({
      action: 'ADMIN_EVENT_DELETED',
      actorId: req.user.id,
      actorRole: 'admin',
      details: `Admin deleted event "${event.title}" (${event._id.toString()})`,
    });

    res.status(200).json({
      success: true,
      message: 'Event and associated records removed.',
    });
  } catch (err) {
    next(err);
  }
}
