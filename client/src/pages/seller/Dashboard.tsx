import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Package,
  Plus,
  Search,
  TrendingUp,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { StatusBadge } from '../../components/StatusBadge';
import { ApiError, deliveriesApi } from '../../services/api';
import { useAuth } from '../../services/useAuth';
import type {
  Delivery,
  DeliveryStatus,
  RunnerOption,
} from '../../types/delivery';

type FilterTab = 'ALL' | 'PENDING' | 'ASSIGNED' | 'OUT_FOR_DELIVERY' | 'DELIVERED';

const FILTER_TABS: ReadonlyArray<{ key: FilterTab; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export function SellerDashboard() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [runners, setRunners] = useState<RunnerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterTab>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [assignModalDelivery, setAssignModalDelivery] =
    useState<Delivery | null>(null);
  const [selectedRunnerId, setSelectedRunnerId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [todayKey] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    let cancelled = false;
    Promise.all([deliveriesApi.list(), deliveriesApi.listRunners()])
      .then(([deliveryList, runnerList]) => {
        if (cancelled) return;
        setDeliveries(deliveryList);
        setRunners(runnerList);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load seller dispatches.',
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

  const metrics = useMemo(() => {
    const activeStatuses: DeliveryStatus[] = [
      'PENDING',
      'ASSIGNED',
      'PICKED_UP',
      'OUT_FOR_DELIVERY',
    ];
    const totalActive = deliveries.filter((d) =>
      activeStatuses.includes(d.status),
    ).length;
    const outForDelivery = deliveries.filter(
      (d) => d.status === 'OUT_FOR_DELIVERY',
    ).length;

    const handedOverToday = deliveries.filter(
      (d) =>
        d.status === 'DELIVERED' &&
        d.delivered_at &&
        d.delivered_at.slice(0, 10) === todayKey,
    ).length;

    const completedOrCancelled = deliveries.filter(
      (d) => d.status === 'DELIVERED' || d.status === 'CANCELLED',
    );
    const deliveredTotal = deliveries.filter(
      (d) => d.status === 'DELIVERED',
    ).length;
    const successRate =
      completedOrCancelled.length === 0
        ? '100%'
        : `${Math.round((deliveredTotal / completedOrCancelled.length) * 100)}%`;

    return {
      totalActive,
      outForDelivery,
      handedOverToday,
      successRate,
    };
  }, [deliveries, todayKey]);

  const filteredDeliveries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return deliveries.filter((d) => {
      const matchesStatus =
        statusFilter === 'ALL' || d.status === statusFilter;
      if (!matchesStatus) return false;
      if (!query) return true;
      return (
        d.tracking_code.toLowerCase().includes(query) ||
        d.buyer_name.toLowerCase().includes(query) ||
        d.suburb.toLowerCase().includes(query) ||
        d.package_description.toLowerCase().includes(query)
      );
    });
  }, [deliveries, search, statusFilter]);

  const handleCopyTrackingUrl = async (delivery: Delivery) => {
    const url = `${window.location.origin}/track/${delivery.tracking_code}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(delivery.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === delivery.id ? null : prev));
    }, 2000);
  };

  const openAssignModal = (delivery: Delivery) => {
    setAssignModalDelivery(delivery);
    setSelectedRunnerId(delivery.runner_id ?? runners[0]?.id ?? '');
  };

  const handleAssignRunner = async () => {
    if (!assignModalDelivery || !selectedRunnerId) return;
    setAssigning(true);
    setError(null);
    try {
      const updated = await deliveriesApi.assignRunner(
        assignModalDelivery.id,
        selectedRunnerId,
      );
      setDeliveries((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setAssignModalDelivery(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to assign runner.',
      );
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ochre-700">
              {user?.store_name ?? 'Seller Command Center'}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Dispatch Manifests & Runners
            </h1>
          </div>

          <Link
            to="/seller/deliveries/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4 text-ochre-400" />
            Create Dispatch Label
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {/* Metric Cards */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Total Active Deliveries
              </span>
              <Package className="h-5 w-5 text-slate-700" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {metrics.totalActive}
            </p>
          </div>

          <div className="rounded-xl border border-ochre-200 bg-ochre-50/50 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ochre-800">
                Out for Delivery
              </span>
              <Truck className="h-5 w-5 text-ochre-600" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {metrics.outForDelivery}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Handed Over Today
              </span>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {metrics.handedOverToday}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Success Rate
              </span>
              <TrendingUp className="h-5 w-5 text-ochre-600" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {metrics.successRate}
            </p>
          </div>
        </section>

        {/* Search & Filter Toolbar */}
        <section className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tracking code (UBU-...), buyer, suburb, or item..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ochre-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Deliveries Table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500">
              Loading dispatch manifests...
            </div>
          ) : filteredDeliveries.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Package className="mx-auto mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-bold text-slate-800">
                No matching dispatches found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Create a new dispatch label or adjust your status filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Tracking Code
                    </th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Customer & Suburb
                    </th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Assigned Runner
                    </th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredDeliveries.map((delivery) => {
                    const canAssign =
                      delivery.status === 'PENDING' ||
                      delivery.status === 'ASSIGNED';

                    return (
                      <tr
                        key={delivery.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-4 py-4">
                          <span className="inline-flex items-center rounded-md border border-slate-300 bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-ochre-400">
                            {delivery.tracking_code}
                          </span>
                          <p className="mt-1 max-w-[200px] truncate text-xs text-slate-500">
                            {delivery.package_description}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-sm font-bold text-slate-900">
                            {delivery.buyer_name}
                          </p>
                          <p className="text-xs text-slate-600">
                            {delivery.suburb}, {delivery.city}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          {delivery.runner ? (
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {delivery.runner.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {delivery.runner.phone}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs font-medium italic text-slate-400">
                              Unassigned
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <StatusBadge status={delivery.status} />
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyTrackingUrl(delivery)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              {copiedId === delivery.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  Copied!
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copy Buyer Tracking URL
                                </>
                              )}
                            </button>

                            <Link
                              to={`/seller/deliveries/${delivery.id}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              View Label / Details
                            </Link>

                            {canAssign && (
                              <button
                                type="button"
                                onClick={() => openAssignModal(delivery)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-ochre-500 px-2.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-ochre-400"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                Assign Runner
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Assign Runner Modal */}
      {assignModalDelivery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <p className="font-mono text-xs font-bold text-ochre-700">
                  {assignModalDelivery.tracking_code}
                </p>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Assign Dispatch Runner
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalDelivery(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mb-4 text-xs text-slate-600">
              Destination:{' '}
              <span className="font-semibold text-slate-900">
                {assignModalDelivery.suburb}, {assignModalDelivery.city}
              </span>
            </p>

            <label
              htmlFor="runner-select"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Select Available Runner
            </label>
            <select
              id="runner-select"
              value={selectedRunnerId}
              onChange={(e) => setSelectedRunnerId(e.target.value)}
              className="mb-6 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-ochre-600 focus:outline-none"
            >
              {runners.map((runner) => (
                <option key={runner.id} value={runner.id}>
                  {runner.name} ({runner.phone})
                </option>
              ))}
            </select>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalDelivery(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={assigning || !selectedRunnerId}
                onClick={() => void handleAssignRunner()}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {assigning ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
