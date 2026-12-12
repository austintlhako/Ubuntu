import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './services/authContext';

const Login = lazy(() =>
  import('./pages/Login').then((m) => ({ default: m.Login })),
);
const TrackParcel = lazy(() =>
  import('./pages/public/TrackParcel').then((m) => ({
    default: m.TrackParcel,
  })),
);
const RunnerDashboard = lazy(() =>
  import('./pages/runner/Dashboard').then((m) => ({
    default: m.RunnerDashboard,
  })),
);
const Scanner = lazy(() =>
  import('./pages/runner/Scanner').then((m) => ({ default: m.Scanner })),
);
const SellerDashboard = lazy(() =>
  import('./pages/seller/Dashboard').then((m) => ({
    default: m.SellerDashboard,
  })),
);
const DeliveryDetail = lazy(() =>
  import('./pages/seller/DeliveryDetail').then((m) => ({
    default: m.DeliveryDetail,
  })),
);
const NewDelivery = lazy(() =>
  import('./pages/seller/NewDelivery').then((m) => ({
    default: m.NewDelivery,
  })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900 border-t-ochre-500" />
        <span className="text-sm font-semibold text-slate-700">
          Loading Ubuntu...
        </span>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />

            <Route
              path="/seller/dashboard"
              element={
                <ProtectedRoute allowedRoles={['SELLER']}>
                  <SellerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/deliveries/new"
              element={
                <ProtectedRoute allowedRoles={['SELLER']}>
                  <NewDelivery />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/deliveries/:id"
              element={
                <ProtectedRoute allowedRoles={['SELLER']}>
                  <DeliveryDetail />
                </ProtectedRoute>
              }
            />

            <Route
              path="/runner/dashboard"
              element={
                <ProtectedRoute allowedRoles={['RUNNER']}>
                  <RunnerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/runner/scan"
              element={
                <ProtectedRoute allowedRoles={['RUNNER']}>
                  <Scanner />
                </ProtectedRoute>
              }
            />

            <Route path="/track/:trackingCode" element={<TrackParcel />} />

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
