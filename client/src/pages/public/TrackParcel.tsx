import {
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Package,
  Radio,
  Search,
  ShieldCheck,
  Store,
  Truck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { ApiError, trackingApi } from '../../services/api';
import { supabase } from '../../services/supabase';
import type { DeliveryStatus, PublicTrackingData } from '../../types/delivery';

const STEP_LABELS = [
  'Manifested',
  'Assigned to Runner',
  'Out for Delivery',
  'Delivered',
] as const;

function getStepIndex(status: DeliveryStatus): number {
  switch (status) {
    case 'PENDING':
      return 0;
    case 'ASSIGNED':
    case 'PICKED_UP':
      return 1;
    case 'OUT_FOR_DELIVERY':
      return 2;
    case 'DELIVERED':
      return 3;
    case 'CANCELLED':
      return -1;
  }
}

export function TrackParcel() {
  const { trackingCode = 'UBU-84920' } = useParams<{ trackingCode: string }>();
  const navigate = useNavigate();

  const [lookupDraft, setLookupDraft] = useState<string | null>(null);
  const [data, setData] = useState<PublicTrackingData | null>(null);
  const [loadedCode, setLoadedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [liveMode, setLiveMode] = useState<'supabase' | 'polling'>('polling');

  const normalizedCode = trackingCode.trim().toUpperCase();
  const loading = loadedCode !== normalizedCode;

  const fetchTracking = useCallback(async () => {
    try {
      const response = await trackingApi.getPublic(normalizedCode);
      setData(response);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to locate parcel for this tracking code.',
      );
      setData(null);
    } finally {
      setLoadedCode(normalizedCode);
    }
  }, [normalizedCode]);

  useEffect(() => {
    let cancelled = false;

    trackingApi
      .getPublic(normalizedCode)
      .then((response) => {
        if (cancelled) return;
        setData(response);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to locate parcel for this tracking code.',
        );
        setData(null);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedCode(normalizedCode);
        }
      });

    // Automated 10-second polling fallback when Supabase Realtime is unavailable
    const pollId = window.setInterval(() => {
      void fetchTracking();
    }, 10_000);

    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null =
      null;

    if (supabase) {
      channel = supabase
        .channel(`public-track-${normalizedCode}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'Delivery',
            filter: `tracking_code=eq.${normalizedCode}`,
          },
          () => {
            void fetchTracking();
          },
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            setLiveMode('supabase');
          }
        });
    }

    return () => {
      cancelled = true;
      window.clearInterval(pollId);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [normalizedCode, fetchTracking]);

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = (lookupDraft ?? normalizedCode).trim().toUpperCase();
    setLookupDraft(null);
    if (cleaned) {
      navigate(`/track/${cleaned}`);
    }
  };

  const activeStep = data ? getStepIndex(data.status) : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Public Storefront Header */}
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ochre-500 text-slate-950">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-ochre-400">
                Ubuntu Verified Delivery
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                {data?.store_name ?? 'Kasi Threads SA'}
              </h1>
            </div>
          </div>

          <form onSubmit={handleLookup} className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={lookupDraft ?? normalizedCode}
                onChange={(e) => setLookupDraft(e.target.value)}
                placeholder="UBU-84920"
                aria-label="Track another parcel"
                className="w-36 rounded-lg border border-slate-700 bg-slate-800 py-1.5 pl-8 pr-2.5 font-mono text-xs font-bold uppercase text-white placeholder:text-slate-400 focus:border-ochre-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-ochre-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-ochre-400"
            >
              Track
            </button>
            <Link
              to="/login"
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Portal
            </Link>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* POPIA Compliance Confirmation Pill */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-900">
            <Lock className="h-3.5 w-3.5 text-emerald-600" />
            POPIA Protected — Personal data masked for your security
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Radio className="h-3.5 w-3.5 text-ochre-600" />
            {liveMode === 'supabase'
              ? 'Live Supabase Realtime Connected'
              : 'Auto-refreshing every 10s'}
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm font-semibold text-slate-500">
            Fetching parcel status for {normalizedCode}...
          </div>
        ) : error || !data ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
            <XCircle className="mx-auto mb-3 h-10 w-10 text-rose-500" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Parcel Not Found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {error ?? `No parcel matches tracking code ${normalizedCode}.`}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Hero Status + 4-Step Stepper */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <span className="inline-block rounded-md bg-slate-900 px-2.5 py-1 font-mono text-sm font-extrabold text-ochre-400">
                    {data.tracking_code}
                  </span>
                  <h2 className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
                    {data.package_description}
                  </h2>
                </div>
                <StatusBadge status={data.status} />
              </div>

              {data.status === 'CANCELLED' ? (
                <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
                  This dispatch was cancelled by the seller before delivery.
                </div>
              ) : (
                <div className="mt-7">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                    {STEP_LABELS.map((label, idx) => {
                      const completed = idx <= activeStep;
                      const current = idx === activeStep;
                      return (
                        <div
                          key={label}
                          className={`rounded-xl border p-3.5 transition ${
                            current
                              ? 'border-ochre-500 bg-ochre-50/70 shadow-sm'
                              : completed
                                ? 'border-emerald-200 bg-emerald-50/50'
                                : 'border-slate-200 bg-slate-50/60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold ${
                                current
                                  ? 'bg-ochre-500 text-slate-950'
                                  : completed
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {completed && !current ? '✓' : idx + 1}
                            </span>
                            {idx === 2 && current && (
                              <Truck className="h-4 w-4 text-ochre-600" />
                            )}
                            {idx === 3 && completed && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            )}
                          </div>
                          <p
                            className={`mt-2.5 text-xs font-extrabold ${
                              completed ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* POPIA Masked Buyer Summary + Audit Timeline */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                    Masked Parcel Details
                  </h3>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Recipient (POPIA Masked)
                    </p>
                    <p className="mt-0.5 font-bold text-slate-900">
                      {data.buyer_name}
                    </p>
                    <p className="font-mono text-xs text-slate-600">
                      {data.buyer_phone}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Destination Area
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 font-bold text-slate-900">
                      <MapPin className="h-4 w-4 text-ochre-600" />
                      {data.delivery_area}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Package & Courier
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Package className="h-4 w-4 text-slate-500" />
                      {data.package_description}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Assigned Runner:{' '}
                      <span className="font-semibold text-slate-800">
                        {data.runner_name ?? 'Awaiting dispatch'}
                      </span>
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-7">
                <div className="mb-4 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-slate-700" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                    Custody Audit Timeline
                  </h3>
                </div>

                <ol className="relative ml-2 space-y-5 border-l-2 border-slate-200 pl-5">
                  {data.events.map((event, idx) => {
                    const isLatest = idx === data.events.length - 1;
                    return (
                      <li key={event.id} className="relative">
                        <span
                          className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                            isLatest ? 'bg-ochre-500' : 'bg-slate-400'
                          }`}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <StatusBadge status={event.status} />
                          <time className="font-mono text-[11px] text-slate-500">
                            {new Date(event.created_at).toLocaleString()}
                          </time>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                          {event.note}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
