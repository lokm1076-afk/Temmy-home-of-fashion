import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { useAuth } from "./context/Providers";
import Home from "./pages/Home";

const Shop = lazy(() => import("./pages/Shop"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Track = lazy(() => import("./pages/Track"));
const Contact = lazy(() => import("./pages/Contact"));
const Login = lazy(() => import("./pages/Login"));
const Account = lazy(() => import("./pages/Account"));
const LegalPage = lazy(() => import("./pages/LegalPage"));

function AdminGuard({ children }: { children: JSX.Element }) {
  const { isAdmin, loading } = useAuth();
  if (loading) return <p className="p-8">Loading…</p>;
  return isAdmin ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-sm">Loading…</p>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="product/:slug" element={<ProductPage />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="track" element={<Track />} />
          <Route path="contact" element={<Contact />} />
          <Route path="login" element={<Login />} />
          <Route path="account" element={<Account />} />
          <Route path="page/:key" element={<LegalPage />} />
        </Route>
        {/* Phase 2: admin dashboard mounts here, protected by AdminGuard + RLS */}
        <Route path="admin/*" element={<AdminGuard><p className="p-8">Admin dashboard: Phase 2</p></AdminGuard>} />
      </Routes>
    </Suspense>
  );
}
