import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './store';
import Layout from './components/Layout';
import { Loader, Toast } from './components/ui';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import OrderDetail from './pages/OrderDetail';
import Admin from './pages/Admin';
import ShopHome from './pages/shop/Home';
import Catalog from './pages/shop/Catalog';
import ProductPage from './pages/shop/ProductPage';
import Cart from './pages/shop/Cart';
import MyOrders from './pages/shop/Orders';
import MyDebts from './pages/shop/Debts';
import MyReturns from './pages/shop/Returns';
import Dashboard from './pages/work/Dashboard';
import WorkOrders from './pages/work/Orders';
import WorkDebts from './pages/work/Debts';
import WorkReturns from './pages/work/Returns';
import WorkShops from './pages/work/Shops';
import Products from './pages/work/Products';
import ProductForm from './pages/work/ProductForm';
import Stock from './pages/work/Stock';
import Team from './pages/work/Team';
import CompanySettings from './pages/work/Settings';
import More from './pages/work/More';
import Settings from './pages/Settings';
import Splash from './components/Splash';

export default function App() {
  return (
    <>
      <Splash />
      <Screens />
    </>
  );
}

function Screens() {
  const { user, me, loading, mode } = useApp();

  if (!user) {
    return (
      <>
        <Routes><Route path="*" element={<Login />} /></Routes>
        <Toast />
      </>
    );
  }
  if (loading && !me) return <Loader />;
  if (!me) return <Login />;
  if (!mode) {
    return (
      <>
        <Onboarding />
        <Toast />
      </>
    );
  }

  const home = mode === 'work' ? '/work' : mode === 'admin' ? '/admin' : '/';

  return (
    <Layout>
      <Routes>
        {mode === 'shop' && (
          <>
            <Route path="/" element={<ShopHome />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/debts" element={<MyDebts />} />
            <Route path="/returns" element={<MyReturns />} />
          </>
        )}
        {mode === 'work' && (
          <>
            <Route path="/work" element={<Dashboard />} />
            <Route path="/work/orders" element={<WorkOrders />} />
            <Route path="/work/debts" element={<WorkDebts />} />
            <Route path="/work/returns" element={<WorkReturns />} />
            <Route path="/work/shops" element={<WorkShops />} />
            <Route path="/work/products" element={<Products />} />
            <Route path="/work/products/:id" element={<ProductForm />} />
            <Route path="/work/stock" element={<Stock />} />
            <Route path="/work/team" element={<Team />} />
            <Route path="/work/settings" element={<CompanySettings />} />
            <Route path="/work/more" element={<More />} />
          </>
        )}
        {mode === 'admin' && <Route path="/admin" element={<Admin />} />}
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/work/orders/:id" element={<OrderDetail />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="*" element={<Navigate to={home} replace />} />
      </Routes>
    </Layout>
  );
}
