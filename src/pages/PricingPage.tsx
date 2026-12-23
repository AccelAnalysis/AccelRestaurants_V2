import { useState, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useConfigStore } from '../store/useConfigStore';
import { PLAN_CONFIGS, type PlanType, type PlanLimits } from '../lib/plans';
import { DirectionAHeader, DirectionAFooter } from '../components/marketing/DirectionAChrome';
import { CinematicPlanBenefits } from '../components/cinematic/CinematicPlanBenefits';

const PLAN_ORDER: PlanType[] = ['Free', 'Basic', 'Growth', 'Enterprise', 'Franchise'];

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


const FAQS = [
  {
    q: 'What counts as a screen?',
    a: 'A screen is any TV, monitor, or tablet paired with Accel DigitalDisplays to run live menus or slides. You can manage every screen across locations from one browser.',
  },
  {
    q: 'Do I need proprietary hardware?',
    a: 'No. Accel DigitalDisplays runs in any modern browser—Smart TVs, Fire Sticks, commercial displays, or compact PC sticks all work out of the box.',
  },
  {
    q: 'Can I change plans or add screens later?',
    a: 'Yes. Upgrade, downgrade, or add extra screens and team seats anytime through self-serve Stripe billing inside your workspace.',
  },
  {
    q: 'What happens if my restaurant Wi-Fi briefly drops?',
    a: 'Active players cache slides and media locally in the browser so menu boards stay visible during temporary connectivity interruptions.',
  },
];

export const PricingPage = () => {
  const navigate = useNavigate();
  const rawPlanConfigs = useConfigStore((state) => state.planConfigs);
  const planConfigs = useMemo(() => mergePlanConfigs(rawPlanConfigs), [rawPlanConfigs]);
  const [screens, setScreens] = useState(1);
  const [seats, setSeats] = useState(1);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const calculateCost = useCallback(
    (planName: PlanType, config: PlanLimits) => {
      if (planName === 'Franchise') return { total: 0, breakdown: [], invalid: null as string | null };

      let total = config.price;
      const breakdown = [{ label: `Base plan (${planName})`, price: config.price }];

      if (config.addOns) {
        const includedScreens = config.screens === -1 ? 9999 : config.screens;
        const extraScreens = Math.max(0, screens - includedScreens);
        if (config.maxScreens && screens > config.maxScreens) {
          return { total: -1, breakdown: [], invalid: 'Exceeds screen capacity for this tier' };
        }
        if (extraScreens > 0 && config.addOns.screen) {
          const screenCost = extraScreens * config.addOns.screen;
          total += screenCost;
          breakdown.push({
            label: `${extraScreens} extra ${extraScreens === 1 ? 'screen' : 'screens'}`,
            price: screenCost,
          });
        }

        const includedSeats = config.seats === -1 ? 9999 : config.seats;
        const extraSeats = Math.max(0, seats - includedSeats);
        if (config.maxSeats && seats > config.maxSeats) {
          return { total: -1, breakdown: [], invalid: 'Exceeds seat capacity for this tier' };
        }
        if (extraSeats > 0 && config.addOns.seat) {
          const seatCost = extraSeats * config.addOns.seat;
          total += seatCost;
          breakdown.push({
            label: `${extraSeats} extra ${extraSeats === 1 ? 'seat' : 'seats'}`,
            price: seatCost,
          });
        }
      } else if (
        (config.screens !== -1 && screens > config.screens) ||
        (config.seats !== -1 && seats > config.seats)
      ) {
        return { total: -1, breakdown: [], invalid: 'Exceeds included limits' };
      }

      return { total, breakdown, invalid: null as string | null };
    },
    [screens, seats]
  );

  const recommendedPlan = useMemo<PlanType>(() => {
    if (screens > 25) return 'Franchise';
    const growthCost = calculateCost('Growth', planConfigs.Growth).total;
    const enterpriseCost = calculateCost('Enterprise', planConfigs.Enterprise).total;
    const basicCost = calculateCost('Basic', planConfigs.Basic).total;

    if (screens > 7 || seats > 2) {
      if (growthCost > -1 && enterpriseCost > -1 && growthCost < enterpriseCost) return 'Growth';
      return 'Enterprise';
    }
    if (screens > 1 || seats > 1) {
      if (basicCost > -1 && growthCost > -1 && growthCost < basicCost) return 'Growth';
      return 'Basic';
    }
    return 'Free';
  }, [screens, seats, calculateCost, planConfigs]);

  return (
    <div className="dd-marketing">
      <DirectionAHeader />

      {/* Header Band */}
      <section className="dd-band-white" style={{ paddingTop: 'calc(var(--aa-header-h) + 64px)', paddingBottom: '48px' }}>
        <div className="aa-container">
          <div className="max-w-3xl space-y-4">
            <span className="dd-accent-rule" aria-hidden="true" />
            <h1 className="m-0" style={{ fontSize: 'var(--aa-text-hero)', lineHeight: 1.05 }}>
              Simple, transparent pricing.
            </h1>
            <p className="m-0" style={{ color: 'var(--aa-muted)', fontSize: 'var(--aa-text-lead)', lineHeight: 1.6 }}>
              Start free with one screen and expand as your dining rooms grow. No hardware lock-in or installation fees.
            </p>
          </div>
        </div>
      </section>

      {/* Estimator Band */}
      <section className="dd-band-stone" style={{ padding: '48px 0' }}>
        <div className="aa-container">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-4xl">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label htmlFor="pricing-screens" className="text-sm font-semibold">Active TV screens</label>
                <span className="text-2xl font-semibold dd-tabular" style={{ color: 'var(--aa-accent)' }}>{screens}</span>
              </div>
              <input
                id="pricing-screens"
                type="range"
                min={1}
                max={30}
                value={screens}
                onChange={(e) => setScreens(Number(e.target.value))}
                className="w-full accent-[#B45309]"
              />
              <p className="m-0 text-xs" style={{ color: 'var(--aa-muted)' }}>
                Recommended tier for this configuration: <strong style={{ color: 'var(--aa-ink)' }}>{recommendedPlan}</strong>
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label htmlFor="pricing-seats" className="text-sm font-semibold">Team seats</label>
                <span className="text-2xl font-semibold dd-tabular" style={{ color: 'var(--aa-accent)' }}>{seats}</span>
              </div>
              <input
                id="pricing-seats"
                type="range"
                min={1}
                max={15}
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="w-full accent-[#B45309]"
              />
              <p className="m-0 text-xs" style={{ color: 'var(--aa-muted)' }}>
                Administrators and managers who update menus, schedules, and screens.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Hairline Plan Grid */}
      <section className="dd-band-white" style={{ padding: 'var(--aa-band-pad) 0' }}>
        <div className="aa-container">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
            {PLAN_ORDER.map((planName) => {
              const cfg = planConfigs[planName];
              const calc = calculateCost(planName, cfg);
              const isRec = recommendedPlan === planName;
              const isDisabled = calc.invalid !== null;

              return (
                <article
                  key={planName}
                  className="flex flex-col justify-between pt-6"
                  style={{
                    borderTop: isRec ? '2px solid var(--aa-accent)' : '1px solid var(--aa-hairline-light)',
                    opacity: isDisabled ? 0.55 : 1,
                  }}
                >
                  <div className="space-y-4">
                    <div>
                      <h2
                        className="m-0 font-semibold"
                        style={{ fontSize: '1.2rem', fontFamily: 'var(--aa-font-sans)', color: 'var(--aa-ink)' }}
                      >
                        {planName}
                      </h2>
                      <p className="m-0 mt-1 text-xs" style={{ color: isRec ? 'var(--aa-accent)' : 'var(--aa-muted)' }}>
                        {isRec ? 'Recommended for your selection' : cfg.description}
                      </p>
                    </div>

                    <div className="dd-tabular">
                      {planName === 'Franchise' ? (
                        <p className="m-0 text-3xl font-semibold">Custom</p>
                      ) : isDisabled ? (
                        <p className="m-0 text-sm font-medium" style={{ color: 'var(--aa-muted)' }}>{calc.invalid}</p>
                      ) : (
                        <p className="m-0 text-3xl font-semibold">
                          ${calc.total}
                          <span className="text-sm font-normal" style={{ color: 'var(--aa-muted)' }}> / mo</span>
                        </p>
                      )}
                    </div>

                    <ul className="space-y-2 text-sm list-none p-0 m-0 pt-4 dd-rule-top" style={{ color: 'var(--aa-muted)' }}>
                      <li className="dd-tabular">
                        {cfg.screens === -1 ? 'Unlimited screens' : `${cfg.screens} ${cfg.screens === 1 ? 'screen' : 'screens'} included`}
                      </li>
                      <li className="dd-tabular">
                        {cfg.seats === -1 ? 'Custom team seats' : `${cfg.seats} ${cfg.seats === 1 ? 'seat' : 'seats'} included`}
                      </li>
                      <li>
                        {cfg.deploymentDurationLimit ? '5-minute preview deployments' : 'Continuous 24/7 live playback'}
                      </li>
                      {cfg.addOns?.screen && (
                        <li className="dd-tabular">+${cfg.addOns.screen}/mo per extra screen</li>
                      )}
                      {cfg.addOns?.seat && (
                        <li className="dd-tabular">+${cfg.addOns.seat}/mo per extra seat</li>
                      )}
                    </ul>

                    <div className="text-xs" style={{ color: 'var(--aa-muted)' }}>
                      <CinematicPlanBenefits plan={planName} />
                    </div>
                  </div>

                  <div className="pt-8">
                    {planName === 'Franchise' ? (
                      <a
                        href="mailto:hello@accelanalysis.com?subject=Accel%20DigitalDisplays%20Franchise%20Inquiry"
                        className="aa-btn aa-btn-hairline-dark w-full"
                      >
                        Contact sales
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled={isDisabled}
                        onClick={() => navigate('/onboarding', { state: { plan: planName } })}
                        className={`aa-btn w-full ${isRec ? 'aa-btn-solid-dark' : 'aa-btn-hairline-dark'}`}
                      >
                        {planName === 'Free' ? 'Start free' : `Choose ${planName}`}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Band */}
      <section className="dd-band-stone" style={{ padding: 'var(--aa-band-pad) 0' }}>
        <div className="aa-container max-w-4xl">
          <h2 className="m-0 mb-8" style={{ fontSize: 'var(--aa-text-h2)', lineHeight: 1.08 }}>
            Common questions
          </h2>
          <div>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="dd-rule-top">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left bg-transparent border-0 cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span className="text-base font-semibold" style={{ color: 'var(--aa-ink)' }}>{item.q}</span>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {isOpen && (
                    <p className="m-0 pb-6 text-sm leading-relaxed max-w-2xl" style={{ color: 'var(--aa-muted)' }}>
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="pt-8 dd-rule-top">
            <Link to="/onboarding" className="aa-link">
              Create your account <span className="arrow" aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <DirectionAFooter />
    </div>
  );
};
