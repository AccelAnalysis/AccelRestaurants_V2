import { Link } from 'react-router-dom';
import { DirectionAHeader, DirectionAFooter } from '../components/marketing/DirectionAChrome';

export const NotFoundPage = () => (
  <div className="dd-marketing">
    <DirectionAHeader />
    <main className="flex-1 dd-band-white flex items-center" style={{ paddingTop: 'calc(var(--aa-header-h) + 64px)', paddingBottom: '80px' }}>
      <div className="aa-container max-w-2xl space-y-6">
        <span className="dd-accent-rule" aria-hidden="true" />
        <h1 className="m-0" style={{ fontSize: 'var(--aa-text-hero)', lineHeight: 1.05 }}>
          Page not found
        </h1>
        <p className="m-0" style={{ color: 'var(--aa-muted)', fontSize: 'var(--aa-text-lead)' }}>
          The page you requested does not exist or may have moved.
        </p>
        <div className="flex flex-wrap gap-4 pt-2">
          <Link to="/" className="aa-btn aa-btn-solid-dark">Return home</Link>
          <Link to="/login" className="aa-btn aa-btn-hairline-dark">Sign in</Link>
        </div>
      </div>
    </main>
    <DirectionAFooter />
  </div>
);
