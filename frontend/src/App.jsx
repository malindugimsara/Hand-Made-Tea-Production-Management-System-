import React, { useState, useEffect, Suspense, lazy } from 'react'; 
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { Analytics } from "@vercel/analytics/react";
import LoadingSpinner from './components/LoadingSpinner';
import { HandmadeRoutes } from './pages/HandmadeRoutes';
import { PackingRoutes } from './pages/PackingRoutes';
import FactoryRouter from './pages/FactoryRouter';
import LocalSaleRouter from './pages/LocalSaleRouter';
import ManufacturerRouter from './pages/ManufacturerRouter';
import AdminRouter from './pages/AdminRouter';
import api from './services/api';
import { ChristmasProvider } from './context/ChristmasContext';
import { SnowfallOverlay } from './components/christmas/ChristmasEffects';

// Route-based Code Splitting (Lazy-loaded chunks)
const Login = lazy(() => import('./pages/Login'));
const DeveloperSection = lazy(() => import('./pages/systerm update/DeveloperSection'));
const SystemUpdates = lazy(() => import('./pages/systerm update/SystemUpdates'));
const SystemBackup = lazy(() => import('./pages/systerm update/SystemBackup'));
const ActivityLogs = lazy(() => import('./pages/systerm update/ActivityLogs'));

const PUBLIC_VAPID_KEY = import.meta.env.VITE_PUBLIC_VAPID_KEY;

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const ProtectedRoute = () => {
  const token = localStorage.getItem('token');
  return token ? <Outlet /> : <Navigate to="/login" replace />;
};

const DeveloperRoute = () => {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('userRole') || localStorage.getItem('role');
  if (!token) return <Navigate to="/login" replace />;
  if (role !== 'Developer') {
    toast.error("Access Denied. Restricted to Developers only.");
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

function NotificationManager() {
  const location = useLocation();
  const [showNotificationBtn, setShowNotificationBtn] = useState(false);

  const subscribeToNotifications = async ({ silent = false } = {}) => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      if (!silent) toast.error('Service Worker / Push not supported in this browser.');
      return;
    }

    const token = localStorage.getItem('token');
    const userRole = (localStorage.getItem('userRole') || '').toLowerCase();
    if (!token || userRole === 'viewer' || userRole === 'view') return;

    try {
      const register = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;

      let subscription = await register.pushManager.getSubscription();
      if (!subscription && !silent) {
        subscription = await register.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(PUBLIC_VAPID_KEY),
        });
      }
      if (!subscription) return;

      const res = await api.post('/api/notifications/subscribe', {
        ...subscription.toJSON(),
        silent,
      });

      if (res.ok && !silent) {
        toast.success('Notifications Enabled Successfully!');
        setShowNotificationBtn(false);
      } else if (!res.ok && !silent) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Cannot subscribe to notifications');
      }
    } catch (error) {
      console.error('Subscription error:', error);
      if (!silent) toast.error('Cannot subscribe to notifications');
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userRole = (localStorage.getItem('userRole') || '').toLowerCase();
    const isViewer = userRole === 'viewer' || userRole === 'view';

    if (!token || isViewer || !('Notification' in window) || !PUBLIC_VAPID_KEY) {
      setShowNotificationBtn(false);
      return;
    }

    if (Notification.permission === 'default') {
      setShowNotificationBtn(true);
    } else {
      setShowNotificationBtn(false);
      if (Notification.permission === 'granted') {
        const username = localStorage.getItem('username') || 'user';
        const syncKey = `push_synced_${username}`;
        if (!sessionStorage.getItem(syncKey)) {
          sessionStorage.setItem(syncKey, '1');
          subscribeToNotifications({ silent: true });
        }
      }
    }
  }, [location.pathname]);

  if (!showNotificationBtn) return null;

  return (
    <button
      onClick={() => subscribeToNotifications({ silent: false })}
      style={{
        position: 'fixed', bottom: '20px', right: '20px', zIndex: 9999,
        padding: '10px 15px', backgroundColor: '#1B6A31', color: 'white',
        border: '1px solid rgba(250, 204, 21, 0.5)', borderRadius: '12px', cursor: 'pointer',
        fontWeight: 700, fontSize: '13px',
        boxShadow: '0 8px 20px rgba(20, 83, 45, 0.25)'
      }}
    >
      🔔 Enable Notifications
    </button>
  );
}

export default function App() {
  return (
    <ChristmasProvider>
      <BrowserRouter>
        <Toaster
          position="top-center"
          toastOptions={{
            className:
              '!bg-white dark:!bg-zinc-900 !text-gray-800 dark:!text-zinc-100 !border !border-gray-200 dark:!border-zinc-700 !shadow-lg !rounded-xl !font-semibold',
          }}
        />
        <SnowfallOverlay />
        <Analytics />
        <NotificationManager />

      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Login />} />

          {/* Protected */}
          <Route element={<ProtectedRoute />}>
            {AdminRouter()}
            
            {/* Developer Only Routes */}
            <Route element={<DeveloperRoute />}>
              <Route path="/developer-section" element={<DeveloperSection />} />
              <Route path="/system-updates" element={<SystemUpdates />} />
              <Route path="/system-backup" element={<SystemBackup />} />
              <Route path="/activity-logs" element={<ActivityLogs />} />
            </Route>
            
            {HandmadeRoutes()}
            {PackingRoutes()}
            {FactoryRouter()}
            {LocalSaleRouter()}
            {ManufacturerRouter()}
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
    </ChristmasProvider>
  );
}
