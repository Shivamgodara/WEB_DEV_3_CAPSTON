export type UserRole = 'admin' | 'organizer' | 'participant';

export type EventCategory =
  | 'Technology'
  | 'Music'
  | 'Design'
  | 'Business'
  | 'Workshop'
  | 'Sports'
  | 'Arts';

export type EventStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed';

export interface OrganizerProfile {
  _id: string;
  userId: string;
  organizationName: string;
  bio: string;
  website?: string;
  contactEmail: string;
  contactPhone?: string;
  city?: string;
  verified: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  createdAt?: string;
  organizerProfile?: OrganizerProfile | null;
}

export interface EventItem {
  _id: string;
  organizerId: {
    _id: string;
    name: string;
    email: string;
  } | string;
  organizerProfileId?: OrganizerProfile;
  title: string;
  description: string;
  category: EventCategory;
  location: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
  eventImage: string;
  status: EventStatus;
  rejectionReason?: string;
  createdAt: string;
}

export interface BookingItem {
  _id: string;
  participantId: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
  } | string;
  eventId: EventItem | string;
  bookingId: string;
  quantity: number;
  totalAmount: number;
  bookingStatus: 'confirmed' | 'cancelled';
  bookingDate: string;
  attendeeName: string;
  attendeeEmail: string;
  paymentMode: 'demo_card' | 'demo_upi' | 'free';
  cancelledAt?: string;
}

export interface DatabaseStatus {
  connected: boolean;
  configured: boolean;
  attempted: boolean;
  error: string | null;
}

export interface AdminDashboardData {
  stats: {
    totalUsers: number;
    totalOrganizers: number;
    totalEvents: number;
    pendingEvents: number;
    approvedEvents: number;
    totalBookings: number;
    confirmedBookings: number;
    totalTicketsSold: number;
    totalRevenue: number;
  };
  categoryBreakdown: Array<{
    category: string;
    events: number;
    seatsSold: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    bookings: number;
    revenue: number;
  }>;
  auditLogs: Array<{
    timestamp: string;
    action: string;
    actorId?: string;
    actorRole?: string;
    details: string;
  }>;
}
