import { Calendar, CheckCircle2, Eye, MapPin, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookingPassModal } from '../components/BookingPassModal';
import { EventImage } from '../components/EventImage';
import { formatCurrency, formatEventDate } from '../constants/eventMedia';
import { api, extractApiError } from '../services/api';
import type { BookingItem, EventItem } from '../types';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [selectedPass, setSelectedPass] = useState<BookingItem | null>(null);
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get<{ bookings: BookingItem[] }>('/bookings/my-bookings');
      setBookings(data.bookings);
      setError(null);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load booking history.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancelBooking = async (bookingDbId: string) => {
    setCancellingId(bookingDbId);
    setActionError(null);
    try {
      const { data } = await api.put<{ booking: BookingItem }>(`/bookings/${bookingDbId}/cancel`);
      setBookings((prev) => prev.map((b) => (b._id === bookingDbId ? data.booking : b)));
      setConfirmCancelId(null);
    } catch (err) {
      setActionError(extractApiError(err, 'Could not cancel this booking.'));
    } finally {
      setCancellingId(null);
    }
  };

  const filtered = bookings.filter((b) => (filter === 'all' ? true : b.bookingStatus === filter));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">My Bookings</h1>
          <p className="text-sm text-slate-600 mt-1">
            View booking confirmations, entry passes, or cancel eligible upcoming tickets.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors ${
                filter === tab
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-red-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Ticket className="w-8 h-8 text-slate-400 mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900 mb-1">No bookings found</h2>
          <p className="text-sm text-slate-600 mb-5">
            {filter === 'all'
              ? 'You have not booked any event tickets yet.'
              : `No ${filter} bookings in your history.`}
          </p>
          <Link
            to="/events"
            className="inline-flex items-center px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((bk) => {
            const ev = typeof bk.eventId === 'object' ? (bk.eventId as EventItem) : null;
            const isConfirmed = bk.bookingStatus === 'confirmed';
            const canCancel = isConfirmed && ev?.status !== 'completed';

            return (
              <div
                key={bk._id}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row gap-5 items-start md:items-center justify-between"
              >
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <div className="w-24 h-20 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 hidden sm:block">
                    {ev && <EventImage src={ev.eventImage} alt={ev.title} />}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                        {bk.bookingId}
                      </span>
                      <span aria-hidden="true">·</span>
                      {isConfirmed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Cancelled
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-semibold text-slate-900 truncate">
                      {ev ? (
                        <Link to={`/events/${ev._id}`} className="hover:text-indigo-700">
                          {ev.title}
                        </Link>
                      ) : (
                        'Event'
                      )}
                    </h2>

                    {ev && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {formatEventDate(ev.eventDate)} ({ev.startTime})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {ev.location}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 w-full md:w-auto justify-between md:justify-end pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right">
                    <p className="text-xs text-slate-500 tabular-nums">
                      {bk.quantity} {bk.quantity === 1 ? 'Ticket' : 'Tickets'}
                    </p>
                    <p className="text-base font-bold font-mono text-slate-900 tabular-nums">
                      {formatCurrency(bk.totalAmount)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPass(bk)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pass</span>
                    </button>

                    {canCancel && (
                      confirmCancelId === bk._id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={cancellingId === bk._id}
                            onClick={() => handleCancelBooking(bk._id)}
                            className="px-3 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
                          >
                            {cancellingId === bk._id ? 'Cancelling...' : 'Confirm Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(bk._id)}
                          className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-red-200 text-red-700 hover:bg-red-50 whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <BookingPassModal booking={selectedPass} onClose={() => setSelectedPass(null)} />
    </div>
  );
}
