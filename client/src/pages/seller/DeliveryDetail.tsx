import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  MapPin,
  Printer,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { ApiError, deliveriesApi } from '../../services/api';
import type { Delivery, RunnerOption } from '../../types/delivery';

export function DeliveryDetail() {
  const { id } = useParams<{ id: string }>();
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [runners, setRunners] = useState<RunnerOption[]>([]);
  const [selectedRunner, setSelectedRunner] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedTrack, setCopiedTrack] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    Promise.all([deliveriesApi.getById(id), deliveriesApi.listRunners()])
      .then(([detail, runnerList]) => {
        if (cancelled) return;
        setDelivery(detail);
        setRunners(runnerList);
        setSelectedRunner(detail.runner_id ?? runnerList[0]?.id ?? '');
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load dispatch label.',
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleAssign = async () => {
    if (!delivery || !selectedRunner) return;
    setAssigning(true);
    setError(null);
    try {
      const updated = await deliveriesApi.assignRunner(
        delivery.id,
        selectedRunner,
      );
      setDelivery(updated);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Runner assignment failed.',
      );
    } finally {
      setAssigning(false);
    }
  };

  const copyToken = async () => {
    if (!delivery) return;
    await navigator.clipboard.writeText(delivery.qr_token);
    setCopiedToken(true);
    window.setTimeout(() => setCopiedToken(false), 2000);
  };

  const copyTrackingUrl = async () => {
    if (!delivery) return;
    await navigator.clipboard.writeText(
      `${window.location.origin}/track/${delivery.tracking_code}`,
    );
    setCopiedTrack(true);
    window.setTimeout(() => setCopiedTrack(false), 2000);
  };

  const canAssignRunner =
    delivery?.status === 'PENDING' || delivery?.status === 'ASSIGNED';

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/seller/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dispatches
          </Link>

          {delivery && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyTrackingUrl()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                {copiedTrack ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Tracking URL Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Buyer Tracking URL
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Printer className="h-3.5 w-3.5 text-ochre-400" />
                Print Dispatch Label
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm font-semibold text-slate-500">
            Loading dispatch label...
          </div>
        ) : !delivery ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm font-semibold text-slate-600">
            Dispatch record not found.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Printable Parcel Dispatch Label */}
            <section className="rounded-2xl border-2 border-slate-900 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-slate-200 pb-5">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-ochre-700">
                    Ubuntu Printable Dispatch Label
                  </p>
                  <h1 className="mt-1 font-mono text-3xl font-extrabold tracking-tight text-slate-900">
                    {delivery.tracking_code}
                  </h1>
                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    From: {delivery.seller?.store_name ?? 'Kasi Threads SA'}
                  </p>
                </div>
                <StatusBadge status={delivery.status} />
              </div>

              <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-5">
                  <QRCodeSVG
                    value={delivery.qr_token}
                    size={164}
                    level="H"
                    includeMargin
                  />
                  <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Handover Verification QR
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyToken()}
                    className="no-print mt-2 inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {copiedToken ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        Token Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy QR Token
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-3.5 sm:col-span-7">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Recipient
                    </p>
                    <p className="text-base font-extrabold text-slate-900">
                      {delivery.buyer_name}
                    </p>
                    <p className="text-sm font-medium text-slate-700">
                      {delivery.buyer_phone}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Destination Suburb & Address
                    </p>
                    <p className="inline-flex items-center gap-1 text-sm font-bold text-ochre-800">
                      <MapPin className="h-3.5 w-3.5" />
                      {delivery.suburb}, {delivery.city}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-700">
                      {delivery.delivery_address}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Parcel Item
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-slate-900">
                        {delivery.package_description}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Parcel Value
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900">
                        R {Number(delivery.price_zar).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                Runner must scan this QR token upon doorstep handover to unlock
                DELIVERED status.
              </div>
            </section>

            {/* Runner Assignment + Audit Timeline */}
            <aside className="no-print space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-ochre-600" />
                  <h2 className="text-base font-extrabold text-slate-900">
                    Runner Assignment
                  </h2>
                </div>

                {delivery.runner ? (
                  <p className="mb-4 text-sm text-slate-700">
                    Currently assigned to{' '}
                    <span className="font-bold text-slate-900">
                      {delivery.runner.name}
                    </span>{' '}
                    ({delivery.runner.phone})
                  </p>
                ) : (
                  <p className="mb-4 text-sm text-slate-500">
                    No runner assigned yet.
                  </p>
                )}

                {canAssignRunner ? (
                  <div className="space-y-3">
                    <select
                      aria-label="Assign Runner"
                      value={selectedRunner}
                      onChange={(e) => setSelectedRunner(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-ochre-600 focus:outline-none"
                    >
                      {runners.map((runner) => (
                        <option key={runner.id} value={runner.id}>
                          {runner.name} ({runner.phone})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={assigning || !selectedRunner}
                      onClick={() => void handleAssign()}
                      className="w-full rounded-lg bg-ochre-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 transition hover:bg-ochre-400 disabled:opacity-60"
                    >
                      {assigning
                        ? 'Updating Assignment...'
                        : delivery.runner
                          ? 'Reassign Runner'
                          : 'Assign Runner'}
                    </button>
                  </div>
                ) : (
                  <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
                    Runner assignment is locked once the parcel is{' '}
                    {delivery.status}.
                  </p>
                )}
              </div>

              {/* Vertical Audit Timeline */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-slate-700" />
                  <h2 className="text-base font-extrabold text-slate-900">
                    Immutable Audit Trail
                  </h2>
                </div>

                <ol className="relative ml-2 space-y-5 border-l-2 border-slate-200 pl-5">
                  {delivery.events.map((event, idx) => {
                    const isLatest = idx === delivery.events.length - 1;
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
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
