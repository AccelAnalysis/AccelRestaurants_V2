import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DirectionAHeader, DirectionAFooter } from '../components/marketing/DirectionAChrome';
import { useConfigStore } from '../store/useConfigStore';
import { PLAN_CONFIGS, type PlanType, type PlanLimits } from '../lib/plans';

const CAPABILITIES = [
  {
    title: 'Scheduled daypart menus',
    detail: 'Transition automatically between breakfast, lunch, dinner, and weekend specials without touching a TV remote.',
  },
  {
    id: 'hardware',
    title: 'Browser-native screen activation',
    detail: 'Open displays.accelanalysis.com/display on any Smart TV, Fire Stick, or commercial monitor and pair in seconds.',
  },
  {
    title: 'Multi-location command',
    detail: 'Update pricing, out-of-stock items, and seasonal promotions across one counter or twenty dining rooms at once.',
  },
  {
    title: 'Measured guest engagement',
    detail: 'Track in-store QR scans, menu interactions, and location performance directly alongside your live playlists.',
  },
];

const FEATURED_PLANS: PlanType[] = ['Free', 'Basic', 'Growth', 'Enterprise'];

const mergePlanConfigs = (raw: Partial<Record<PlanType, Partial<PlanLimits>>> | undefined): Record<PlanType, PlanLimits> => {
  const keys: PlanType[] = ['Free', 'Basic', 'Growth', 'Enterprise', 'Franchise'];
  const merged = { ...PLAN_CONFIGS };
  for (const k of keys) {
    const r = raw?.[k];
    if (r) {
      merged[k] = {
        ...PLAN_CONFIGS[k],
        ...r,
        price: typeof r.price === 'number' ? r.price : PLAN_CONFIGS[k].price,
        screens: typeof r.screens === 'number' ? r.screens : PLAN_CONFIGS[k].screens,
        seats: typeof r.seats === 'number' ? r.seats : PLAN_CONFIGS[k].seats,
        description: r.description || PLAN_CONFIGS[k].description,
        addOns: r.addOns ? { ...PLAN_CONFIGS[k].addOns, ...r.addOns } : PLAN_CONFIGS[k].addOns,
      };
    }
  }
  return merged;
};


export const LandingPage = () => {
  const rawPlanConfigs = useConfigStore((state) => state.planConfigs);
  const planConfigs = mergePlanConfigs(rawPlanConfigs);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const location = useLocation();

  // Scroll to in-page sections linked from the header and mega-menu (e.g. /#capabilities).
  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    // Drop the #hash from the URL bar so a refresh lands at the top of the hero,
    // not back down at the last clicked section.
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.key]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = (matches: boolean) => {
      setReducedMotion(matches);
      const vid = videoRef.current;
      if (!vid) return;
      if (matches) {
        vid.pause();
      } else {
        vid.play().catch(() => {});
      }
    };
    apply(mq.matches);
    const onChange = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggleAudio = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !isMuted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && vid.paused) {
      vid.play().catch(() => {});
    }
  };

  return (
    <div className="dd-marketing">
      <DirectionAHeader transparentOverHero />

      {/* Full-Bleed Obsidian Hero */}
      <section className="dd-hero aa-on-dark">
        <img
          src="/editorial/dd-hero-boards.jpg"
          alt="Digital menu boards illuminating a restaurant counter at dusk"
          className="dd-hero-bg"
        />
        <div className="dd-hero-scrim" aria-hidden="true" />
        <div className="aa-container relative z-10">
          <div className="max-w-3xl space-y-6">
            <span className="dd-accent-rule" aria-hidden="true" />
            <h1
              className="m-0 text-white"
              style={{ fontSize: 'var(--aa-text-hero)', lineHeight: 1.03 }}
            >
              Menu boards that move at the speed of service.
            </h1>
            <p
              className="m-0 max-w-2xl"
              style={{
                fontSize: 'var(--aa-text-lead)',
                lineHeight: 1.6,
                color: 'var(--aa-hero-sub-color, rgba(255, 255, 255, 0.90))',
              }}
            >
              Design, schedule, and run commercial digital displays across every dining room from one browser—with zero proprietary hardware and instant updates.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/onboarding" className="aa-btn aa-btn-solid-light">
                Start free
              </Link>
              <Link to="/pricing" className="aa-btn aa-btn-hairline-light">
                View pricing
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mt-14 pt-8 dd-rule-top-dark">
            <div>
              <p className="m-0 text-2xl sm:text-3xl font-semibold text-white dd-tabular">Under 5 minutes</p>
              <p className="m-0 mt-1 text-sm" style={{ color: 'var(--aa-hero-sub-color, rgba(255, 255, 255, 0.90))' }}>
                From account creation to first live TV screen
              </p>
            </div>
            <div>
              <p className="m-0 text-2xl sm:text-3xl font-semibold text-white dd-tabular">Any browser</p>
              <p className="m-0 mt-1 text-sm" style={{ color: 'var(--aa-hero-sub-color, rgba(255, 255, 255, 0.90))' }}>
                Smart TVs, media sticks, tablets, and commercial panels
              </p>
            </div>
            <div>
              <p className="m-0 text-2xl sm:text-3xl font-semibold text-white dd-tabular">Instant sync</p>
              <p className="m-0 mt-1 text-sm" style={{ color: 'var(--aa-hero-sub-color, rgba(255, 255, 255, 0.90))' }}>
                Price changes and specials publish live across locations
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pure White Editorial Split Band */}
      <section id="capabilities" className="dd-band-white" style={{ padding: 'var(--aa-band-pad) 0', scrollMarginTop: 'var(--aa-header-h)' }}>
        <div className="aa-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-6">
              <h2 className="m-0" style={{ fontSize: 'var(--aa-text-h2)', lineHeight: 1.08 }}>
                Built for live restaurant operations.
              </h2>
              <p className="m-0 leading-relaxed" style={{ color: 'var(--aa-muted)', fontSize: 'var(--aa-text-lead)' }}>
                Replace static prints and USB sticks with a calm, dependable publishing desk made for multi-screen hospitality teams.
              </p>
              <div className="pt-2">
                <div
                  className="relative w-full overflow-hidden"
                  style={{
                    aspectRatio: '16 / 9',
                    borderRadius: 0,
                    background: 'var(--aa-obsidian)',
                  }}
                >
                  <video
                    ref={videoRef}
                    src="/media/accel-digitaldisplays-promo.mp4"
                    poster="/media/promo-poster.jpg"
                    autoPlay={!reducedMotion}
                    muted={isMuted}
                    loop
                    playsInline
                    preload="metadata"
                    aria-label="Accel DigitalDisplays product overview video"
                    className="w-full h-full block object-cover"
                    style={{ borderRadius: 0 }}
                  />
                  <button
                    type="button"
                    onClick={toggleAudio}
                    aria-label={isMuted ? 'Unmute promo video' : 'Mute promo video'}
                    aria-pressed={!isMuted}
                    className="absolute bottom-3 right-3 text-xs font-medium tracking-wide transition-colors"
                    style={{
                      borderRadius: 0,
                      padding: '6px 12px',
                      background: 'rgba(7, 11, 20, 0.72)',
                      color: '#FFFFFF',
                      border: '1px solid rgba(255, 255, 255, 0.28)',
                      backdropFilter: 'blur(6px)',
                      cursor: 'pointer',
                    }}
                  >
                    {isMuted ? 'Sound on' : 'Mute'}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              {CAPABILITIES.map((item) => (
                <article
                  key={item.title}
                  id={item.id}
                  className="py-7 dd-rule-top"
                  style={item.id ? { scrollMarginTop: 'var(--aa-header-h)' } : undefined}
                >
                  <h3
                    className="m-0 font-semibold"
                    style={{ fontSize: 'var(--aa-text-h3)', color: 'var(--aa-ink)', fontFamily: 'var(--aa-font-sans)' }}
                  >
                    {item.title}
                  </h3>
                  <p className="m-0 mt-2 leading-relaxed max-w-xl" style={{ color: 'var(--aa-muted)' }}>
                    {item.detail}
                  </p>
                </article>
              ))}
              <div className="pt-8 dd-rule-top">
                <Link to="/onboarding" className="aa-link">
                  Set up your first screen <span className="arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Warm Stone Plans Band */}
      <section className="dd-band-stone" style={{ padding: 'var(--aa-band-pad) 0' }}>
        <div className="aa-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10">
            <div className="max-w-2xl space-y-3">
              <h2 className="m-0" style={{ fontSize: 'var(--aa-text-h2)', lineHeight: 1.08 }}>
                Transparent plans that scale with every screen.
              </h2>
              <p className="m-0" style={{ color: 'var(--aa-muted)', fontSize: 'var(--aa-text-lead)' }}>
                Begin on Free with one screen, or expand across locations with self-serve billing and zero installation fees.
              </p>
            </div>
            <Link to="/pricing" className="aa-link shrink-0">
              Compare all plans <span className="arrow" aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 dd-rule-top pt-10">
            {FEATURED_PLANS.map((planName) => {
              const cfg = planConfigs[planName];
              return (
                <article key={planName} className="flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <h3
                      className="m-0 font-semibold"
                      style={{ fontSize: '1.15rem', fontFamily: 'var(--aa-font-sans)', color: 'var(--aa-ink)' }}
                    >
                      {planName}
                    </h3>
                    <p className="m-0 text-3xl font-semibold dd-tabular" style={{ color: 'var(--aa-ink)' }}>
                      ${cfg.price}
                      <span className="text-sm font-normal" style={{ color: 'var(--aa-muted)' }}> / month</span>
                    </p>
                    <p className="m-0 text-sm leading-relaxed" style={{ color: 'var(--aa-muted)' }}>
                      {cfg.description}
                    </p>
                    <p className="m-0 text-sm font-medium dd-tabular" style={{ color: 'var(--aa-ink)' }}>
                      {cfg.screens === -1 ? 'Unlimited screens' : `${cfg.screens} ${cfg.screens === 1 ? 'screen' : 'screens'} included`} · {cfg.seats === -1 ? 'Custom seats' : `${cfg.seats} ${cfg.seats === 1 ? 'seat' : 'seats'}`}
                    </p>
                  </div>
                  <div className="pt-2">
                    <Link
                      to="/onboarding"
                      state={{ plan: planName }}
                      className="aa-link"
                    >
                      Select {planName} <span className="arrow" aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Executive Closing Band */}
      <section className="dd-band-obsidian aa-on-dark" style={{ padding: 'clamp(72px, 8vw, 120px) 0' }}>
        <img src="/brand/a-mark-architecture.svg" alt="" aria-hidden="true" className="dd-watermark" />
        <div className="aa-container relative z-10">
          <div className="max-w-2xl space-y-6">
            <h2 className="m-0 text-white" style={{ fontSize: 'var(--aa-text-h2)', lineHeight: 1.08 }}>
              How can we help your dining room?
            </h2>
            <p className="m-0 leading-relaxed" style={{ color: 'var(--aa-muted-on-dark)', fontSize: 'var(--aa-text-lead)' }}>
              Launch your first menu board in minutes, or reach our team for multi-unit rollouts.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/onboarding" className="aa-btn aa-btn-solid-light">
                Create free account
              </Link>
              <Link to="/display" className="aa-btn aa-btn-hairline-light">
                Activate a TV screen
              </Link>
            </div>
          </div>
        </div>
      </section>

      <DirectionAFooter />
    </div>
  );
};
