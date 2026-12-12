import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  History,
  LogOut,
  Mail,
  Moon,
  Search,
  Shield,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components';

export const ProfilePage: React.FC = () => {
  const { user, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <EmptyState
          title="You are currently browsing as a guest"
          description="Sign in or create a free NyayaSetu account to personalize your legal research workspace."
          action={
            <div className="flex gap-3">
              <Link to="/signin">
                <Button variant="primary">Sign In</Button>
              </Link>
              <Link to="/signup">
                <Button variant="secondary">Create Account</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="Workspace Profile"
        subtitle="Manage your NyayaSetu profile, appearance preference, and research shortcuts."
        backTo={{ label: 'Back to Research', path: '/search' }}
      />

      <Card padding="lg" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 text-white font-bold text-lg flex items-center justify-center shadow-sm">
              {initials || 'NS'}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{user.name}</h2>
                <Badge variant="brand">{user.role}</Badge>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{user.email}</span>
              </p>
            </div>
          </div>

          <Button
            variant="danger"
            size="sm"
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
            onClick={() => {
              signOut();
              navigate('/');
            }}
          >
            Sign Out
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Affiliation</span>
            </p>
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {user.organization || 'Independent Practice'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Member Since</span>
            </p>
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {new Date(user.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {isDark ? <Moon className="h-4 w-4 text-brass-400" /> : <Sun className="h-4 w-4 text-brass-600" />}
              <span>Appearance Theme</span>
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Currently using {isDark ? 'Dark Theme' : 'Light Theme'}.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={toggleTheme}>
            Switch to {isDark ? 'Light' : 'Dark'} Mode
          </Button>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/search">
            <Button variant="primary" size="sm" leftIcon={<Search className="h-3.5 w-3.5" />}>
              Start Legal Research
            </Button>
          </Link>
          <Link to="/history">
            <Button variant="secondary" size="sm" leftIcon={<History className="h-3.5 w-3.5" />}>
              View Query History
            </Button>
          </Link>
          <div className="ml-auto inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Session Active</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
