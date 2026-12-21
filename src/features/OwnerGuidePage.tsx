import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PlatformLogo } from '@/shared/components/PlatformLogo';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { Input } from '@/shared/components/ui/FormControls';
import { Choice } from '@/shared/components/ui/Kit';

const sections = [
  {
    id: 'overview', title: 'Overview', path: '/super-admin',
    articles: [
      ['Start your day', 'Needs your attention lists late payments, schools that renew soon and schools that are suspended.', 'Select Open billing to act on one.', 'If Database says Not working, speak to your developer before you change anything.'],
    ],
  },
  {
    id: 'schools', title: 'Schools', path: '/super-admin/tenants',
    articles: [
      ['Add a school', 'Select Add a school. Enter its name and a short school code.', 'Choose the plan and amount, and enter the name and email of the school admin.', 'Copy the login when it is shown and give it to that person only. The password is not shown again.'],
      ['Switch features on or off', 'Select the school. Tick what it may use and select Save changes.'],
      ['Suspend a school or open it again', 'Select the school, then Suspend school. Write the reason.', 'No one there can use the app until you open it again. Nothing is deleted.'],
      ['Delete a school', 'This removes all its records for good. To pause a school, suspend it instead.', 'Type the school code to confirm.'],
    ],
  },
  {
    id: 'billing', title: 'Billing', path: '/super-admin/subscriptions',
    articles: [
      ['Change a plan or save a payment', 'Select the school. Change the plan, amount or dates on the right.', 'After a school pays, set Status to Paid and move Paid until to the new date. Then save.'],
      ['Suspend schools that do not pay', 'Set Status to Late and choose a day under Suspend from.', 'From that day, select Suspend late schools. You see the names before it happens.', 'A school without a Suspend from day is never suspended this way.'],
    ],
  },
  {
    id: 'ai', title: 'AI management', path: '/super-admin/ai',
    articles: [
      ['Set up AI for a school', 'Open the school. Under AI plan, choose a package, check the dates, then save.', 'It uses your default key. Add its own key only if the school pays Claude itself.', 'If AI does not work yet, the top of the page shows what is missing.'],
      ['Change the packages', 'Under Packages, add, change or remove a package. Enter how many questions a year it gives and what a school pays.', 'Schools that already have the package keep what they bought. To give one the new numbers, open the school and select Use the new numbers.'],
      ['Turn AI off', 'For one school, use the switch on its page. For all schools, use the switch at the top of AI management.', 'Keys, plans and usage are kept.'],
      ['Check what it costs', 'Choose a period. The table shows the cost of each school and what is left over from its price.'],
      ['Change the model and its price', 'Choose the model under Model. Add its price under Model prices.', 'AI stops for every school while a model in use has no price.'],
      ['Start a new year', 'Open the school, choose the package and enter the new dates. Use from the new start date counts against the new credits.'],
    ],
  },
  {
    id: 'audit', title: 'Security & notices', path: '/super-admin/audit',
    articles: [
      ['See who changed what', 'Choose a kind of event. Each line shows what happened, at which school and when.'],
      ['Tell every school something', 'Choose the kind, write a title and a message, and select Send.', 'Read it once more before you confirm. You cannot take it back.'],
    ],
  },
  {
    id: 'account', title: 'Settings', path: '/settings',
    articles: [
      ['Change your password', 'Type your old password once and the new one twice.', 'Leave Sign out my other devices ticked if someone else may know the old one.'],
      ['Check where you are signed in', 'Select Sign out beside a device you do not know. It can keep working for up to 5 minutes.'],
    ],
  },
];

export function OwnerGuide({ signedIn }: { signedIn: boolean }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const selected = sections.find((s) => s.id === params.get('topic')) ?? sections[0]!;
  const words = search.trim().toLowerCase().split(/\s+/);
  const results = sections
    .map((section) => ({ ...section, articles: section.articles.filter((article) => words.every((word) => [section.title, ...article].join(' ').toLowerCase().includes(word))) }))
    .filter((s) => s.articles.length);
  const shown = search.trim() ? results : [selected];
  return (
    <article className="max-w-3xl space-y-5">
      {!signedIn ? <PlatformLogo animated className="h-8 w-auto" /> : null}
      {!signedIn ? (
        <Link to="/login" className="inline-flex min-h-10 items-center font-semibold text-brand-700 underline">
          Back to sign in
        </Link>
      ) : null}
      <PageHeader title="User guide" actions={<Input type="search" aria-label="Search the guide" placeholder="Search the guide" className="h-11 w-64" value={search} onChange={(e) => setSearch(e.target.value)} />} />
      <Choice
        label="Topics"
        options={sections.map((s) => ({ value: s.id, label: s.title }))}
        value={search.trim() ? null : selected.id}
        onChange={(topic) => {
          setSearch('');
          setParams({ topic });
        }}
      />
      {!shown.length ? <p role="status">Nothing matches. Try another word.</p> : null}
      {shown.map((s) => (
        <section key={s.id} className="space-y-8 pt-2">
          {s.articles.map(([heading, ...steps]) => (
            <div key={heading}>
              <h2 className="text-xl font-semibold">{heading}</h2>
              <ol className="mt-4 space-y-4">
                {steps.map((step, i) => (
                  <li key={step} className="flex gap-4">
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-700 font-semibold text-white">
                      {i + 1}
                    </span>
                    <span className="pt-1.5">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          {signedIn ? (
            <Link to={s.path} className="inline-flex h-11 items-center rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-700 hover:bg-slate-50">
              Open {s.title}
            </Link>
          ) : null}
        </section>
      ))}
    </article>
  );
}
