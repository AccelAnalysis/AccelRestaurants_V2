import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

interface SuperAdminRouteProps {
  children: ReactNode;
}

export const SuperAdminRoute = ({ children }: SuperAdminRouteProps) => {
  const { user, userProfile, originalProfile, loading, authError, retryAuth } = useAuthStore();
  const location = useLocation();

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-background text-text">Loading...</div>;
  }

  if (!user || user.isAnonymous) {
    const destination = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(destination)}`} replace />;
  }

  if (authError || !userProfile) {
    return (
      <main className="flex h-screen items-center justify-center bg-background text-text p-6">
        <div className="max-w-md w-full bg-surface border border-surface-highlight rounded-lg p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-primary">Unable to verify administrator access</h1>
          <p className="text-sm text-text-secondary">
            {authError || 'Your user profile could not be loaded.'}
          </p>
          <button type="button" onClick={retryAuth} className="ui-button ui-button-primary">
            Retry
          </button>
        </div>
      </main>
    );
  }

  const isAdmin = userProfile?.platformRole === 'admin' || originalProfile?.platformRole === 'admin';
  if (!isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
};
