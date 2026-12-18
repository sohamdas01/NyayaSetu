import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  History,
  Info,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Scale,
  Search,
  Sun,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { getHealth, USE_MOCKS } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Disclaimer } from './Disclaimer';

const navItems = [
  { to: '/search', labelKey: 'layout.nav.research', icon: Search },
  { to: '/sections', labelKey: 'layout.nav.sections', icon: BookOpen },
  { to: '/stats', labelKey: 'layout.nav.stats', icon: BarChart3 },
  { to: '/history', labelKey: 'layout.nav.history', icon: History },
  { to: '/about', labelKey: 'layout.nav.about', icon: Info },
] as const;

export const Layout: React.FC = () => {
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const { isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Start every new page at the top (filters that only change ?query= keep their scroll).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // The Results page shows the disclaimer inside the answer panel instead.
  const showFooterDisclaimer = !pathname.startsWith('/results/');

  useEffect(() => {
    if (!userMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen]);

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    staleTime: 5 * 60 * 1000,
  });

  const initials = user
    ? user.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('')
    : '';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      <header className="no-print sticky top-0 z-30 bg-brand-900/95 dark:bg-slate-950/90 backdrop-blur-md text-white border-b border-brand-800 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="flex items-center gap-2.5 font-bold text-lg tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 rounded-lg px-1"
            >
              <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-brass-400 to-brass-600 text-brand-950 flex items-center justify-center shadow-sm">
                <Scale className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>NyayaSetu</span>
            </Link>
            {USE_MOCKS && (
              <span
                title={t('layout.mockBadgeTitle')}
                className="inline-flex items-center whitespace-nowrap px-1.5 py-0.5 rounded border border-brass-400/60 bg-brass-500/20 text-brass-100 text-[10px] font-bold tracking-wider"
              >
                {t('layout.mockBadge')}
              </span>
            )}
          </div>

          <nav aria-label={t('layout.nav.label')} className="hidden min-[1100px]:flex items-center gap-1">
            {navItems.map(({ to, labelKey, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 ${
                    isActive
                      ? 'bg-brand-800 dark:bg-slate-800 text-white'
                      : 'text-slate-200 hover:bg-brand-800/70 dark:hover:bg-slate-800/70 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{t(labelKey)}</span>
              </NavLink>
            ))}
          </nav>

          {/* Right Controls: Theme Toggle + Auth */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? t('layout.themeToLight') : t('layout.themeToDark')}
              title={isDark ? t('layout.themeToLight') : t('layout.themeToDark')}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-brass-300" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-slate-100" aria-hidden="true" />
              )}
            </button>

            <div className="hidden md:flex items-center gap-2">
              {user ? (
                <div className="relative" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-expanded={userMenuOpen}
                    className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
                  >
                    <span className="h-6 w-6 rounded-full bg-brass-500 text-brand-950 font-bold text-[11px] flex items-center justify-center">
                      {initials || 'NS'}
                    </span>
                    <span className="max-w-[120px] truncate text-white">{user.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xl p-1.5 z-40">
                      <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-xs font-bold truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {user.email}
                        </p>
                      </div>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 mt-1"
                      >
                        <User className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                        <span>{t('layout.profile')}</span>
                      </Link>
                      <Link
                        to="/history"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <History className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                        <span>{t('layout.history')}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={async () => {
                          setUserMenuOpen(false);
                          await signOut();
                          navigate('/signin');
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{t('layout.signOut')}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link
                    to="/signin"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('layout.signIn')}</span>
                  </Link>
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brass-500 hover:bg-brass-400 text-brand-950 transition-colors shadow-sm"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('layout.signUp')}</span>
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? t('layout.closeMenu') : t('layout.openMenu')}
              className="min-[1100px]:hidden p-2 rounded-lg text-slate-200 hover:bg-brand-800 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label={t('layout.nav.mobileLabel')}
            className="min-[1100px]:hidden border-t border-brand-800 dark:border-slate-800 bg-brand-900 dark:bg-slate-950 px-4 py-3 space-y-1"
          >
            {navItems.map(({ to, labelKey, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-brand-800 dark:bg-slate-800 text-white'
                      : 'text-slate-200 hover:bg-brand-800/60 dark:hover:bg-slate-800/60 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{t(labelKey)}</span>
              </NavLink>
            ))}

            <div className="pt-2 mt-2 border-t border-brand-800 dark:border-slate-800 flex flex-col gap-1.5">
              {user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-100 hover:bg-white/10"
                  >
                    <User className="h-4 w-4 text-brass-400" aria-hidden="true" />
                    <span>{user.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      setMobileOpen(false);
                      await signOut();
                      navigate('/signin');
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-300 hover:bg-rose-950/50 text-left"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{t('layout.signOut')}</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    to="/signin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 text-white"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('layout.signIn')}</span>
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-brass-500 text-brand-950"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('layout.signUp')}</span>
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Outlet />
      </main>

      {/* One disclaimer per page: here in the footer (it prints), or in the Results answer panel. */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-auto transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-3">
          {showFooterDisclaimer && <Disclaimer dataAsOf={health?.data_as_of} compact />}
          <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{t('layout.footerTagline')}</span>
            <div className="flex items-center gap-4">
              {health && (
                <span>
                  {t('layout.judgmentsIndexed', {
                    total: health.judgments_indexed.toLocaleString('en-IN'),
                  })}
                </span>
              )}
              {import.meta.env.DEV && (
                <Link
                  to="/dev/components"
                  className="hover:text-slate-800 dark:hover:text-slate-200 underline"
                >
                  {t('layout.uiKit')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
