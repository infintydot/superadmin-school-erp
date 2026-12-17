import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';

const sections = [
  {
    id: 'overview', title: 'Platform Overview', path: '/super-admin',
    articles: [
      ['Sign in as a platform owner', 'Use the email and password for your platform owner account. School staff and families sign in through their school portal.', 'After signing in, check the school count and database readiness. If a check fails, refresh before making changes.'],
      ['Review school activity', 'Compare active and suspended schools. Open Schools & Modules to check a specific school by name and workspace code.', 'For overdue renewals, check the school’s period end date under Subscriptions & Billing.'],
    ],
  },
  {
    id: 'schools', title: 'Schools & Modules', path: '/super-admin/tenants',
    articles: [
      ['Onboard a school', 'Select Onboard New School. Enter the school name and a unique slug, the short code that identifies the school.', 'Choose a plan, billing cycle and fee. Confirm the school administrator’s name and email before submitting.', 'Save the sign-in details shown on success and share them securely with that administrator. Check Registered Schools before retrying an interrupted request.'],
      ['Change available modules', 'Find the school and open its module toggles. Wait for the current settings to load.', 'Switch the required features on or off, save, and reopen the list to verify the changes.'],
      ['Suspend or restore access', 'Check the school name and slug. Open the status action and choose Suspended to pause access or Active to restore it.', 'Enter the reason and save. Check the status in the school list.'],
      ['Delete a school', 'Use suspension for a temporary pause. Deletion permanently removes the school workspace and its records.', 'Only for an approved permanent removal, verify the school and type its exact slug in the confirmation window. Cancel if any details differ.'],
    ],
  },
  {
    id: 'billing', title: 'Subscriptions & Billing', path: '/super-admin/subscriptions',
    articles: [
      ['Update a subscription', 'Find the school in All School Billing Plans and open its subscription. Check the fee, currency and billing cycle against the agreement.', 'Set the plan, status and period dates. Save and verify the amount and next renewal in the list.'],
      ['Review overdue accounts', 'Check Upcoming Renewals & Past-Due Schools. A renewal due soon does not by itself mean a school should be suspended.', 'Set the subscription to Past Due and give it an auto-suspend date. Schools without that date are never suspended by enforcement.', 'Confirm outstanding payments before enforcing overdue subscriptions. Enforcement can suspend multiple schools at once.'],
    ],
  },
  {
    id: 'ai', title: 'AI Management', path: '/super-admin/ai',
    articles: [
      ['Set up AI for a school', 'Open AI Management and choose Manage beside the school.', 'Paste its Gemini API key and save. The key is checked with Gemini first, so a wrong key is never stored. Without its own key, the school uses your default key.', 'Choose Set plan. Enter the credits for the year, the contract dates, the price and the tax.', 'Check that the school shows Live. If not, the list at the top of its page shows what is missing.'],
      ['Turn AI off for a school', 'Use the switch beside the school, or at the top of its page, and confirm. Students and teachers there lose AI help at once.', 'Turn the switch on again to restore it. The key, plan and usage are kept.'],
      ['Check usage and cost', 'Choose a period at the top of the page. The totals, chart and table all follow it.', 'Open a school to see its cost by feature and model, its margin, and whether its credits will last until the contract ends.'],
      ['Set the models and their prices', 'Under Defaults for all schools, choose the models and add a price for each one. AI stays blocked for every school while a model in use has no price.', 'Credits are what a school’s allowance counts in. The rupee prices are what Google charges you.'],
      ['Renew a plan', 'Open the school and choose Edit plan. Enter the new contract dates, credits and price.', 'A new start date begins a new contract, so only usage from that date counts against the credits.'],
    ],
  },
  {
    id: 'audit', title: 'Security & Audit Logs', path: '/super-admin/audit',
    articles: [
      ['Investigate a change', 'In Audit Trail, find the action and time. Check the actor, affected school and outcome.', 'If the action is unexpected, record the event details for the administrator investigating it. Keep passwords and session details private.'],
      ['Publish a maintenance notice', 'Enter a title, severity and message, including the affected services and time window.', 'Check the wording in the confirmation window. Publishing adds the notice to the announcements of every active school.'],
    ],
  },
  {
    id: 'account', title: 'Account settings', path: '/settings',
    articles: [
      ['Change your password', 'Open Account settings. Enter your current password and a new one of at least 8 characters.', 'Keep Sign out my other devices selected if someone else may know the old password.'],
      ['Check signed-in devices', 'Under Signed-in Devices, review each device and sign out any you do not recognise. A signed-out device can keep working for up to 5 minutes.'],
      ['Change table spacing', 'Open Account settings and turn Compact tables on or off. This preference is saved in this browser.'],
      ['Sign out', 'Choose Sign out in the sidebar or Account settings. On mobile, use the exit icon beside Platform Owner.', 'Wait for the sign-in page. If a network error appears, reconnect and retry before leaving the device.'],
    ],
  },
];

export function OwnerGuide({ signedIn }: { signedIn: boolean }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const selected = sections.find(s => s.id === params.get('topic')) ?? sections[0]!;
  const words = search.trim().toLowerCase().split(/\s+/);
  const results = sections.map(section => ({
    ...section,
    articles: section.articles.filter(article => {
      const text = [section.title, ...article].join(' ').toLowerCase();
      return words.every(word => text.includes(word));
    }),
  })).filter(s => s.articles.length);
  return (
    <article className="mx-auto max-w-5xl space-y-6">
      {!signedIn && <Link to="/login" className="font-medium text-teal-800">← Back to sign in</Link>}
      <h1 className="text-3xl font-semibold tracking-tight">Platform owner guide</h1>
      <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 focus-within:ring-2 focus-within:ring-teal-600">
        <Search size={18} />
        <input type="search" aria-label="Search guide" placeholder="Search for schools, billing, sign out…" className="h-12 min-w-0 flex-1 outline-none" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
      <div className="grid gap-6 xl:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Guide topics" className="flex flex-wrap content-start gap-1 xl:flex-col">
          {sections.map(s => <button key={s.id} aria-pressed={!search.trim() && selected.id === s.id}
            className="rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-slate-100 aria-pressed:bg-teal-100 aria-pressed:text-teal-900"
            onClick={() => { setSearch(''); setParams({ topic: s.id }); }}>{s.title}</button>)}
        </nav>
        <div className="space-y-5">
          {!results.length && <p role="status">No results. Try another search or choose a topic.</p>}
          {(search.trim() ? results : [selected]).map(s => (
            <section key={s.id} className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-semibold">{s.title}</h2>
              {s.articles.map(([heading,...steps]) => <div key={heading}>
                <h3 className="mb-3 font-semibold">{heading}</h3>
                <ol className="list-decimal space-y-2 pl-5 leading-7 text-slate-700 marker:text-teal-700">{steps.map(step => <li key={step}>{step}</li>)}</ol>
              </div>)}
              {signedIn && <Link to={s.path} className="inline-flex items-center gap-2 font-medium text-teal-800">Open {s.title} <ArrowRight size={16} /></Link>}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
