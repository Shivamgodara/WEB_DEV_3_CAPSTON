import { Calendar, CheckCircle2, Eye, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookingPassModal } from '../components/BookingPassModal';
import { formatCurrency, formatEventDate } from '../constants/eventMedia';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import type { BookingItem, EventItem } from '../types';

export function ParticipantDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPass, setSelectedPass] = useState<BookingItem | null>(null);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get<{ bookings: BookingItem[] }>('/bookings/my-bookings');
      setBookings(data.bookings);
      setError(null);
    } catch (err) {
      setError(extractApiError(err, 'Could not load your dashboard bookings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const confirmed = bookings.filter((b) => b.bookingStatus === 'confirmed');
  const cancelled = bookings.filter((b) => b.bookingStatus === 'cancelled');
  const totalTickets = confirmed.reduce((sum, b) => sum + b.quantity, 0);
  const totalSpent = confirmed.reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">Participant Workspace</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Welcome back, {user?.name}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/my-bookings"
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Manage All Bookings
          </Link>
          <Link
            to="/events"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 whitespace-nowrap"
          >
            Browse Events
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Confirmed Bookings</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
            {confirmed.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Active Tickets</p>
          <p className="text-2xl font-bold text-indigo-700 mt-1 font-mono tabular-nums">
            {totalTickets}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Demo Value</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
            {formatCurrency(totalSpent)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Cancelled Bookings</p>
          <p className="text-2xl font-bold text-slate-600 mt-1 font-mono tabular-nums">
            {cancelled.length}
          </p>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Your Recent Reservations</h2>
          <Link to="/my-bookings" className="text-xs font-semibold text-indigo-700 hover:underline">
            View history
          </Link>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2].map((n) => (
              <div key={n} className="h-12 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6 text-sm text-red-700">{error}</div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center">
            <Ticket className="w-8 h-8 text-slate-400 mx-auto mb-3" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900 mb-1">No bookings yet</h3>
            <p className="text-sm text-slate-600 mb-5">
              Discover upcoming workshops, summits, and performances to reserve your seats.
            </p>
            <Link
              to="/events"
              className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Find an Event
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="py-3 px-5 font-medium">Booking ID</th>
                  <th className="py-3 px-5 font-medium">Event</th>
                  <th className="py-3 px-5 font-medium">Schedule</th>
                  <th className="py-3 px-5 font-medium text-right">Seats</th>
                  <th className="py-3 px-5 font-medium text-right">Amount</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Pass</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.slice(0, 6).map((bk) => {
                  const ev = typeof bk.eventId === 'object' ? (bk.eventId as EventItem) : null;
                  return (
                    <tr key={bk._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                        {bk.bookingId}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-900">
                        {ev ? (
                          <Link to={`/events/${ev._id}`} className="hover:text-indigo-700">
                            {ev.title}
                          </Link>
                        ) : (
                          'Event'
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 tabular-nums">
                        {ev ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            {formatEventDate(ev.eventDate)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                        {bk.quantity}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                        {formatCurrency(bk.totalAmount)}
                      </td>
                      <td className="py-3.5 px-5">
                        {bk.bookingStatus === 'confirmed' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Confirmed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Cancelled
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedPass(bk)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View Pass</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <BookingPassModal booking={selectedPass} onClose={() => setSelectedPass(null)} />
    </div>
  );
}
