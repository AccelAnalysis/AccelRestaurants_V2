import { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { InlineFeedback } from '../components/atoms/InlineFeedback';

export const LoginPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(false);
  const [isResetPassword, setIsResetPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (isResetPassword) {
        await sendPasswordResetEmail(auth, email);
        setSuccessMessage('Password reset email sent. Please check your inbox.');
        setLoading(false);
        return;
      }

      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      const redirect = searchParams.get('redirect');
      const safeRedirect = redirect && redirect.startsWith('/') && !redirect.startsWith('//')
        ? redirect
        : '/onboarding';
      navigate(safeRedirect);
    } catch (err) {
      const code = (err as { code?: string }).code;
      setError(
        code === 'auth/network-request-failed'
          ? 'Connection lost. Check your connection and try again.'
          : code === 'auth/too-many-requests'
            ? 'Too many attempts. Please try again later.'
            : isResetPassword
              ? 'We could not complete that request. Check your email and connection, then try again.'
              : 'We could not complete that request. Check your email and password, then try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dd-marketing min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Obsidian Brand Panel */}
      <aside className="dd-band-obsidian aa-on-dark lg:col-span-5 p-8 sm:p-12 flex flex-col justify-between min-h-[240px]">
        <img src="/brand/a-mark-architecture.svg" alt="" aria-hidden="true" className="dd-watermark" />
        <div className="relative z-10">
          <Link to="/" className="dd-brand-link text-white">
            <img src="/brand/accel-digitaldisplays-a.png" alt="Accel DigitalDisplays" className="h-8 w-auto" />
            <span className="text-base font-semibold tracking-tight">Accel DigitalDisplays</span>
          </Link>
        </div>
        <div className="relative z-10 space-y-4 my-10">
          <span className="dd-accent-rule" aria-hidden="true" />
          <p className="dd-serif m-0 text-3xl sm:text-4xl text-white leading-tight">
            Every menu board, synchronized from one desk.
          </p>
          <p className="m-0 text-sm leading-relaxed max-w-sm" style={{ color: 'var(--aa-muted-on-dark)' }}>
            Sign in to publish menu updates, schedule dayparts, and monitor active restaurant displays.
          </p>
        </div>
        <p className="relative z-10 m-0 text-xs" style={{ color: 'var(--aa-muted-on-dark)' }}>
          Accel Analysis, LLC · displays.accelanalysis.com
        </p>
      </aside>

      {/* Right Pure White Form Panel */}
      <main className="dd-band-white lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-2">
            <h1 className="m-0 text-4xl" style={{ color: 'var(--aa-ink)' }}>
              {isResetPassword ? 'Reset password' : isSignUp ? 'Create account' : 'Sign in'}
            </h1>
            <p className="m-0 text-sm" style={{ color: 'var(--aa-muted)' }}>
              {isResetPassword
                ? 'Enter your email address and we will send a password reset link.'
                : isSignUp
                  ? 'Set up your self-serve Accel DigitalDisplays workspace.'
                  : 'Access your Accel DigitalDisplays workspace.'}
            </p>
          </div>

          <InlineFeedback id="login-error" message={error} tone="error" />
          <InlineFeedback message={successMessage} tone="success" />

          <form aria-busy={loading} onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--aa-ink)' }}>
                Email
              </label>
              <input
                id="login-email"
                name="email"
                autoComplete="email"
                aria-describedby={error ? 'login-error' : undefined}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-[rgba(10,15,26,0.22)] rounded-none px-3.5 py-2.5 text-[#0A0F1A] focus:outline-none focus:border-[#B45309]"
                required
              />
            </div>

            {!isResetPassword && (
              <div>
                <label htmlFor="login-password" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--aa-ink)' }}>
                  Password
                </label>
                <input
                  id="login-password"
                  name="password"
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  aria-describedby={error ? 'login-error' : undefined}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-[rgba(10,15,26,0.22)] rounded-none px-3.5 py-2.5 text-[#0A0F1A] focus:outline-none focus:border-[#B45309]"
                  required
                  minLength={6}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="aa-btn aa-btn-solid-dark w-full"
            >
              {loading
                ? 'Working…'
                : isResetPassword
                  ? 'Send reset link'
                  : isSignUp
                    ? 'Create account'
                    : 'Sign in'}
            </button>
          </form>

          <div className="pt-6 dd-rule-top flex flex-wrap items-center justify-between gap-3 text-sm">
            {isResetPassword ? (
              <button
                type="button"
                onClick={() => { setIsResetPassword(false); setError(null); setSuccessMessage(null); }}
                className="bg-transparent border-0 p-0 font-medium underline cursor-pointer"
                style={{ color: 'var(--aa-ink)' }}
              >
                Back to sign in
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => { setIsSignUp(!isSignUp); setError(null); setSuccessMessage(null); }}
                  className="bg-transparent border-0 p-0 font-medium underline cursor-pointer"
                  style={{ color: 'var(--aa-ink)' }}
                >
                  {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Create one'}
                </button>
                <button
                  type="button"
                  onClick={() => { setIsResetPassword(true); setError(null); setSuccessMessage(null); }}
                  className="bg-transparent border-0 p-0 text-sm cursor-pointer hover:underline"
                  style={{ color: 'var(--aa-muted)' }}
                >
                  Forgot password?
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
