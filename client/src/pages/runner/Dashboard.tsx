import {
  CheckCircle2,
  MapPin,
  Navigation,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { ApiError, deliveriesApi } from '../../services/api';
import { useAuth } from '../../services/useAuth';
import type { Delivery, DeliveryStatus } from '../../types/delivery';

function getBrowserCoordinates(): Promise<{
  current_latitude?: number;
  current_longitude?: number;
}> {
  if (!('geolocation' in navigator)) {
    return Promise.resolve({});
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          current_latitude: pos.coords.latitude,
          current_longitude: pos.coords.longitude,
        }),
      () => resolve({}),
      { timeout: 2500, maximumAge: 60_000 },
    );
  });
}

export function RunnerDashboard() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setError(null);
    try {
      const list = await deliveriesApi.list();
      setDeliveries(list);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load runner dispatch queue.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    deliveriesApi
      .list()
      .then((list) => {
        if (cancelled) return;
        setDeliveries(list);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load runner dispatch queue.',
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
  }, []);

  const activeTask = useMemo(
    () =>
      deliveries.find(
        (d) =>
          d.status === 'OUT_FOR_DELIVERY' ||
          d.status === 'PICKED_UP' ||
          d.status === 'ASSIGNED',
      ) ?? null,
    [deliveries],
  );

  const remainingTasks = useMemo(
    () => deliveries.filter((d) => d.id !== activeTask?.id),
    [deliveries, activeTask],
  );

  const handleAdvanceStatus = async (
    delivery: Delivery,
    nextStatus: Extract<DeliveryStatus, 'PICKED_UP' | 'OUT_FOR_DELIVERY'>,
  ) => {
    setUpdatingId(delivery.id);
    setError(null);
    try {
      const coords =
        nextStatus === 'OUT_FOR_DELIVERY'
          ? await getBrowserCoordinates()
          : {};
      const updated = await deliveriesApi.updateStatus(delivery.id, {
        status: nextStatus,
        ...coords,
      });
      setDeliveries((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to update parcel status.',
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ochre-700">
              Courier Mobile Console
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
              {user?.name ?? 'Runner'} Queue
            </h1>
          </div>

          <button
            type="button"
            onClick={() => void loadQueue()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm font-semibold text-slate-500">
            Loading assigned dispatches...
          </div>
        ) : (
          <div className="space-y-6">
            {/* Active Task Card */}
            {activeTask ? (
              <section className="overflow-hidden rounded-2xl border-2 border-slate-900 bg-white shadow-md">
                <div className="flex items-center justify-between bg-slate-900 px-5 py-3 text-white">
                  <div className="flex items-center gap-2">
                    <Navigation className="h-4 w-4 text-ochre-400" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-ochre-400">
                      Active Priority Drop
                    </span>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-white">
                    {activeTask.tracking_code}
                  </span>
                </div>

                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Store Pickup
                      </p>
                      <p className="text-sm font-bold text-slate-800">
                        {activeTask.seller?.store_name ??
                          activeTask.seller?.name ??
                          'Kasi Threads SA'}
                      </p>
                    </div>
                    <StatusBadge status={activeTask.status} />
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Deliver To
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-slate-900">
                      {activeTask.buyer_name}
                    </p>
                    <p className="mt-1 inline-flex items-start gap-1.5 text-sm font-semibold text-slate-700">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ochre-600" />
                      <span>
                        {activeTask.delivery_address} ({activeTask.suburb})
                      </span>
                    </p>
                    <p className="mt-2 text-xs font-medium text-slate-600">
                      Item: {activeTask.package_description} ·{' '}
                      <span className="font-mono font-bold text-slate-900">
                        R {Number(activeTask.price_zar).toFixed(2)}
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <a
                      href={`tel:${activeTask.buyer_phone}`}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-900 transition hover:bg-slate-100"
                    >
                      <Phone className="h-4 w-4 text-emerald-600" />
                      Tap to Call Buyer
                    </a>

                    {activeTask.status === 'ASSIGNED' && (
                      <button
                        type="button"
                        disabled={updatingId === activeTask.id}
                        onClick={() =>
                          void handleAdvanceStatus(activeTask, 'PICKED_UP')
                        }
                        className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                      >
                        <Package className="h-4 w-4 text-ochre-400" />
                        {updatingId === activeTask.id
                          ? 'Updating...'
                          : 'Mark as Picked Up'}
                      </button>
                    )}

                    {activeTask.status === 'PICKED_UP' && (
                      <button
                        type="button"
                        disabled={updatingId === activeTask.id}
                        onClick={() =>
                          void handleAdvanceStatus(
                            activeTask,
                            'OUT_FOR_DELIVERY',
                          )
                        }
                        className="flex items-center justify-center gap-2 rounded-xl bg-ochre-500 px-4 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-ochre-400 disabled:opacity-60"
                      >
                        <Truck className="h-4 w-4" />
                        {updatingId === activeTask.id
                          ? 'Starting...'
                          : 'Start Out for Delivery'}
                      </button>
                    )}

                    {activeTask.status === 'OUT_FOR_DELIVERY' && (
                      <Link
                        to={`/runner/scan?deliveryId=${activeTask.id}`}
                        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-500"
                      >
                        <QrCode className="h-4 w-4" />
                        Open QR Scanner for Handover
                      </Link>
                    )}
                  </div>

                  {activeTask.status !== 'OUT_FOR_DELIVERY' && (
                    <Link
                      to={`/runner/scan?deliveryId=${activeTask.id}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ochre-400 bg-ochre-50 px-4 py-3 text-sm font-bold text-ochre-900 transition hover:bg-ochre-100"
                    >
                      <QrCode className="h-4 w-4" />
                      Open QR Scanner for Handover
                    </Link>
                  )}
                </div>
              </section>
            ) : (
              <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-500" />
                <h2 className="text-base font-extrabold text-slate-900">
                  All Active Drops Completed
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  No pending pickups or in-transit parcels are currently
                  assigned to you.
                </p>
              </section>
            )}

            {/* Remaining Assigned / Historical Queue */}
            {remainingTasks.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Other Assigned & Completed Parcels ({remainingTasks.length})
                </h2>

                {remainingTasks.map((delivery) => (
                  <div
                    key={delivery.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-ochre-400">
                          {delivery.tracking_code}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {delivery.buyer_name}
                        </span>
                      </div>
                      <StatusBadge status={delivery.status} />
                    </div>

                    <p className="mt-2 text-xs text-slate-600">
                      {delivery.suburb}, {delivery.city} ·{' '}
                      {delivery.package_description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href={`tel:${delivery.buyer_phone}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Phone className="h-3.5 w-3.5 text-emerald-600" />
                        Call Buyer
                      </a>

                      {delivery.status === 'ASSIGNED' && (
                        <button
                          type="button"
                          disabled={updatingId === delivery.id}
                          onClick={() =>
                            void handleAdvanceStatus(delivery, 'PICKED_UP')
                          }
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          Mark as Picked Up
                        </button>
                      )}

                      {delivery.status === 'PICKED_UP' && (
                        <button
                          type="button"
                          disabled={updatingId === delivery.id}
                          onClick={() =>
                            void handleAdvanceStatus(
                              delivery,
                              'OUT_FOR_DELIVERY',
                            )
                          }
                          className="rounded-lg bg-ochre-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-ochre-400"
                        >
                          Start Out for Delivery
                        </button>
                      )}

                      {delivery.status === 'OUT_FOR_DELIVERY' && (
                        <Link
                          to={`/runner/scan?deliveryId=${delivery.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Scan QR
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
