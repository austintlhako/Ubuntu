import {
  ArrowRight,
  Lock,
  Mail,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../services/api';
import { useAuth } from '../services/useAuth';
import type { DemoRoleKey } from '../types/delivery';

export function Login() {
  const { login, quickLogin, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<DemoRoleKey | null>(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(
        user.role === 'SELLER' ? '/seller/dashboard' : '/runner/dashboard',
        { replace: true },
      );
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedIn = await login(email, password);
      navigate(
        signedIn.role === 'SELLER' ? '/seller/dashboard' : '/runner/dashboard',
        { replace: true },
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in. Check your credentials and API connection.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: DemoRoleKey) => {
    setError(null);
    setDemoLoading(role);
    try {
      const signedIn = await quickLogin(role);
      navigate(
        signedIn.role === 'SELLER' ? '/seller/dashboard' : '/runner/dashboard',
        { replace: true },
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Demo sign-in failed. Ensure the API and seeded database are running.',
      );
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-16">
        {/* Brand & Trust Hero */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-ochre-500/30 bg-ochre-500/10 px-3.5 py-1 text-xs font-semibold text-ochre-300">
            <Sparkles className="h-3.5 w-3.5 text-ochre-400" />
            Hyper-Local Township & Suburban Fulfillment
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-ochre-500 text-slate-950 shadow-lg shadow-ochre-500/20">
              <Package className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                UBUNTU
              </h1>
              <p className="text-xs font-semibold uppercase tracking-widest text-ochre-400">
                Kasi Streetwear Last-Mile Network
              </p>
            </div>
          </div>

          <p className="max-w-lg text-base leading-relaxed text-slate-300">
            Sub-minute order handoffs, tamper-evident delivery state machines,
            cryptographic QR handover proof, and POPIA-masked live tracking for
            independent South African brands.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <ShieldCheck className="mb-2 h-5 w-5 text-ochre-400" />
              <h2 className="text-sm font-bold text-white">
                QR Handover Proof
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Parcels only transition to Delivered after scanning the parcel’s
                UUID token at the buyer’s door.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <MapPin className="mb-2 h-5 w-5 text-ochre-400" />
              <h2 className="text-sm font-bold text-white">
                Zero-Auth Buyer Tracking
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Public tracking links obfuscate buyer PII at the database layer
                in full POPIA compliance.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to="/track/UBU-84920"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-ochre-500/60 hover:text-ochre-300"
            >
              Preview Public Buyer Tracker (UBU-84920)
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Auth Card + Evaluator Demo Access */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Sign in to Dispatch
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Enter your seller or runner credentials, or use instant demo
                access below.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seller@kasithreads.co.za"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ochre-600 focus:outline-none focus:ring-2 focus:ring-ochre-500/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ochre-600 focus:outline-none focus:ring-2 focus:ring-ochre-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || demoLoading !== null}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Evaluator One-Click Demo Access Panel */}
            <div className="mt-7 rounded-xl border border-ochre-300 bg-ochre-50/70 p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-ochre-900">
                  Evaluator One-Click Demo Access
                </h3>
                <span className="rounded bg-ochre-200/80 px-2 py-0.5 text-[10px] font-bold uppercase text-ochre-900">
                  Instant JWT
                </span>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={demoLoading !== null || submitting}
                  onClick={() => void handleDemoLogin('SELLER')}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-900 bg-slate-900 px-4 py-2.5 text-left text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  <span>⚡ Sign in as Kasi Threads (Seller)</span>
                  <span className="text-xs font-medium text-ochre-300">
                    {demoLoading === 'SELLER' ? 'Loading...' : 'SELLER'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={demoLoading !== null || submitting}
                  onClick={() => void handleDemoLogin('RUNNER_1')}
                  className="flex w-full items-center justify-between rounded-lg border border-ochre-400 bg-white px-4 py-2.5 text-left text-sm font-bold text-slate-900 transition hover:bg-ochre-100/70 disabled:opacity-60"
                >
                  <span>⚡ Sign in as Sipho Dlamini (Runner 1)</span>
                  <span className="text-xs font-semibold text-ochre-700">
                    {demoLoading === 'RUNNER_1' ? 'Loading...' : 'RUNNER'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={demoLoading !== null || submitting}
                  onClick={() => void handleDemoLogin('RUNNER_2')}
                  className="flex w-full items-center justify-between rounded-lg border border-ochre-400 bg-white px-4 py-2.5 text-left text-sm font-bold text-slate-900 transition hover:bg-ochre-100/70 disabled:opacity-60"
                >
                  <span>⚡ Sign in as Lerato Khumalo (Runner 2)</span>
                  <span className="text-xs font-semibold text-ochre-700">
                    {demoLoading === 'RUNNER_2' ? 'Loading...' : 'RUNNER'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
