import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout, dbStatus } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'organizer'
        ? '/dashboard/organizer'
        : '/dashboard/participant';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
      isActive
        ? 'text-indigo-700 border-indigo-600'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <>
      {dbStatus && !dbStatus.connected && (
        <div className="bg-indigo-950 text-indigo-100 text-xs px-4 py-2 text-center">
          MongoDB Atlas is not yet connected. Set <code className="font-mono text-white">MONGODB_URI</code> in your environment secrets to enable live data, accounts, and bookings.
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <Link
            to="/"
            className="text-xl font-bold font-display tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            EventEase
          </Link>

          {/* Zone 2: 4-5 single-line nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/events" className={navLinkClass}>
              Browse Events
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
            {user?.role === 'participant' && (
              <NavLink to="/my-bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            )}
            {user?.role === 'organizer' && (
              <NavLink to="/create-event" className={navLinkClass}>
                Create Event
              </NavLink>
            )}
          </nav>

          {/* Zone 3: Primary action */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign Out
                </button>
                <Link
                  to={dashboardPath}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-700 py-1.5"
              >
                Home
              </Link>
              <Link
                to="/events"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-700 py-1.5"
              >
                Browse Events
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-700 py-1.5"
              >
                About
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-700 py-1.5"
              >
                Contact
              </Link>
              {user?.role === 'participant' && (
                <Link
                  to="/my-bookings"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-slate-700 py-1.5"
                >
                  My Bookings
                </Link>
              )}
              {user?.role === 'organizer' && (
                <Link
                  to="/create-event"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-slate-700 py-1.5"
                >
                  Create Event
                </Link>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center gap-3">
              {user ? (
                <>
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-4 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 text-white"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 text-slate-700"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 text-white"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
