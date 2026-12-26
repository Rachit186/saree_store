import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAdmin } from './context/AdminAuth';
import Login from './pages/Login';
import Layout from './pages/Layout';

// Heavy screens (charts, camera scanner) load only when opened.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Products = lazy(() => import('./pages/Products'));
const Orders = lazy(() => import('./pages/Orders'));
const InStoreSale = lazy(() => import('./pages/InStoreSale'));

/** Guard: no admin session -> login. (Real protection is the server's adminOnly middleware.) */
function RequireAdmin({ children }) {
  const { admin } = useAdmin();
  return admin?.role === 'admin' ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Suspense fallback={<p className="p-8">Loading…</p>}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<RequireAdmin><Layout /></RequireAdmin>}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="orders" element={<Orders />} />
          <Route path="in-store" element={<InStoreSale />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
