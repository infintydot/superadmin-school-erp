import { CheckCircle2, CircleAlert } from 'lucide-react';
import { Panel } from '@/shared/components/ui/Kit';
import { STATUS } from '../aiDisplay';
import type { SchoolAiAnalytics, SchoolAiStatus } from '../types/aiTypes';

const PLAN_PROBLEMS: SchoolAiStatus[] = ['no_plan', 'not_started', 'expired', 'suspended', 'exhausted'];

/** What still has to be done before AI works for this school. Only shown while something is missing. */
export function SetupChecklist({ data }: { data: SchoolAiAnalytics }) {
  const { school, platform, missingRates } = data;
  const items = [
    {
      done: school.settings.keySource !== 'none',
      label: 'Key',
      todo: 'Add a key on this page, or a default key under AI management.',
    },
    {
      done: missingRates.length === 0,
      label: 'Model prices',
      todo: `Add a price for ${missingRates.join(' and ')} under AI management.`,
    },
    {
      done: school.plan !== null && !PLAN_PROBLEMS.includes(school.aiStatus),
      label: 'AI plan',
      todo: school.plan
        ? `${STATUS[school.aiStatus].label}. Change the plan on this page.`
        : 'Enter the credits, price and dates on this page.',
    },
    { done: platform.enabled, label: 'AI for all schools', todo: 'Turn on the switch under AI management.' },
    { done: school.settings.enabled, label: 'AI for this school', todo: 'Turn on the switch on this page.' },
    {
      done: school.status === 'active',
      label: 'School open',
      todo: 'This school is not open. Change it under Schools.',
    },
  ];
  return (
    <Panel title="AI does not work here yet" sub="Finish what is marked in amber.">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.label} className="flex items-start gap-2.5 text-sm">
              {item.done ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-label="Done" />
              ) : (
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-label="To do" />
              )}
              <div>
                <p className="font-medium text-slate-900">{item.label}</p>
                {item.done ? null : <p className="text-slate-600">{item.todo}</p>}
              </div>
            </li>
          ))}
        </ul>
    </Panel>
  );
}
