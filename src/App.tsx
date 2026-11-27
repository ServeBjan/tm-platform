import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useSession } from '@/lib/session';
import { Spinner } from '@/components/ui';
import Landing from '@/pages/Landing';
import Start from '@/pages/Start';
import Login from '@/pages/Login';
import Join from '@/pages/public/Join';
import CardPage from '@/pages/public/CardPage';
import AppShell from '@/pages/app/AppShell';
import Home from '@/pages/app/Home';
import Customers from '@/pages/app/Customers';
import Scan from '@/pages/app/Scan';
import Messages from '@/pages/app/Messages';
import Settings from '@/pages/app/Settings';

const Designer = lazy(() => import('@/pages/app/Designer'));

function Loading() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center">
      <Spinner />
    </div>
  );
}

/** Signed in with a business, or off to log in / sign up. */
function NeedsBusiness({ children }: { children: ReactNode }) {
  const { session, ready, business, loadingBusinesses } = useSession();
  if (!ready || loadingBusinesses) return <Loading />;
  if (!session) return <Navigate to="/login" replace />;
  if (!business) return <Navigate to="/start" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/start" element={<Start />} />
      <Route path="/login" element={<Login />} />
      <Route path="/j/:slug" element={<Join />} />
      <Route path="/c/:token" element={<CardPage />} />
      <Route
        path="/app"
        element={
          <NeedsBusiness>
            <AppShell />
          </NeedsBusiness>
        }
      >
        <Route index element={<Home />} />
        <Route
          path="card"
          element={
            <Suspense fallback={<Loading />}>
              <Designer />
            </Suspense>
          }
        />
        <Route path="customers" element={<Customers />} />
        <Route path="scan" element={<Scan />} />
        <Route path="messages" element={<Messages />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
