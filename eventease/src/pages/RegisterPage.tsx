import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';

type AccountMode = 'participant' | 'organizer' | 'admin';

export function RegisterPage() {
  const { register, bootstrapAdmin, dbStatus } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState<AccountMode>(
    searchParams.get('mode') === 'admin' ? 'admin' : 'participant'
  );
  const [canClaimAdmin, setCanClaimAdmin] = useState(false);
  const [requiresSetupKey, setRequiresSetupKey] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [city, setCity] = useState('');
  const [setupKey, setSetupKey] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dbStatus?.connected) return;
    api
      .get<{ hasAdmin: boolean; requiresSetupKey: boolean }>('/auth/admin-status')
      .then(({ data }) => {
        setCanClaimAdmin(!data.hasAdmin);
        setRequiresSetupKey(data.requiresSetupKey);
        if (data.hasAdmin && mode === 'admin') {
          setMode('participant');
        }
      })
      .catch(() => setCanClaimAdmin(false));
  }, [dbStatus?.connected, mode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      if (mode === 'admin') {
        await bootstrapAdmin({
          name,
          email,
          password,
          setupKey: requiresSetupKey ? setupKey : undefined,
        });
        navigate('/dashboard/admin', { replace: true });
      } else {
        const createdUser = await register({
          name,
          email,
          password,
          role: mode,
          phone,
          organizationName: mode === 'organizer' ? organizationName : undefined,
          city: mode === 'organizer' ? city : undefined,
        });
        navigate(
          createdUser.role === 'organizer' ? '/dashboard/organizer' : '/dashboard/participant',
          { replace: true }
        );
      }
    } catch (err) {
      setError(extractApiError(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-14">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1">
          Create your EventEase account
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          Choose your role to start booking events or hosting live sessions.
        </p>

        {/* Account Role Switcher */}
        <div
          className={`grid gap-2 p-1 bg-slate-100 rounded-lg mb-6 ${
            canClaimAdmin ? 'grid-cols-3' : 'grid-cols-2'
          }`}
          role="group"
          aria-label="Account role selection"
        >
          <button
            type="button"
            onClick={() => setMode('participant')}
            className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'participant'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Participant
          </button>
          <button
            type="button"
            onClick={() => setMode('organizer')}
            className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'organizer'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Organizer
          </button>
          {canClaimAdmin && (
            <button
              type="button"
              onClick={() => setMode('admin')}
              className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'admin'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Initial Admin
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jordan Rivera"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jordan@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Password (min 6 chars)
              </label>
              <input
                id="reg-password"
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Phone (optional)
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0192"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {mode === 'organizer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <div>
                <label
                  htmlFor="reg-org"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Organization / Brand Name
                </label>
                <input
                  id="reg-org"
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Horizon Tech Collective"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="reg-city"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Primary City
                </label>
                <input
                  id="reg-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Austin, TX"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          {mode === 'admin' && (
            <div className="p-3.5 rounded-lg bg-indigo-50 border border-indigo-200 space-y-3">
              <p className="text-xs text-indigo-900">
                One-time Administrator bootstrap. Once created, public admin registration locks
                automatically.
              </p>
              {requiresSetupKey && (
                <div>
                  <label
                    htmlFor="reg-setup-key"
                    className="block text-xs font-medium text-indigo-900 mb-1"
                  >
                    Admin Setup Key
                  </label>
                  <input
                    id="reg-setup-key"
                    type="password"
                    value={setupKey}
                    onChange={(e) => setSetupKey(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-indigo-300 rounded-lg bg-white"
                    required
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
          >
            {submitting
              ? 'Creating Account...'
              : mode === 'admin'
                ? 'Claim Administrator Account'
                : mode === 'organizer'
                  ? 'Register as Organizer'
                  : 'Register as Participant'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-700 hover:text-indigo-800">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
