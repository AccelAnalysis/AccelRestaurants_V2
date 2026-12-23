import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  transparentOverHero?: boolean;
}

type MegaKey = 'capabilities' | 'pricing';

interface MegaConfig {
  title: string;
  desc: string;
  ctaLabel: string;
  ctaTo: string;
  items: { title: string; desc: string; to: string }[];
}

/* Unified Direction A mega-menu content — self-serve DigitalDisplays only (no design services). */
const MEGA_MENUS: Record<MegaKey, MegaConfig> = {
  capabilities: {
    title: 'Built for multi-screen hospitality & retail',
    desc: 'Design, schedule, and publish digital menu boards and playlists across every dining room from one browser.',
    ctaLabel: 'Explore capabilities',
    ctaTo: '/#capabilities',
    items: [
      {
        title: 'Menu boards & playlists',
        desc: 'Build polished boards and looping playlists, then schedule dayparts automatically.',
        to: '/#capabilities',
      },
      {
        title: 'Multi-location sync & scheduling',
        desc: 'Keep one counter or twenty dining rooms aligned with scheduled, location-aware updates.',
        to: '/#capabilities',
      },
      {
        title: 'Instant price & item updates',
        desc: 'Change prices, mark items out of stock, and publish seasonal specials in seconds.',
        to: '/#capabilities',
      },
      {
        title: 'Smart TV & signage hardware',
        desc: 'Pair any Smart TV, media stick, tablet, or commercial panel from the browser.',
        to: '/display',
      },
    ],
  },
  pricing: {
    title: 'Transparent self-serve screen pricing',
    desc: 'Begin on Free with one screen, then scale per screen with self-serve billing and zero installation fees.',
    ctaLabel: 'View plans',
    ctaTo: '/pricing',
    items: [
      {
        title: 'Per-screen plans',
        desc: 'Simple monthly plans priced by screen, with clear limits and no hidden fees.',
        to: '/pricing',
      },
      {
        title: 'Free 14-day trial',
        desc: 'Create your account and start a free 14-day trial with no credit card required.',
        to: '/onboarding',
      },
      {
        title: 'Multi-location rollouts',
        desc: 'Add screens and locations as you grow, managed from one account.',
        to: '/pricing',
      },
      {
        title: 'Account sign-in',
        desc: 'Return to your publishing desk to manage screens, playlists, and billing.',
        to: '/login',
      },
    ],
  },
};

export const DirectionAHeader = ({ transparentOverHero = false }: HeaderProps) => {
  const [scrolled, setScrolled] = useState(!transparentOverHero);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openMega, setOpenMega] = useState<MegaKey | null>(null);
  const closeTimer = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const triggerRefs = useRef<Partial<Record<MegaKey, HTMLAnchorElement | null>>>({});
  const location = useLocation();
  // Set while Escape returns focus to the trigger, so the focus handler does not reopen the panel.
  const suppressFocusOpen = useRef(false);

  useEffect(() => {
    if (!transparentOverHero) return;
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [transparentOverHero]);

  // Close menus on route change
  useEffect(() => {
    setOpenMega(null);
    setMenuOpen(false);
  }, [location.pathname, location.hash, location.key]);

  // Escape + outside click close the mega-menu
  useEffect(() => {
    if (!openMega) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const key = openMega;
        setOpenMega(null);
        suppressFocusOpen.current = true;
        triggerRefs.current[key]?.focus();
        suppressFocusOpen.current = false;
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpenMega(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [openMega]);

  const cancelClose = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const scheduleClose = (delay = 180) => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpenMega(null), delay);
  };
  const showMega = (key: MegaKey) => {
    cancelClose();
    setOpenMega(key);
  };

  const isSolid = scrolled || menuOpen || !!openMega || !transparentOverHero;
  const mega = openMega ? MEGA_MENUS[openMega] : null;

  const megaTrigger = (key: MegaKey, label: string, to: string) => (
    <div
      className={`dd-nav-item${openMega === key ? ' is-open' : ''}`}
      onMouseEnter={() => showMega(key)}
      onMouseLeave={() => scheduleClose(180)}
    >
      <Link
        to={to}
        ref={(el) => {
          triggerRefs.current[key] = el;
        }}
        className="dd-nav-link"
        aria-haspopup="true"
        aria-expanded={openMega === key}
        aria-controls="dd-mega-panel"
        onFocus={() => {
          if (!suppressFocusOpen.current) showMega(key);
        }}
        onClick={(e) => {
          // Touch on a wide viewport: first activation opens the panel, second follows the link.
          if (openMega !== key && window.matchMedia('(hover: none)').matches) {
            e.preventDefault();
            showMega(key);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            showMega(key);
            window.setTimeout(() => {
              headerRef.current?.querySelector<HTMLElement>('#dd-mega-panel a')?.focus();
            }, 0);
          }
        }}
      >
        {label}
      </Link>
    </div>
  );

  return (
    <header
      ref={headerRef}
      className={`dd-header ${isSolid ? 'dd-header--solid' : 'dd-header--transparent'}${openMega ? ' dd-header--mega-open' : ''}`}
      onBlur={(e) => {
        if (openMega && !e.currentTarget.contains(e.relatedTarget as Node)) setOpenMega(null);
      }}
    >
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
          {megaTrigger('capabilities', 'Capabilities', '/#capabilities')}
          {megaTrigger('pricing', 'Pricing', '/pricing')}
          <div className="dd-nav-item">
            <Link to="/display" className="dd-nav-link">TV activation</Link>
          </div>
          <div className="dd-nav-item">
            <a href="https://accelanalysis.com" target="_blank" rel="noopener noreferrer" className="dd-nav-link">
              Accel Analysis ↗
            </a>
          </div>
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

      {/* Full-width Direction A mega-menu panel (desktop) */}
      <div
        id="dd-mega-panel"
        className={`dd-mega-panel${mega ? ' is-open' : ''}`}
        aria-hidden={!mega}
        onMouseEnter={cancelClose}
        onMouseLeave={() => scheduleClose(140)}
      >
        {mega && (
          <div className="aa-container">
            <div className="dd-mega-grid">
              <div className="dd-mega-lead">
                <h3>{mega.title}</h3>
                <p>{mega.desc}</p>
                <Link to={mega.ctaTo} className="aa-link dd-mega-cta" onClick={() => setOpenMega(null)}>
                  <span>{mega.ctaLabel}</span> <span className="arrow" aria-hidden="true">→</span>
                </Link>
              </div>
              <div className="dd-mega-cols">
                {mega.items.map((item) => (
                  <Link key={item.title} to={item.to} className="dd-mega-item" onClick={() => setOpenMega(null)}>
                    <span className="dd-mega-item-title">{item.title}</span>
                    <span className="dd-mega-item-desc">{item.desc}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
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
