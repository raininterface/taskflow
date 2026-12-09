import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader } from '../components/pixel.tsx';
import { ErrorState } from '../components/ui/feedback.tsx';
import { useMe } from '../lib/queries.ts';

function FullScreenLoader() {
  return <div className="grid h-full place-items-center bg-canvas"><Loader label="Loading TaskFlow" size={32} /></div>;
}

export function RequireAuth() {
  const me = useMe();
  const loc = useLocation();
  if (me.isPending) return <FullScreenLoader />;
  if (me.isError) return <ErrorState message="Cannot reach the server." onRetry={() => void me.refetch()} />;
  if (!me.data) return <Navigate to="/sign-in" replace state={{ from: loc.pathname + loc.search }} />;
  return <Outlet />;
}

export function PublicOnly() {
  const me = useMe();
  if (me.isPending) return <FullScreenLoader />;
  if (me.data) return <Navigate to="/" replace />;
  return <Outlet />;
}
