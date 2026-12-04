import { CheckCircle2, Database, Lock, Server } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div className="bg-slate-50">
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="text-sm font-medium text-indigo-700 mb-2">About EventEase</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-5">
            A structured event governance and booking engine built on the MERN stack.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-3xl">
            EventEase eliminates fragmented spreadsheets, double-booked venues, and unverified event
            listings by bringing participants, event organizers, and platform administrators into a
            single role-controlled web application.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-2">Participants</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Browse approved events, filter by category and city, inspect live remaining capacity,
              reserve seats without overbooking, and cancel eligible bookings anytime.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-2">Organizers</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Maintain an organization profile, upload event photography via Multer, track seat
              utilization with Recharts analytics, and view confirmed participant rosters.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-2">Administrators</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Moderate submitted events with approve or reject actions, inspect registered user
              accounts, audit platform-wide bookings, and remove policy-violating listings.
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Engineering Architecture</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <Server className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Express MVC &amp; Middleware</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Modular routes, controllers, Mongoose models, Morgan request logging, CORS
                  enforcement, and centralized error handling chained via <code className="font-mono">next()</code>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Atomic MongoDB Inventory</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Conditional atomic updates ensure <code className="font-mono">availableSeats</code> never drops
                  below zero and duplicate confirmed bookings are blocked.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">JWT &amp; Bcrypt Security</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Salted bcrypt password hashing, role-based authorization guards, and strict
                  record ownership enforcement on every mutation.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Node.js File System Logging</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Safe server-side file operations manage uploaded event banners, booking receipt
                  artifacts, and activity audit logs.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap gap-3">
            <Link
              to="/events"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Explore Live Events
            </Link>
            <Link
              to="/contact"
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Contact the Team
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
