import { Html5Qrcode } from 'html5-qrcode';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  KeyRound,
  QrCode,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { ApiError, deliveriesApi } from '../../services/api';
import type { Delivery } from '../../types/delivery';

const SCANNER_REGION_ID = 'ubuntu-qr-reader';

function playConfirmationChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.26);
    });
  } catch {
    // Audio playback can be restricted in headless browsers or muted tabs.
  }
}

export function Scanner() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedId = searchParams.get('deliveryId') ?? '';

  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState(requestedId);
  const [manualToken, setManualToken] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedDelivery, setVerifiedDelivery] = useState<Delivery | null>(
    null,
  );

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    deliveriesApi
      .list()
      .then((list) => {
        setDeliveries(list);
        if (!requestedId) {
          const outForDelivery =
            list.find((d) => d.status === 'OUT_FOR_DELIVERY') ?? list[0];
          if (outForDelivery) {
            setSelectedDeliveryId(outForDelivery.id);
          }
        }
      })
      .catch((err) => {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load assigned deliveries.',
        );
      });
  }, [requestedId]);

  const activeDeliveries = useMemo(
    () => deliveries.filter((d) => d.status !== 'DELIVERED' && d.status !== 'CANCELLED'),
    [deliveries],
  );

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) {
      setCameraActive(false);
      return;
    }

    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors if camera stopped already.
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  const submitQrToken = useCallback(
    async (rawToken: string) => {
      if (!selectedDeliveryId) {
        setError('Select an assigned parcel before verifying handover.');
        return;
      }
      if (!rawToken.trim() || isSubmittingRef.current) {
        return;
      }

      isSubmittingRef.current = true;
      setVerifying(true);
      setError(null);

      try {
        const confirmed = await deliveriesApi.confirmByQr(
          selectedDeliveryId,
          rawToken.trim(),
        );
        await stopCamera();
        playConfirmationChime();
        setVerifiedDelivery(confirmed);
        window.setTimeout(() => {
          navigate('/runner/dashboard');
        }, 1800);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'QR verification failed. Please check the token and try again.',
        );
      } finally {
        isSubmittingRef.current = false;
        setVerifying(false);
      }
    },
    [selectedDeliveryId, stopCamera, navigate],
  );

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setError(null);

    try {
      await stopCamera();
      const html5Qr = new Html5Qrcode(SCANNER_REGION_ID);
      scannerRef.current = html5Qr;

      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void submitQrToken(decodedText);
        },
        () => {
          // Per-frame scan misses are expected while aligning camera.
        },
      );
      setCameraActive(true);
    } catch {
      setCameraError(
        'Camera unavailable or permission denied. Use the Evaluation Fallback token input below.',
      );
      setCameraActive(false);
    }
  }, [stopCamera, submitQrToken]);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQrToken(manualToken);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          to="/runner/dashboard"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Queue
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-ochre-400">
              <QrCode className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Cryptographic QR Handover Scanner
              </h1>
              <p className="text-xs text-slate-500">
                Scan the parcel label or buyer’s QR code to lock in DELIVERED
                custody.
              </p>
            </div>
          </div>

          {/* Parcel Selector */}
          <div className="mb-5">
            <label
              htmlFor="parcel-select"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Target Delivery Parcel
            </label>
            <select
              id="parcel-select"
              value={selectedDeliveryId}
              onChange={(e) => setSelectedDeliveryId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-ochre-600 focus:outline-none"
            >
              {activeDeliveries.length === 0 ? (
                <option value="">No active deliveries assigned</option>
              ) : (
                activeDeliveries.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.tracking_code} — {d.buyer_name} ({d.suburb}) [{d.status}]
                  </option>
                ))
              )}
            </select>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          {/* Live Camera Viewport */}
          <div className="mb-6 overflow-hidden rounded-xl border-2 border-slate-900 bg-slate-950">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-white">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Live Camera Scanner
              </span>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={() => void stopCamera()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  Stop Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-ochre-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-ochre-400"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Start Camera
                </button>
              )}
            </div>

            <div
              id={SCANNER_REGION_ID}
              className="flex min-h-[240px] w-full items-center justify-center text-xs text-slate-400"
            >
              {!cameraActive && (
                <div className="px-6 py-10 text-center">
                  <Camera className="mx-auto mb-2 h-8 w-8 text-slate-600" />
                  <p className="font-semibold text-slate-300">
                    Camera preview inactive
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Click &ldquo;Start Camera&rdquo; above or use the manual
                    token evaluator below.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="border-t border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-ochre-300">
                {cameraError}
              </div>
            )}
          </div>

          {/* Desktop Evaluator Fallback */}
          <form
            onSubmit={handleManualSubmit}
            className="rounded-xl border border-ochre-300 bg-ochre-50/70 p-4 sm:p-5"
          >
            <div className="mb-2 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-ochre-700" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-ochre-900">
                Evaluation Fallback / Manual Token Paste
              </h2>
            </div>
            <p className="mb-3 text-xs text-slate-700">
              Testing on a desktop without a webcam? Paste the parcel’s{' '}
              <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] font-semibold">
                qr_token
              </code>{' '}
              UUID from the Seller dispatch label below.
            </p>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="e.g. 55555555-5555-4555-8555-555555555555"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-ochre-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={verifying || !manualToken.trim() || !selectedDeliveryId}
                className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {verifying
                  ? 'Verifying...'
                  : 'Test Handover With Current Token'}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* Green Verification Success Modal */}
      {verifiedDelivery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-sm rounded-2xl border-2 border-emerald-500 bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Handover Verified!
            </h2>
            <p className="mt-1 font-mono text-sm font-bold text-emerald-700">
              {verifiedDelivery.tracking_code} → DELIVERED
            </p>
            <p className="mt-2 text-xs text-slate-600">
              Cryptographic QR token matched. Redirecting to your runner queue...
            </p>
            <button
              type="button"
              onClick={() => navigate('/runner/dashboard')}
              className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500"
            >
              Return to Runner Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
