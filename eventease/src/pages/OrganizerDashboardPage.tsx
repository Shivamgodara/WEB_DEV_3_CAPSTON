import {
  CheckCircle2,
  Clock3,
  Edit3,
  Plus,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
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
import type { BookingItem, EventItem, OrganizerProfile } from '../types';

interface OrganizerStatsResponse {
  stats: {
    totalEvents: number;
    approvedEvents: number;
    pendingEvents: number;
    totalTicketsSold: number;
    totalRevenue: number;
  };
  eventPerformance: Array<{
    eventId: string;
    title: string;
    ticketsSold: number;
    availableSeats: number;
    totalSeats: number;
    revenue: number;
  }>;
  events: EventItem[];
}

export function OrganizerDashboardPage() {
  const [data, setData] = useState<OrganizerStatsResponse | null>(null);
  const [profile, setProfile] = useState<Partial<OrganizerProfile>>({
    organizationName: '',
    bio: '',
    website: '',
    contactEmail: '',
    contactPhone: '',
    city: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [participantsModalEvent, setParticipantsModalEvent] = useState<EventItem | null>(null);
  const [participants, setParticipants] = useState<BookingItem[]>([]);
  const [participantsLoading, setParticipantsLoading] = useState(false);

  const loadWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, profileRes] = await Promise.all([
        api.get<OrganizerStatsResponse>('/organizers/stats'),
        api.get<{ profile: OrganizerProfile | null }>('/organizers/profile'),
      ]);
      setData(statsRes.data);
      if (profileRes.data.profile) {
        setProfile(profileRes.data.profile);
      }
      setError(null);
    } catch (err) {
      setError(extractApiError(err, 'Could not load organizer dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSavedMsg(null);
    setActionError(null);
    try {
      const { data: res } = await api.put<{ profile: OrganizerProfile }>('/organizers/profile', profile);
      setProfile(res.profile);
      setProfileSavedMsg('Organizer profile updated.');
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to update organizer profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    setDeletingId(eventId);
    setActionError(null);
    try {
      await api.delete(`/events/${eventId}`);
      setConfirmDeleteId(null);
      await loadWorkspace();
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to delete event.'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusChange = async (eventId: string, status: 'cancelled' | 'completed') => {
    setActionError(null);
    try {
      await api.put(`/events/${eventId}`, { status });
      await loadWorkspace();
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to update event status.'));
    }
  };

  const openParticipants = async (ev: EventItem) => {
    setParticipantsModalEvent(ev);
    setParticipantsLoading(true);
    try {
      const { data: res } = await api.get<{ bookings: BookingItem[] }>('/bookings/organizer', {
        params: { eventId: ev._id },
      });
      setParticipants(res.bookings);
    } catch {
      setParticipants([]);
    } finally {
      setParticipantsLoading(false);
    }
  };

  const renderStatus = (status: EventItem['status']) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Approved
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
            <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />
            Pending Review
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
            Rejected
          </span>
        );
      default:
        return <span className="text-xs font-medium text-slate-600 capitalize">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-8 w-56 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14 text-center">
        <p className="text-sm text-red-700">{error || 'Unable to load dashboard.'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-700 mb-1">Organizer Studio</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {profile.organizationName || 'Organizer Dashboard'}
          </h1>
        </div>
        <Link
          to="/create-event"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 whitespace-nowrap self-start"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create New Event</span>
        </Link>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Events</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
            {data.stats.totalEvents}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Approved Live Events</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 font-mono tabular-nums">
            {data.stats.approvedEvents}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Tickets Sold</p>
          <p className="text-2xl font-bold text-indigo-700 mt-1 font-mono tabular-nums">
            {data.stats.totalTicketsSold}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Demo Booking Volume</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
            {formatCurrency(data.stats.totalRevenue)}
          </p>
        </div>
      </div>

      {/* Analytics + Organizer Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            Ticket Sales by Event
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Seats sold vs remaining capacity across your listings
          </p>
          {data.eventPerformance.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              Create an event to track ticket sales analytics.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.eventPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="title" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="ticketsSold" name="Tickets Sold" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="availableSeats" name="Seats Left" fill="#93C5FD" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Organizer Profile</h2>
          <form onSubmit={handleSaveProfile} className="space-y-3">
            {profileSavedMsg && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {profileSavedMsg}
              </div>
            )}

            <div>
              <label htmlFor="org-name" className="block text-xs font-medium text-slate-700 mb-1">
                Organization Name
              </label>
              <input
                id="org-name"
                type="text"
                value={profile.organizationName || ''}
                onChange={(e) => setProfile({ ...profile, organizationName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="org-city" className="block text-xs font-medium text-slate-700 mb-1">
                  City
                </label>
                <input
                  id="org-city"
                  type="text"
                  value={profile.city || ''}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="org-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Contact Phone
                </label>
                <input
                  id="org-phone"
                  type="text"
                  value={profile.contactPhone || ''}
                  onChange={(e) => setProfile({ ...profile, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="org-website" className="block text-xs font-medium text-slate-700 mb-1">
                Website URL
              </label>
              <input
                id="org-website"
                type="text"
                value={profile.website || ''}
                onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                placeholder="https://example.org"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="org-bio" className="block text-xs font-medium text-slate-700 mb-1">
                Organization Bio
              </label>
              <textarea
                id="org-bio"
                rows={3}
                value={profile.bio || ''}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="w-full py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {profileSaving ? 'Saving Profile...' : 'Save Profile'}
            </button>
          </form>
        </div>
      </div>

      {/* My Events Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Your Events</h2>
          <span className="text-xs text-slate-500 tabular-nums">{data.events.length} total</span>
        </div>

        {data.events.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 mb-4">You haven&apos;t created any events yet.</p>
            <Link
              to="/create-event"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Create First Event</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="py-3 px-5 font-medium">Title</th>
                  <th className="py-3 px-5 font-medium">Date</th>
                  <th className="py-3 px-5 font-medium text-right">Price</th>
                  <th className="py-3 px-5 font-medium text-right">Capacity</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.events.map((ev) => (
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
                    <td className="py-3.5 px-5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatEventDate(ev.eventDate)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                      {formatCurrency(ev.ticketPrice)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-xs">
                      {ev.totalSeats - ev.availableSeats} / {ev.totalSeats}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      {renderStatus(ev.status)}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openParticipants(ev)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50"
                        >
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Attendees</span>
                        </button>

                        <Link
                          to={`/edit-event/${ev._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Link>

                        {ev.status === 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ev._id, 'completed')}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                          >
                            Mark Completed
                          </button>
                        )}

                        {confirmDeleteId === ev._id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === ev._id}
                              onClick={() => handleDeleteEvent(ev._id)}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-700"
                            >
                              {deletingId === ev._id ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-xs text-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Participants Modal */}
      {participantsModalEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Registered Participants
                </h3>
                <p className="text-xs text-slate-500">{participantsModalEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setParticipantsModalEvent(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close participants dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              {participantsLoading ? (
                <div className="h-32 bg-slate-100 rounded animate-pulse" />
              ) : participants.length === 0 ? (
                <p className="text-sm text-slate-600 text-center py-8">
                  No bookings recorded for this event yet.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-4 font-medium">Booking ID</th>
                      <th className="py-2 pr-4 font-medium">Attendee</th>
                      <th className="py-2 pr-4 font-medium text-right">Qty</th>
                      <th className="py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {participants.map((bk) => (
                      <tr key={bk._id}>
                        <td className="py-2.5 pr-4 font-mono text-xs text-indigo-700">
                          {bk.bookingId}
                        </td>
                        <td className="py-2.5 pr-4">
                          <p className="font-medium text-slate-900">{bk.attendeeName}</p>
                          <p className="text-xs text-slate-500">{bk.attendeeEmail}</p>
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                          {bk.quantity}
                        </td>
                        <td className="py-2.5 text-xs capitalize text-slate-700">
                          {bk.bookingStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
