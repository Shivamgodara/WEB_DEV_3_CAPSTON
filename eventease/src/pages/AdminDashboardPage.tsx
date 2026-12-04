import { Check, CheckCircle2, Clock3, Plus, Trash2, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatEventDate } from '../constants/eventMedia';
import { api, extractApiError } from '../services/api';
import type { AdminDashboardData, BookingItem, EventItem } from '../types';

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  createdAt: string;
}

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [activeTab, setActiveTab] = useState<'events' | 'users' | 'bookings' | 'logs'>('events');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [dashRes, usersRes, eventsRes, bookingsRes] = await Promise.all([
        api.get<AdminDashboardData>('/admin/dashboard'),
        api.get<{ users: AdminUserRow[] }>('/admin/users'),
        api.get<{ events: EventItem[] }>('/admin/events'),
        api.get<{ bookings: BookingItem[] }>('/admin/bookings'),
      ]);
      setDashboard(dashRes.data);
      setUsers(usersRes.data.users);
      setEvents(eventsRes.data.events);
      setBookings(bookingsRes.data.bookings);
      setError(null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load admin console.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApproval = async (eventId: string, status: 'approved' | 'rejected') => {
    setActionMsg(null);
    try {
      await api.put(`/admin/events/${eventId}/approval`, { status });
      setActionMsg(`Event ${status} successfully.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Unable to update event approval status.'));
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    setActionMsg(null);
    try {
      await api.delete(`/admin/events/${eventId}`);
      setConfirmDeleteId(null);
      setActionMsg('Event removed from platform.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete event.'));
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14 text-center">
        <p className="text-sm text-red-700">{error || 'Unable to load admin console.'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">Platform Governance</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Admin Dashboard
          </h1>
        </div>
        <Link
          to="/create-event"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 whitespace-nowrap self-start"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Publish Official Event</span>
        </Link>
      </div>

      {actionMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {actionMsg}
        </div>
      )}

      {/* Platform Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Registered Users</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
            {dashboard.stats.totalUsers}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Events</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
            {dashboard.stats.totalEvents}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Pending Approval</p>
          <p className="text-2xl font-bold text-amber-700 mt-1 font-mono tabular-nums">
            {dashboard.stats.pendingEvents}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Confirmed Bookings</p>
          <p className="text-2xl font-bold text-indigo-700 mt-1 font-mono tabular-nums">
            {dashboard.stats.confirmedBookings}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 md:col-span-1">
          <p className="text-xs text-slate-500">Demo Volume</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
            {formatCurrency(dashboard.stats.totalRevenue)}
          </p>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Events &amp; Seats by Category</h2>
          <p className="text-xs text-slate-500 mb-4">Distribution of platform supply and demand</p>
          <div className="h-64 w-full">
            {dashboard.categoryBreakdown.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No event category data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.categoryBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="events" name="Events" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="seatsSold" name="Seats Sold" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Booking Volume Trend</h2>
          <p className="text-xs text-slate-500 mb-4">Confirmed ticket quantities over time</p>
          <div className="h-64 w-full">
            {dashboard.monthlyTrends.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No confirmed booking trends yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboard.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="bookings"
                    name="Tickets Booked"
                    stroke="#4F46E5"
                    fill="#E0E7FF"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Management Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { key: 'events', label: `Events (${events.length})` },
              { key: 'users', label: `Users (${users.length})` },
              { key: 'bookings', label: `Bookings (${bookings.length})` },
              { key: 'logs', label: 'Audit Logs' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'events' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="py-3 px-5 font-medium">Event</th>
                  <th className="py-3 px-5 font-medium">Organizer</th>
                  <th className="py-3 px-5 font-medium">Date</th>
                  <th className="py-3 px-5 font-medium text-right">Seats</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => {
                  const orgName =
                    ev.organizerProfileId?.organizationName ||
                    (typeof ev.organizerId === 'object' ? ev.organizerId.name : 'Organizer');
                  return (
                    <tr key={ev._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <Link
                          to={`/events/${ev._id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-700"
                        >
                          {ev.title}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {ev.category} · {ev.location}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-700">{orgName}</td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatEventDate(ev.eventDate)}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-xs tabular-nums">
                        {ev.availableSeats} / {ev.totalSeats}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        {ev.status === 'approved' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Approved
                          </span>
                        ) : ev.status === 'pending' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                            <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />
                            Pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 capitalize">
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            {ev.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {ev.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleApproval(ev._id, 'approved')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Approve</span>
                            </button>
                          )}
                          {ev.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleApproval(ev._id, 'rejected')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-amber-300 text-amber-800 hover:bg-amber-50"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Reject</span>
                            </button>
                          )}
                          {confirmDeleteId === ev._id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev._id)}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-red-600 text-white"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ev._id)}
                              className="p-1.5 rounded-md text-red-600 hover:bg-red-50"
                              aria-label={`Delete ${ev.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="py-3 px-5 font-medium">Name</th>
                  <th className="py-3 px-5 font-medium">Email</th>
                  <th className="py-3 px-5 font-medium">Role</th>
                  <th className="py-3 px-5 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-medium text-slate-900">{u.name}</td>
                    <td className="py-3.5 px-5 text-slate-600">{u.email}</td>
                    <td className="py-3.5 px-5 capitalize font-medium text-indigo-700">{u.role}</td>
                    <td className="py-3.5 px-5 text-xs text-slate-500 tabular-nums">
                      {formatEventDate(u.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="py-3 px-5 font-medium">Booking ID</th>
                  <th className="py-3 px-5 font-medium">Attendee</th>
                  <th className="py-3 px-5 font-medium">Event</th>
                  <th className="py-3 px-5 font-medium text-right">Qty</th>
                  <th className="py-3 px-5 font-medium text-right">Amount</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((bk) => {
                  const ev = typeof bk.eventId === 'object' ? (bk.eventId as EventItem) : null;
                  return (
                    <tr key={bk._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-indigo-700">
                        {bk.bookingId}
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-900">{bk.attendeeName}</p>
                        <p className="text-xs text-slate-500">{bk.attendeeEmail}</p>
                      </td>
                      <td className="py-3.5 px-5 text-slate-700">{ev ? ev.title : 'Event'}</td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                        {bk.quantity}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                        {formatCurrency(bk.totalAmount)}
                      </td>
                      <td className="py-3.5 px-5 capitalize text-xs font-medium text-slate-700">
                        {bk.bookingStatus}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="p-5 space-y-2">
            {dashboard.auditLogs.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No audit entries logged yet.</p>
            ) : (
              dashboard.auditLogs.map((log, index) => (
                <div
                  key={`${log.timestamp}-${index}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 border-b border-slate-100 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-indigo-700">{log.action}</span>
                    <span className="text-slate-700">{log.details}</span>
                  </div>
                  <span className="font-mono text-slate-400 tabular-nums shrink-0">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
