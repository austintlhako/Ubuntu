import {
  ArrowLeftRight,
  LogOut,
  Menu,
  Package,
  Plus,
  QrCode,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../services/useAuth';
import type { DemoRoleKey } from '../types/delivery';

export function Navbar() {
  const { user, quickLogin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState<DemoRoleKey | null>(null);

  if (!user) {
    return null;
  }

  const isSeller = user.role === 'SELLER';

  const handleRoleSwitch = async (target: DemoRoleKey) => {
    setSwitchingRole(target);
    try {
      const switched = await quickLogin(target);
      setMobileOpen(false);
      navigate(
        switched.role === 'SELLER' ? '/seller/dashboard' : '/runner/dashboard',
      );
    } finally {
      setSwitchingRole(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = (path: string) => {
    const active = location.pathname.startsWith(path);
    return `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
      active
        ? 'bg-ochre-500 text-slate-950'
        : 'text-slate-200 hover:bg-slate-800 hover:text-white'
    }`;
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-800 bg-slate-900 text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            to={isSeller ? '/seller/dashboard' : '/runner/dashboard'}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ochre-500 text-slate-950 shadow-sm">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-white">
                  UBUNTU
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ochre-400">
                  {isSeller ? 'Seller' : 'Runner'}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-400">
                {isSeller
                  ? (user.store_name ?? 'Merchant Portal')
                  : 'Courier Dispatch Unit'}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1.5 md:flex">
            {isSeller ? (
              <>
                <Link
                  to="/seller/dashboard"
                  className={navLinkClass('/seller/dashboard')}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Dispatches
                </Link>
                <Link
                  to="/seller/deliveries/new"
                  className={navLinkClass('/seller/deliveries/new')}
                >
                  <Plus className="h-4 w-4" />
                  New Label
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/runner/dashboard"
                  className={navLinkClass('/runner/dashboard')}
                >
                  <Truck className="h-4 w-4" />
                  My Queue
                </Link>
                <Link
                  to="/runner/scan"
                  className={navLinkClass('/runner/scan')}
                >
                  <QrCode className="h-4 w-4" />
                  QR Handover
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 p-1">
            <span className="inline-flex items-center gap-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <ArrowLeftRight className="h-3 w-3 text-ochre-400" />
              Switch
            </span>
            {(
              [
                { key: 'SELLER', label: 'Seller' },
                { key: 'RUNNER_1', label: 'Sipho' },
                { key: 'RUNNER_2', label: 'Lerato' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.key}
                type="button"
                disabled={switchingRole !== null}
                onClick={() => void handleRoleSwitch(preset.key)}
                className="rounded px-2 py-1 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white disabled:opacity-50"
              >
                {switchingRole === preset.key ? '...' : preset.label}
              </button>
            ))}
          </div>

          <div className="h-6 w-px bg-slate-700" />

          <div className="text-right">
            <p className="text-xs font-semibold text-white">{user.name}</p>
            <p className="text-[11px] text-slate-400">{user.email}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-slate-700 p-2 text-slate-200 hover:bg-slate-800 md:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-slate-900 px-4 py-4 md:hidden">
          <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <p className="text-sm font-semibold text-white">{user.name}</p>
              <p className="text-xs text-slate-400">
                {isSeller ? (user.store_name ?? 'Seller') : 'Runner'} ·{' '}
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>

          <div className="mb-3 flex flex-col gap-1.5">
            {isSeller ? (
              <>
                <Link
                  to="/seller/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/seller/dashboard')}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Dispatches
                </Link>
                <Link
                  to="/seller/deliveries/new"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/seller/deliveries/new')}
                >
                  <Plus className="h-4 w-4" />
                  New Label
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/runner/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/runner/dashboard')}
                >
                  <Truck className="h-4 w-4" />
                  My Queue
                </Link>
                <Link
                  to="/runner/scan"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass('/runner/scan')}
                >
                  <QrCode className="h-4 w-4" />
                  QR Handover
                </Link>
              </>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-800/60 p-2.5">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Quick Role Switcher
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: 'SELLER', label: 'Seller' },
                  { key: 'RUNNER_1', label: 'Sipho (R1)' },
                  { key: 'RUNNER_2', label: 'Lerato (R2)' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  disabled={switchingRole !== null}
                  onClick={() => void handleRoleSwitch(preset.key)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs font-semibold text-slate-200 hover:border-ochre-500"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
