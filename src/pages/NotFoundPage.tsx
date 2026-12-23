import { Link } from 'react-router-dom';

export const NotFoundPage = () => (
  <main className="min-h-screen bg-background text-text flex items-center justify-center p-6">
    <div className="max-w-md w-full bg-surface border border-surface-highlight rounded-lg p-8 text-center space-y-4">
      <h1 className="text-3xl font-bold text-primary">Page not found</h1>
      <p className="text-text-secondary">
        The page you requested does not exist or may have moved.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link to="/" className="ui-button ui-button-primary">Go home</Link>
        <Link to="/login" className="ui-button ui-button-secondary">Sign in</Link>
      </div>
    </div>
  </main>
);
