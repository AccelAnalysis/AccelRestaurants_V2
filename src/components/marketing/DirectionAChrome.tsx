import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  transparentOverHero?: boolean;
}

export const DirectionAHeader = ({ transparentOverHero = false }: HeaderProps) => {
  const [scrolled, setScrolled] = useState(!transparentOverHero);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!transparentOverHero) return;
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [transparentOverHero]);

  const isSolid = scrolled || menuOpen || !transparentOverHero;

  return (
    <header className={`dd-header ${isSolid ? 'dd-header--solid' : 'dd-header--transparent'}`}>
      <div className="aa-container dd-header-inner">
        <Link to="/" className="dd-brand-link" aria-label="Accel DigitalDisplays Home">
          <img
            src="/brand/accel-digitaldisplays-a.png"
            alt="Accel DigitalDisplays"
            className="dd-brand-mark"
          />
          <span className="dd-brand-name">Accel DigitalDisplays</span>
        </Link>

        <nav className="dd-nav dd-nav-desktop" aria-label="Primary">
          <Link to="/#capabilities">Capabilities</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/display">TV activation</Link>
          <a href="https://accelanalysis.com" target="_blank" rel="noopener noreferrer">
            Accel Analysis ↗
          </a>
        </nav>

        <div className="dd-nav dd-nav-desktop" style={{ gap: '16px' }}>
          <Link to="/login">Sign in</Link>
          <Link
            to="/onboarding"
            className={`aa-btn ${isSolid ? 'aa-btn-solid-dark' : 'aa-btn-solid-light'}`}
            style={{ padding: '10px 20px', fontSize: '0.875rem' }}
          >
            Start free
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden p-2 bg-transparent border-0 text-current cursor-pointer"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {menuOpen && (
        <div
          className="md:hidden fixed inset-x-0 bg-white text-[#0A0F1A] border-b border-[rgba(10,15,26,0.12)] px-6 py-6 flex flex-col gap-4"
          style={{ top: 'var(--aa-header-h)' }}
        >
          <Link to="/#capabilities" onClick={() => setMenuOpen(false)} className="text-base font-medium text-[#0A0F1A] no-underline py-1">Capabilities</Link>
          <Link to="/pricing" onClick={() => setMenuOpen(false)} className="text-base font-medium text-[#0A0F1A] no-underline py-1">Pricing</Link>
          <Link to="/display" onClick={() => setMenuOpen(false)} className="text-base font-medium text-[#0A0F1A] no-underline py-1">TV activation</Link>
          <a href="https://accelanalysis.com" target="_blank" rel="noopener noreferrer" className="text-base font-medium text-[#0A0F1A] no-underline py-1">Accel Analysis ↗</a>
          <div className="pt-4 border-t border-[rgba(10,15,26,0.12)] flex flex-col gap-3">
            <Link to="/login" onClick={() => setMenuOpen(false)} className="aa-btn aa-btn-hairline-dark w-full">Sign in</Link>
            <Link to="/onboarding" onClick={() => setMenuOpen(false)} className="aa-btn aa-btn-solid-dark w-full">Start free</Link>
          </div>
        </div>
      )}
    </header>
  );
};

export const DirectionAFooter = () => (
  <footer className="dd-band-obsidian aa-on-dark mt-auto" style={{ padding: 'clamp(56px, 6vw, 88px) 0 40px' }}>
    <img src="/brand/a-mark-architecture.svg" alt="" aria-hidden="true" className="dd-watermark" />
    <div className="aa-container relative z-10">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[rgba(255,255,255,0.14)]">
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <img src="/brand/accel-digitaldisplays-a.png" alt="Accel DigitalDisplays" className="h-7 w-auto" />
            <span className="text-base font-semibold tracking-tight text-white">Accel DigitalDisplays</span>
          </div>
          <p className="text-sm leading-relaxed max-w-sm" style={{ color: 'var(--aa-muted-on-dark)' }}>
            Self-serve digital menu boards, daypart scheduling, and in-store screen management by Accel Analysis, LLC.
          </p>
          <p className="text-sm">
            <a href="mailto:hello@accelanalysis.com" className="text-white no-underline hover:underline">
              hello@accelanalysis.com
            </a>
          </p>
        </div>

        <div className="md:col-span-2 space-y-3">
          <p className="text-sm font-semibold text-white">Platform</p>
          <ul className="space-y-2 text-sm list-none p-0 m-0" style={{ color: 'var(--aa-muted-on-dark)' }}>
            <li><Link to="/pricing" className="text-inherit no-underline hover:text-white">Pricing</Link></li>
            <li><Link to="/onboarding" className="text-inherit no-underline hover:text-white">Start free</Link></li>
            <li><Link to="/display" className="text-inherit no-underline hover:text-white">Activate a TV</Link></li>
            <li><Link to="/login" className="text-inherit no-underline hover:text-white">Sign in</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <p className="text-sm font-semibold text-white">Accel Analysis Ecosystem</p>
          <ul className="space-y-2 text-sm list-none p-0 m-0" style={{ color: 'var(--aa-muted-on-dark)' }}>
            <li><a href="https://accelanalysis.com" target="_blank" rel="noopener noreferrer" className="text-inherit no-underline hover:text-white">Accel Analysis ↗</a></li>
            <li><a href="https://cbi.accelanalysis.com" target="_blank" rel="noopener noreferrer" className="text-inherit no-underline hover:text-white">Commercial Benchmarks ↗</a></li>
            <li><a href="https://displays.accelanalysis.com" className="text-white no-underline">Accel DigitalDisplays</a></li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <p className="text-sm font-semibold text-white">Legal</p>
          <ul className="space-y-2 text-sm list-none p-0 m-0" style={{ color: 'var(--aa-muted-on-dark)' }}>
            <li><Link to="/terms" className="text-inherit no-underline hover:text-white">Terms of Service</Link></li>
            <li><Link to="/privacy" className="text-inherit no-underline hover:text-white">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs" style={{ color: 'var(--aa-muted-on-dark)' }}>
        <p className="m-0">© {new Date().getFullYear()} Accel Analysis, LLC. All rights reserved.</p>
        <p className="m-0">displays.accelanalysis.com</p>
      </div>
    </div>
  </footer>
);
