import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, LogIn, AlertCircle, UserCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { getErrorMessage } from '../utils/formatters';

export default function Login() {
  usePageMetadata('Sign In', 'Sign in to your HairVision AI workspace.');

  const { login, guestLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      showToast('Welcome back to HairVision AI!', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to sign in.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await guestLogin();
      showToast('Signed in with your local Guest workspace!', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to start guest session.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-gradient-to-br from-white via-purple-50/40 to-blue-50/50 px-6 py-12">
      <div className="animate-fade-in-up w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2 text-purple-600">
          <Sparkles className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-widest">HairVision AI</span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-slate-900">Sign in to your account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Accounts are saved locally in your browser. Sign in with a local account or continue as
          a guest.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>OR</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={handleGuestLogin}
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50/70 px-5 py-2.5 text-sm font-semibold text-purple-700 transition hover:bg-purple-100 disabled:opacity-60"
        >
          <UserCheck className="h-4 w-4" />
          <span>Continue as Guest (Instant Access)</span>
        </button>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have a local account?{' '}
          <Link to="/register" className="font-semibold text-purple-700 hover:underline">
            Create one free
          </Link>
        </p>
      </div>
    </main>
  );
}
