import type { DeliveryStatus } from '../types/delivery';

const STATUS_STYLES: Record<
  DeliveryStatus,
  { label: string; classes: string; dot: string }
> = {
  PENDING: {
    label: 'Pending',
    classes: 'bg-slate-100 text-slate-800 border-slate-300',
    dot: 'bg-slate-500',
  },
  ASSIGNED: {
    label: 'Assigned',
    classes: 'bg-sky-50 text-sky-900 border-sky-200',
    dot: 'bg-sky-600',
  },
  PICKED_UP: {
    label: 'Picked Up',
    classes: 'bg-indigo-50 text-indigo-900 border-indigo-200',
    dot: 'bg-indigo-600',
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Delivery',
    classes: 'bg-ochre-100 text-ochre-900 border-ochre-300',
    dot: 'bg-ochre-600',
  },
  DELIVERED: {
    label: 'Delivered',
    classes: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    dot: 'bg-emerald-600',
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'bg-rose-50 text-rose-900 border-rose-200',
    dot: 'bg-rose-600',
  },
};

export function StatusBadge({ status }: { status: DeliveryStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${style.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
