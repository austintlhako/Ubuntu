import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { TrackParcel } from './pages/public/TrackParcel';
import { RunnerDashboard } from './pages/runner/Dashboard';
import { Scanner } from './pages/runner/Scanner';
import { SellerDashboard } from './pages/seller/Dashboard';
import { DeliveryDetail } from './pages/seller/DeliveryDetail';
import { NewDelivery } from './pages/seller/NewDelivery';
import { AuthProvider } from './services/authContext';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
