import { ArrowLeft, Building2, Calendar, Clock, Info, MapPin, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookingPassModal } from '../components/BookingPassModal';
import { EventImage } from '../components/EventImage';
import { formatCurrency, formatEventDate } from '../constants/eventMedia';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import type { BookingItem, EventItem } from '../types';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [quantity, setQuantity] = useState(1);
  const [attendeeName, setAttendeeName] = useState('');
  const [attendeeEmail, setAttendeeEmail] = useState('');
  const [paymentMode, setPaymentMode] = useState<'demo_card' | 'demo_upi'>('demo_card');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    if (user) {
      setAttendeeName(user.name);
      setAttendeeEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!id) return;
      try {
        setLoading(true);
        const { data } = await api.get<{ event: EventItem }>(`/events/${id}`);
        if (active) {
          setEvent(data.event);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(extractApiError(err, 'Unable to load event details.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const handleBookSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!event) return;

    setBookingLoading(true);
    setBookingError(null);
    try {
      const { data } = await api.post<{ booking: BookingItem }>('/bookings', {
        eventId: event._id,
        quantity,
        attendeeName,
        attendeeEmail,
        paymentMode: event.ticketPrice === 0 ? 'free' : paymentMode,
      });

      setEvent((prev) =>
        prev
          ? {
              ...prev,
              availableSeats: Math.max(0, prev.availableSeats - quantity),
            }
          : prev
      );
      setConfirmedBooking(data.booking);
    } catch (err) {
      setBookingError(extractApiError(err, 'Booking could not be completed.'));
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-6 w-32 bg-slate-200 rounded animate-pulse mb-6" />
        <div className="h-80 bg-slate-200 rounded-xl animate-pulse mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-64 bg-slate-200 rounded-xl animate-pulse" />
          <div className="h-64 bg-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Event Unavailable</h1>
        <p className="text-sm text-slate-600 mb-6">{error || 'This event could not be found.'}</p>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Events</span>
        </Link>
      </div>
    );
  }

  const seatsSold = event.totalSeats - event.availableSeats;
  const occupancyPct = Math.min(100, Math.round((seatsSold / event.totalSeats) * 100));
  const organizerName =
    event.organizerProfileId?.organizationName ||
    (typeof event.organizerId === 'object' ? event.organizerId.name : 'Event Organizer');
  const maxBookable = Math.min(10, event.availableSeats);
  const totalAmount = event.ticketPrice * quantity;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Browse Events</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Event Content */}
        <div className="lg:col-span-7 space-y-6">
          <div className="aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <EventImage src={event.eventImage} alt={event.title} />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 mb-3">
              <span className="text-indigo-700">{event.category}</span>
              <span aria-hidden="true">·</span>
              <span>Status: {event.status}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-4">
              {event.title}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-slate-200 text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-500">Event Date</p>
                  <p className="font-medium text-slate-900 tabular-nums">
                    {formatEventDate(event.eventDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-500">Schedule</p>
                  <p className="font-medium text-slate-900 tabular-nums">
                    {event.startTime} – {event.endTime}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-500">Location</p>
                  <p className="font-medium text-slate-900">{event.location}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Users className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-500">Capacity</p>
                  <p className="font-medium text-slate-900 tabular-nums">
                    {event.availableSeats} of {event.totalSeats} seats remaining
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-base font-semibold text-slate-900 mb-2">About this event</h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-700 shrink-0">
                <Building2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Organized by</p>
                <p className="text-sm font-semibold text-slate-900">{organizerName}</p>
                {event.organizerProfileId?.bio && (
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {event.organizerProfileId.bio}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Booking Panel */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Ticket Price</p>
                <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Availability</p>
                <p className="text-sm font-semibold text-indigo-700 tabular-nums">
                  {event.availableSeats} seats left
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                <span>Seat Occupancy</span>
                <span>{occupancyPct}% booked</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
              <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <strong className="font-semibold">Demo Booking Flow:</strong> No real payment
                gateway is integrated. Confirming reserves real seats in MongoDB and issues your
                unique booking ID.
              </p>
            </div>

            {event.status !== 'approved' ? (
              <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
                This event is currently <strong>{event.status}</strong> and is not open for ticket
                bookings.
              </div>
            ) : event.availableSeats === 0 ? (
              <div className="p-4 rounded-lg bg-slate-100 border border-slate-200 text-sm text-slate-800 text-center font-medium">
                All seats for this event have been booked.
              </div>
            ) : !user ? (
              <div className="space-y-3 pt-1">
                <p className="text-sm text-slate-600">
                  Sign in with a participant account to reserve seats and receive your entry pass.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/login"
                    className="text-center px-4 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="text-center px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors"
                  >
                    Register
                  </Link>
                </div>
              </div>
            ) : user.role === 'organizer' ? (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700">
                Signed in as an <strong>Organizer</strong>. Switch to a Participant account to book
                tickets for events.
              </div>
            ) : (
              <form onSubmit={handleBookSubmit} className="space-y-4">
                {bookingError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                    {bookingError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="booking-quantity"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Number of Tickets (max {maxBookable})
                  </label>
                  <input
                    id="booking-quantity"
                    type="number"
                    min={1}
                    max={maxBookable}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(Math.max(1, Math.min(maxBookable, Number(e.target.value) || 1)))
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="attendee-name"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Attendee Full Name
                  </label>
                  <input
                    id="attendee-name"
                    type="text"
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="attendee-email"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Attendee Email
                  </label>
                  <input
                    id="attendee-email"
                    type="email"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                {event.ticketPrice > 0 && (
                  <div>
                    <span className="block text-xs font-medium text-slate-700 mb-1.5">
                      Demo Checkout Method
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMode('demo_card')}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                          paymentMode === 'demo_card'
                            ? 'bg-indigo-50 border-indigo-600 text-indigo-800'
                            : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Demo Card
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMode('demo_upi')}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                          paymentMode === 'demo_upi'
                            ? 'bg-indigo-50 border-indigo-600 text-indigo-800'
                            : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Demo Instant Transfer
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">Demo Total</span>
                  <span className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="w-full py-3 px-4 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
                >
                  {bookingLoading ? 'Reserving Seats...' : 'Confirm Demo Booking'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>

      <BookingPassModal booking={confirmedBooking} onClose={() => setConfirmedBooking(null)} />
    </div>
  );
}
