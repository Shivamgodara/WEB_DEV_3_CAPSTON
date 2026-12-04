import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';

export function LoginPage() {
  const { login, dbStatus } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAdminBootstrap, setNeedsAdminBootstrap] = useState(false);

  useEffect(() => {
    if (!dbStatus?.connected) return;
    api
      .get<{ hasAdmin: boolean }>('/auth/admin-status')
      .then(({ data }) => setNeedsAdminBootstrap(!data.hasAdmin))
      .catch(() => setNeedsAdminBootstrap(false));
  }, [dbStatus?.connected]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const signedInUser = await login(email, password);
      const target =
        signedInUser.role === 'admin'
          ? '/dashboard/admin'
          : signedInUser.role === 'organizer'
            ? '/dashboard/organizer'
            : '/dashboard/participant';
      navigate(target, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Invalid credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1">
          Sign in to EventEase
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          Access your participant bookings, organizer workspace, or admin console.
        </p>

        {needsAdminBootstrap && (
          <div className="mb-5 p-3.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
            No administrator account has been claimed yet.{' '}
            <Link to="/register?mode=admin" className="font-semibold underline">
              Claim initial Admin access
            </Link>
            .
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-indigo-700 hover:text-indigo-800">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
