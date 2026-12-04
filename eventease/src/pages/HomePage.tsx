import { ArrowRight, CalendarCheck2, Layers, ShieldCheck, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EventCard } from '../components/EventCard';
import { EventImage } from '../components/EventImage';
import { HERO_STAGE_IMAGE } from '../constants/eventMedia';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import type { EventItem } from '../types';

export function HomePage() {
  const { dbStatus, user } = useAuth();
  const [featuredEvents, setFeaturedEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const { data } = await api.get<{ events: EventItem[] }>('/events');
        if (active) {
          setFeaturedEvents(data.events.slice(0, 3));
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(extractApiError(err, 'Unable to load upcoming events.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-indigo-700 mb-3">
                Event Management &amp; Seat Reservation Platform
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.1] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Plan, approve, and book live events with verified seat control.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                EventEase connects event organizers, attendees, and platform administrators in one
                unified workspace—with instant ticket confirmation codes and atomic capacity checks
                that prevent overbooking.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/events"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                >
                  <span>Browse Events</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to={user ? (user.role === 'organizer' ? '/create-event' : '/my-bookings') : '/register'}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <span>
                    {user?.role === 'organizer'
                      ? 'Create an Event'
                      : user
                        ? 'View My Bookings'
                        : 'Create an Account'}
                  </span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <EventImage
                  src={HERO_STAGE_IMAGE}
                  alt="Modern convention auditorium and summit venue"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column feature strip */}
          <div className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-700 shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Admin Moderation</h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Every newly submitted event goes through platform review before going live.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-blue-50 text-blue-700 shrink-0">
                <Ticket className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Atomic Seat Locking</h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Database-level inventory updates guarantee zero over-capacity bookings.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-700 shrink-0">
                <CalendarCheck2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Instant Entry Passes</h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Every booking issues a unique EVT reference code and printable pass.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-blue-50 text-blue-700 shrink-0">
                <Layers className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Role Workspaces</h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Dedicated dashboards for Participants, Organizers, and Administrators.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Upcoming Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Upcoming Approved Events
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Explore live workshops, conferences, and cultural gatherings open for booking.
            </p>
          </div>
          <Link
            to="/events"
            className="text-sm font-semibold text-indigo-700 hover:text-indigo-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>View all events</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden h-96 animate-pulse"
              >
                <div className="h-52 bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <h3 className="text-base font-semibold text-slate-900 mb-2">
              {dbStatus && !dbStatus.connected
                ? 'Waiting for MongoDB Atlas Connection'
                : 'Unable to Load Events'}
            </h3>
            <p className="text-sm text-slate-600 max-w-lg mx-auto mb-5">{error}</p>
            <Link
              to="/about"
              className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Read Platform Setup Guide
            </Link>
          </div>
        ) : featuredEvents.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No approved events yet</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              Register as an organizer to publish your first event, then approve it from the admin
              dashboard to make it discoverable here.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center px-5 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Get Started as Organizer
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* Editorial Workflow Section */}
      <section className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Built for every stage of the event lifecycle
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Structured workflows separate event creation, administrative approval, and attendee
              seat reservation cleanly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pt-5 border-t border-slate-200">
              <p className="text-xs font-mono font-semibold text-indigo-700 mb-2">01</p>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Organizers publish &amp; configure capacity
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Create an organizer profile, upload event photography, set ticket pricing, and
                define exact seat limits in minutes.
              </p>
            </div>

            <div className="pt-5 border-t border-slate-200">
              <p className="text-xs font-mono font-semibold text-indigo-700 mb-2">02</p>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Administrators verify &amp; approve listings
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Platform admins inspect pending submissions, approve qualified events, and monitor
                cross-platform booking analytics.
              </p>
            </div>

            <div className="pt-5 border-t border-slate-200">
              <p className="text-xs font-mono font-semibold text-indigo-700 mb-2">03</p>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Participants reserve seats &amp; manage passes
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Search by category or city, book tickets through our demo checkout flow, and receive
                a unique verifiable booking ID.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
