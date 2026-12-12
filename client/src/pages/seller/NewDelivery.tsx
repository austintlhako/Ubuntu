import { ArrowLeft, PackagePlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { ApiError, deliveriesApi } from '../../services/api';

const SUBURB_OPTIONS = [
  'Braamfontein',
  'Maboneng',
  'Soweto',
  'Sandton',
  'Rosebank',
  'Pretoria Central',
] as const;

export function NewDelivery() {
  const navigate = useNavigate();

  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('+27');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [suburb, setSuburb] = useState<string>(SUBURB_OPTIONS[0]);
  const [packageDescription, setPackageDescription] = useState('');
  const [priceZar, setPriceZar] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const numericPrice = Number(priceZar);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Enter a valid parcel value in ZAR.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await deliveriesApi.create({
        buyer_name: buyerName,
        buyer_phone: buyerPhone,
        delivery_address: deliveryAddress,
        suburb,
        city: suburb === 'Pretoria Central' ? 'Pretoria' : 'Johannesburg',
        package_description: packageDescription,
        price_zar: numericPrice,
      });
      navigate(`/seller/deliveries/${created.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not create dispatch label.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link
          to="/seller/dashboard"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dispatches
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ochre-100 text-ochre-700">
              <PackagePlus className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Create Parcel Dispatch Label
              </h1>
              <p className="text-xs text-slate-500">
                Generates a unique UBU tracking code and cryptographic handover
                QR token.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="buyer-name"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Buyer Name
                </label>
                <input
                  id="buyer-name"
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Thabo Mbeki"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-ochre-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="buyer-phone"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Buyer Phone
                </label>
                <input
                  id="buyer-phone"
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="+27834567890"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-ochre-600 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  South African format: +27 followed by 9 digits (masked on
                  public tracker).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="suburb"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  Suburb / Zone
                </label>
                <select
                  id="suburb"
                  value={suburb}
                  onChange={(e) => setSuburb(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-ochre-600 focus:outline-none"
                >
                  {SUBURB_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="price-zar"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
                >
                  COD / Value Amount (ZAR)
                </label>
                <input
                  id="price-zar"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={priceZar}
                  onChange={(e) => setPriceZar(e.target.value)}
                  placeholder="850.00"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-ochre-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="street-address"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Street Address
              </label>
              <input
                id="street-address"
                type="text"
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="12 Biccard St, Braamfontein, Johannesburg"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-ochre-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="package-description"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Item Description
              </label>
              <input
                id="package-description"
                type="text"
                required
                value={packageDescription}
                onChange={(e) => setPackageDescription(e.target.value)}
                placeholder="Sneakers - UK 8"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-ochre-600 focus:outline-none"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting
                  ? 'Manifesting Parcel...'
                  : 'Generate Dispatch Label & QR'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
