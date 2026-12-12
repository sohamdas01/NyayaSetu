import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth, type UserRole } from '@/context/AuthContext';
import { Badge, Button, Card, ErrorBanner } from '@/components';

interface AuthPageProps {
  initialMode?: 'signin' | 'signup';
}

const ROLES: Array<{ value: UserRole; hint: string }> = [
  { value: 'Advocate', hint: 'Litigation & brief prep' },
  { value: 'Law Student', hint: 'Moot court & study' },
  { value: 'Legal Researcher', hint: 'Policy & academic' },
];

function getPasswordStrength(pw: string): { label: string; pct: number; color: string } {
  if (!pw) return { label: '', pct: 0, color: 'bg-slate-200 dark:bg-slate-700' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { label: 'Weak', pct: 25, color: 'bg-rose-500' };
  if (score === 2) return { label: 'Fair', pct: 55, color: 'bg-amber-500' };
  if (score === 3) return { label: 'Strong', pct: 80, color: 'bg-brand-500' };
  return { label: 'Very strong', pct: 100, color: 'bg-emerald-500' };
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'signin' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signUp, signInDemo, isAuthenticated } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Advocate');
  const [organization, setOrganization] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode, location.pathname]);

  const authState = (location.state as { from?: string; reason?: string } | null) ?? null;
  const redirectTo = authState?.from || '/search';
  const authRequiredNotice = authState?.reason === 'auth_required';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signIn({ email, password });
      } else {
        await signUp({ name, email, password, role, organization });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Authentication failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      await signInDemo();
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Demo login failed.'));
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-2 sm:py-6">
      <Card
        padding="none"
        className="overflow-hidden grid grid-cols-1 lg:grid-cols-12 border-slate-200 dark:border-slate-800 shadow-lg"
      >
        {/* Left Atmospheric Showcase Panel */}
        <div className="lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white p-6 sm:p-8 flex flex-col justify-between gap-8">
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-brass-500/20 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-brand-400/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-brass-200">
              <Scale className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
              <span>NyayaSetu Legal Workspace</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
              {mode === 'signin'
                ? 'Welcome back to your research desk.'
                : 'Create your legal research account.'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Access hybrid Supreme Court precedent search, verified statutory citations, and
              side-by-side IPC↔BNS transition mapping.
            </p>
          </div>

          {/* Floating Interactive Legal Preview Card */}
          <div className="relative rounded-xl border border-white/15 bg-white/10 backdrop-blur-md p-4 space-y-3 shadow-glow">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-brass-300 font-semibold flex items-center gap-1.5">
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                IPC 302 → BNS 103(1)
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Verified
              </span>
            </div>
            <p className="text-xs text-slate-200 font-serif leading-relaxed">
              &ldquo;In a similar land-dispute stabbing, the Supreme Court upheld the conviction
              after medical and eyewitness evidence established fatal injuries [C1].&rdquo;
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-mono text-slate-200">
                2,533 SC Judgments
              </span>
              <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-mono text-slate-200">
                2,721 Statutes
              </span>
            </div>
          </div>

          <div className="relative flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Uploaded FIRs and audio are processed in memory and never stored.</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 bg-white dark:bg-slate-900 space-y-6">
          {/* Mode Switcher Tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
                navigate('/signin', { replace: true, state: location.state });
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === 'signin'
                  ? 'bg-white dark:bg-slate-900 text-brand-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
                navigate('/signup', { replace: true, state: location.state });
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === 'signup'
                  ? 'bg-white dark:bg-slate-900 text-brand-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {authRequiredNotice && !error && (
            <div
              role="status"
              className="rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/60 px-4 py-3 text-xs sm:text-sm text-brand-900 dark:text-brand-200"
            >
              Sign in or create an account to access NyayaSetu legal research, IPC↔BNS converter,
              case details, statistics, and query history.
            </div>
          )}

          {error && <ErrorBanner error={error} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User
                    className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Adv. Priya Nair"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@chambers.in"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                {mode === 'signup' && strength.label && (
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Strength: {strength.label}
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signin' ? 'Enter your password' : 'Minimum 6 characters'}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === 'signup' && password.length > 0 && (
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${strength.color}`}
                    style={{ width: `${strength.pct}%` }}
                  />
                </div>
              )}
            </div>

            {mode === 'signup' && (
              <>
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your Role
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {ROLES.map((r) => {
                      const active = role === r.value;
                      return (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => setRole(r.value)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            active
                              ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/40 dark:border-brand-400'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {r.value}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {r.hint}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-org"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Bar Association / Law School{' '}
                    <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <Building2
                      className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. NLSIU Bengaluru or Bar Council of India"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>
              </>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="w-full"
            >
              {mode === 'signin' ? 'Sign In to Workspace' : 'Create Account & Start'}
            </Button>
          </form>

          {/* Divider + Demo Account */}
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="flex-shrink mx-3 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Instant Demo Access
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          <div className="space-y-3">
            <Button
              variant="secondary"
              size="md"
              loading={demoLoading}
              onClick={handleDemoLogin}
              leftIcon={<Sparkles className="h-4 w-4 text-brass-600 dark:text-brass-400" />}
              className="w-full"
            >
              Continue as Demo Advocate (Adv. Aarav Mehta)
            </Button>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
              <Badge variant="neutral">Local Session Auth</Badge>
              <Link to="/about" className="hover:text-brand-700 dark:hover:text-brand-300 underline">
                View accuracy &amp; datasets →
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
