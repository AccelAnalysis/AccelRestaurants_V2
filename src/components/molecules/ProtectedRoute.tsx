import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

interface ProtectedRouteProps {
  children: ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, loading, authError, retryAuth } = useAuthStore();
  const location = useLocation();

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-background text-text">Loading...</div>;
  }

  // Never allow anonymous TV player sessions into the restaurant admin dashboard
  if (!user || user.isAnonymous) {
    const destination = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(destination)}`} replace />;
  }

  if (authError) {
    return (
      <main className="flex h-screen items-center justify-center bg-background text-text p-6">
        <div className="max-w-md w-full bg-surface border border-surface-highlight rounded-lg p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-primary">Account setup incomplete</h1>
          <p className="text-sm text-text-secondary">{authError}</p>
          <button type="button" onClick={retryAuth} className="ui-button ui-button-primary">
            Retry loading account
          </button>
        </div>
      </main>
    );
  }

  return <>{children}</>;
};
