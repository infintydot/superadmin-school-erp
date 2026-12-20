import { Suspense, useEffect, useState, type FormEvent } from 'react';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { BrowserRouter, Link, Navigate, useNavigate, NavLink, Route, Routes } from 'react-router-dom';
import { ArrowRight, BookOpen, CreditCard, LayoutDashboard, LogOut, Menu, School, Settings, ShieldCheck, Sparkles, X } from 'lucide-react';
import { apiRequest, configureApiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { ApiError, getSafeErrorMessage } from '@/api/errors';
import { lazyPage } from '@/app/lazyPage';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { ToastProvider } from '@/app/providers/ToastProvider';
import { appQueryClient } from '@/app/queryClient';
import { PlatformLogo } from '@/shared/components/PlatformLogo';
import { ChangePasswordCard, DisplayNameCard, SignedInDevicesCard } from '@/shared/components/AccountSettings';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, PasswordInput } from '@/shared/components/ui/FormControls';
import { Fact, Panel } from '@/shared/components/ui/Kit';
import { formatDateTime, getInitials } from '@/shared/lib/formatters';
import { OwnerGuide } from '@/features/OwnerGuidePage';

const SuperAdminOverviewPage = lazyPage(() => import('@/features/super-admin/pages/SuperAdminOverviewPage'), 'SuperAdminOverviewPage');
const TenantsOnboardingPage = lazyPage(() => import('@/features/super-admin/pages/TenantsOnboardingPage'), 'TenantsOnboardingPage');
const SubscriptionsPage = lazyPage(() => import('@/features/super-admin/pages/SubscriptionsPage'), 'SubscriptionsPage');
const AuditSecurityPage = lazyPage(() => import('@/features/super-admin/pages/AuditSecurityPage'), 'AuditSecurityPage');
const AiManagementPage = lazyPage(() => import('@/features/ai/pages/AiManagementPage'), 'AiManagementPage');
const AiSchoolPage = lazyPage(() => import('@/features/ai/pages/AiSchoolPage'), 'AiSchoolPage');

const pages = [
  { path: '/super-admin', group: 'Schools', label: 'Overview', icon: LayoutDashboard, component: SuperAdminOverviewPage },
  { path: '/super-admin/tenants', group: 'Schools', label: 'Schools', icon: School, component: TenantsOnboardingPage },
  { path: '/super-admin/subscriptions', group: 'Schools', label: 'Billing', icon: CreditCard, component: SubscriptionsPage },
  { path: '/super-admin/ai', group: 'Platform', label: 'AI management', icon: Sparkles, component: AiManagementPage },
  { path: '/super-admin/audit', group: 'Platform', label: 'Security & notices', icon: ShieldCheck, component: AuditSecurityPage },
];

type Owner = { id: string; name: string; email: string; role: 'SUPER_ADMIN'; sessionExpiresAt: string };
const sessionKey = ['owner-session'];
const auth = API_ENDPOINTS.auth;

async function currentOwner() {
  const profile = await apiRequest<Owner | null>(auth.me);
  return profile?.role === 'SUPER_ADMIN' ? profile : null;
}

function clearSession() {
  // Keep the live session observer attached while removing private workspace data.
  void appQueryClient.cancelQueries({ queryKey: sessionKey });
  appQueryClient.setQueryData(sessionKey, null);
  appQueryClient.removeQueries({ queryKey: ['super-admin'] });
  appQueryClient.removeQueries({ queryKey: ['account-sessions'] });
  appQueryClient.getMutationCache().clear();
}

configureApiClient({ onUnauthorized: clearSession });

function OwnerLogin() {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError('');
    setPending(true);
    try {
      await apiRequest(auth.signInEmail, {
        method: 'POST',
        body: { email: String(data.get('email')).trim(), password: data.get('password') },
      });
      const owner = await currentOwner();
      if (!owner) {
        await apiRequest(auth.signOut, { method: 'POST', body: {} });
        setError('This account belongs to a school. Sign in on your school’s page.');
        return;
      }
      appQueryClient.setQueryData(sessionKey, owner);
    } catch (err) {
      setError(getSafeErrorMessage(err));
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="flex min-h-dvh items-center justify-center bg-white px-6 py-6">
      <div className="grid w-full max-w-6xl items-center justify-items-center md:grid-cols-2">
        <div className="flex w-full items-center justify-center md:border-r md:border-slate-200">
          <img
            src="/owner-students.jpg"
            alt=""
            width={736}
            height={736}
            fetchPriority="high"
            className="h-auto w-[min(58vw,26svh)] md:w-full md:max-w-[480px] md:[@media(min-resolution:1.6dppx)]:max-w-[368px]"
          />
        </div>
        <section className="w-full max-w-md md:px-7">
          <div className="flex items-center gap-3">
            <PlatformLogo animated className="h-9 w-auto" />
          </div>
          <h1 className="mt-5 text-[34px] leading-tight font-bold tracking-[-0.03em] text-slate-900 sm:text-[42px] md:mt-9">Sign in</h1>
          <p className="mt-2 text-base text-slate-600">For the platform owner.</p>
          <form className="mt-6 space-y-5 [&_input]:h-12 [&_input]:text-base sm:[&_input]:text-sm" onSubmit={submit}>
            {error && <AlertBanner variant="error" message={error} />}
            <FieldWrapper label="Email address" htmlFor="email">
              <Input id="email" name="email" type="email" autoComplete="username" required />
            </FieldWrapper>
            <FieldWrapper label="Password" htmlFor="password">
              <PasswordInput id="password" name="password" autoComplete="current-password" required />
            </FieldWrapper>
            <Button type="submit" size="lg" className="h-12 w-full" isLoading={pending}>Sign in <ArrowRight size={17} /></Button>
          </form>
        <Link className="mt-5 flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-brand-700" to="/docs"><BookOpen size={16} /> User guide</Link>
        </section>
      </div>
    </main>
  );
}

function Workspace({ owner }: { owner: Owner }) {
  const [error, setError] = useState('');
  const [compact, setCompact] = useState(() => localStorage.getItem('owner-density') === 'compact');
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [menu, setMenu] = useState(false);
  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setError('');
    try {
      await apiRequest(auth.signOut, { method: 'POST', body: {} });
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) {
        setError('Sign out failed. ' + getSafeErrorMessage(err));
        setSigningOut(false);
        return;
      }
    }
    navigate('/login', { replace: true });
    clearSession();
    localStorage.setItem('owner-signout', String(Date.now()));
  }
  return (
    <div className="min-h-dvh bg-canvas lg:flex" data-density={compact ? 'compact' : undefined}>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-hairline bg-white px-3 lg:hidden">
        <button type="button" className="grid size-11 cursor-pointer place-items-center" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          {menu ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <p className="font-display font-bold">Schoster</p>
      </header>
      <aside className={(menu ? 'fixed inset-x-0 top-14 bottom-0 z-20 flex' : 'hidden') + ' flex-col border-r border-hairline bg-white px-3 pb-3 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[232px] lg:shrink-0'}>
        <div className="hidden h-[72px] items-center gap-2.5 px-2 lg:flex">
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-[9px] bg-brand-700 font-display text-[15px] font-bold text-white">
            Sc
          </span>
          <div>
            <p className="font-display text-sm font-bold">Schoster</p>
            <p className="text-xs text-slate-600">Platform owner</p>
          </div>
        </div>
        <nav aria-label="Main menu" className="flex-1 space-y-4 overflow-y-auto py-2">
          {['Schools', 'Platform'].map((group) => (
            <div key={group} className="space-y-0.5">
              <p className="px-2.5 pb-0.5 text-xs text-slate-500">{group}</p>
              {[...pages.filter((page) => page.group === group), ...(group === 'Platform' ? [{ path: '/docs', label: 'User guide', icon: BookOpen }] : [])].map(({ path, label, icon: Icon }) => (
                <NavLink
                  end={path === '/super-admin'}
                  key={path}
                  to={path}
                  onClick={() => setMenu(false)}
                  className="flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-brand-700 aria-[current=page]:bg-brand-700 aria-[current=page]:font-semibold aria-[current=page]:text-white lg:min-h-9"
                >
                  <Icon className="size-[18px]" />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-1 border-t border-hairline pt-3">
          <Link to="/settings" onClick={() => setMenu(false)} title="Settings" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 hover:bg-slate-50">
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-highlight-soft text-xs font-semibold text-highlight">
              {getInitials(owner.name)}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm">{owner.name}</span>
            <Settings className="size-4 shrink-0 text-slate-600" aria-label="Settings" />
          </Link>
          <button type="button" aria-label="Sign out" title="Sign out" disabled={signingOut} onClick={logout} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 lg:size-9">
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        {error && <AlertBanner variant="error" message={error} className="mb-5" />}
        <Suspense fallback={<SkeletonBlock className="h-64 rounded-2xl" />}>
        <Routes>
          {pages.map(({ path, component: Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
          <Route path="/super-admin/ai/schools/:tenantId" element={<AiSchoolPage />} />
          <Route
            path="/settings"
            element={
              <div className="max-w-5xl space-y-5">
                <PageHeader title="Settings" />
                <div className="grid items-start gap-6 lg:grid-cols-2">
                  <Panel title="Your account">
                    <Fact label="Name">{owner.name}</Fact>
                    <Fact label="Email">{owner.email}</Fact>
                    <Fact label="Signed in until">{formatDateTime(owner.sessionExpiresAt)}</Fact>
                    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 border-t border-hairline pt-3">
                      Compact tables
                      <input
                        type="checkbox"
                        className="size-[22px] accent-brand-700"
                        checked={compact}
                        onChange={(event) => {
                          setCompact(event.target.checked);
                          localStorage.setItem('owner-density', event.target.checked ? 'compact' : 'comfortable');
                        }}
                      />
                    </label>
                    <Button size="lg" variant="outline" disabled={signingOut} onClick={logout}>
                      <LogOut className="size-4" /> Sign out
                    </Button>
                  </Panel>
                  <DisplayNameCard name={owner.name} onSaved={() => appQueryClient.invalidateQueries({ queryKey: sessionKey })} />
                  <ChangePasswordCard userId={owner.id} />
                  <SignedInDevicesCard userId={owner.id} />
                </div>
              </div>
            }
          />
          <Route path="/docs" element={<OwnerGuide signedIn />} />
          <Route path="*" element={<Navigate replace to="/super-admin" />} />
        </Routes>
        </Suspense>
      </main>
    </div>
  );
}

function Portal() {
  useEffect(() => {
    const onSignOut = (event: StorageEvent) => {
      if (event.key === 'owner-signout') clearSession();
    };
    window.addEventListener('storage', onSignOut);
    return () => window.removeEventListener('storage', onSignOut);
  }, []);
  const session = useQuery({ queryKey: sessionKey, queryFn: currentOwner, retry: false, staleTime: Infinity });
  useEffect(() => {
    if (!session.data) return;
    const remaining = Date.parse(session.data.sessionExpiresAt) - Date.now();
    if (!Number.isFinite(remaining)) return;
    const timer = window.setTimeout(() => void appQueryClient.invalidateQueries({ queryKey: sessionKey }), Math.min(remaining, 2147483647));
    return () => window.clearTimeout(timer);
  }, [session.data]);
  if (session.isPending) return <p role="status" className="p-8 text-slate-600">Loading…</p>;
  if (session.data && !session.isError) return <Workspace owner={session.data} />;
  return <Routes>
    <Route path="/login" element={<OwnerLogin />} />
    <Route path="/docs" element={<main className="min-h-dvh bg-white p-5 sm:p-10"><OwnerGuide signedIn={false} /></main>} />
    <Route path="*" element={<Navigate replace to="/login" />} />
  </Routes>;
}

export function App() {
  return <ErrorBoundary>
    <QueryClientProvider client={appQueryClient}>
      <ToastProvider><BrowserRouter><Portal /></BrowserRouter></ToastProvider>
    </QueryClientProvider>
  </ErrorBoundary>;
}
