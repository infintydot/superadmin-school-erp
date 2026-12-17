import { useEffect, useState, type FormEvent } from 'react';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { BrowserRouter, Link, Navigate, useNavigate, NavLink, Route, Routes } from 'react-router-dom';
import { ArrowRight, BookOpen, Building2, CreditCard, LayoutDashboard, LogOut, Settings, ShieldCheck, Sparkles } from 'lucide-react';
import { apiRequest, configureApiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { ApiError, getSafeErrorMessage } from '@/api/errors';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { ToastProvider } from '@/app/providers/ToastProvider';
import { appQueryClient } from '@/app/queryClient';
import { ChangePasswordCard, DisplayNameCard, SignedInDevicesCard } from '@/shared/components/AccountSettings';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input, PasswordInput } from '@/shared/components/ui/FormControls';
import { SuperAdminOverviewPage } from '@/features/super-admin/pages/SuperAdminOverviewPage';
import { TenantsOnboardingPage } from '@/features/super-admin/pages/TenantsOnboardingPage';
import { SubscriptionsPage } from '@/features/super-admin/pages/SubscriptionsPage';
import { AuditSecurityPage } from '@/features/super-admin/pages/AuditSecurityPage';
import { AiManagementPage } from '@/features/ai/pages/AiManagementPage';
import { AiSchoolPage } from '@/features/ai/pages/AiSchoolPage';
import { OwnerGuide } from '@/features/OwnerGuidePage';

const pages = [
  { path: '/super-admin', label: 'Platform Overview', icon: LayoutDashboard, component: SuperAdminOverviewPage },
  { path: '/super-admin/tenants', label: 'Schools & Modules', icon: Building2, component: TenantsOnboardingPage },
  { path: '/super-admin/subscriptions', label: 'Subscriptions & Billing', icon: CreditCard, component: SubscriptionsPage },
  { path: '/super-admin/ai', label: 'AI Management', icon: Sparkles, component: AiManagementPage },
  { path: '/super-admin/audit', label: 'Security & Audit Logs', icon: ShieldCheck, component: AuditSecurityPage },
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
        setError('This account belongs to a school. Sign in at your school portal.');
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
          <div className="flex items-center gap-3 font-semibold text-teal-800">
            <img src="/pwa-icon.svg" className="size-10" alt="" />School ERP
          </div>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 md:mt-9">Platform owner sign in</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">Manage schools, subscriptions and platform security.</p>
          <form className="mt-8 space-y-5" onSubmit={submit}>
            {error && <AlertBanner variant="error" message={error} />}
            <FieldWrapper label="Email address" htmlFor="email">
              <Input id="email" name="email" type="email" autoComplete="username" required />
            </FieldWrapper>
            <FieldWrapper label="Password" htmlFor="password">
              <PasswordInput id="password" name="password" autoComplete="current-password" required />
            </FieldWrapper>
            <Button type="submit" className="h-12 w-full" isLoading={pending}>Sign in <ArrowRight size={17} /></Button>
          </form>
        <Link className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-teal-800" to="/docs"><BookOpen size={16} /> User guide</Link>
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
    <div className="min-h-dvh bg-slate-50 lg:flex">
      <aside className="border-b border-slate-200 bg-white px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r">
        <div className="flex items-center gap-3 px-2 font-bold">
          <img src="/pwa-icon.svg" alt="" className="size-9" />Platform Owner
          <button className="ml-auto lg:hidden" aria-label="Sign out" disabled={signingOut} onClick={logout}><LogOut size={18} /></button>
        </div>
        <nav className="mt-6 flex gap-1 overflow-auto lg:flex-col">
          {[...pages, { path: '/settings', label: 'Account settings', icon: Settings }, { path: '/docs', label: 'User guide', icon: BookOpen }].map(({path, label, icon: Icon}) => (
            <NavLink end={path === '/super-admin'} key={path} to={path} className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 aria-[current=page]:bg-teal-50 aria-[current=page]:text-teal-800">
              <Icon size={17} />{label}
            </NavLink>
          ))}
        </nav>
        <button className="mt-auto hidden items-center gap-3 p-3 text-sm lg:flex" disabled={signingOut} onClick={logout}><LogOut size={17} /> Sign out</button>
      </aside>
      <main className={compact ? "min-w-0 flex-1 p-4 [&_td]:py-1" : "min-w-0 flex-1 p-4 sm:p-8"}>
        {error && <AlertBanner variant="error" message={error} />}
        <Routes>
          {pages.map(({path, component: Page}) => <Route key={path} path={path} element={<Page />} />)}
          <Route path="/super-admin/ai/schools/:tenantId" element={<AiSchoolPage />} />
          <Route path="/settings" element={
            <div className="space-y-6">
            <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <h1 className="text-2xl font-semibold">Account settings</h1>
              <p>{owner.name} · Platform owner</p><p>{owner.email}</p>
              <p>Session expires {new Date(owner.sessionExpiresAt).toLocaleString()}</p>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={compact} onChange={event => {
                  setCompact(event.target.checked);
                  localStorage.setItem('owner-density', event.target.checked ? 'compact' : 'comfortable');
                }} />
                Compact tables
              </label>
              <Button variant="outline" disabled={signingOut} onClick={logout}>Sign out</Button>
            </section>
            <DisplayNameCard name={owner.name} onSaved={() => appQueryClient.invalidateQueries({ queryKey: sessionKey })} />
            <ChangePasswordCard userId={owner.id} />
            <SignedInDevicesCard userId={owner.id} />
            </div>
          } />
          <Route path="/docs" element={<OwnerGuide signedIn />} />
          <Route path="*" element={<Navigate replace to="/super-admin" />} />
        </Routes>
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
  if (session.isPending) return <p className="p-8">Checking session…</p>;
  if (session.data && !session.isError) return <Workspace owner={session.data} />;
  return <Routes>
    <Route path="/login" element={<OwnerLogin />} />
    <Route path="/docs" element={<main className="min-h-dvh bg-slate-50 p-5 sm:p-10"><OwnerGuide signedIn={false} /></main>} />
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
