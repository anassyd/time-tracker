import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from './AuthProvider';
import { FullPageSpinner } from '../components/ui/Spinner';

/** Guards admin routes: no session → /login; a non-admin session is signed out (admin / manager only). */
export function RequireAdmin({ children }: { children: ReactNode }): React.JSX.Element {
  const { session, isLoading, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const isForbidden = Boolean(session) && !isAdmin;

  useEffect(() => {
    // Fire-and-forget: the auth listener re-renders this guard once the session is gone.
    if (isForbidden) void signOut();
  }, [isForbidden, signOut]);

  if (isLoading) return <FullPageSpinner />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (isForbidden) return <Navigate to="/login?forbidden=1" replace />;
  return <>{children}</>;
}
