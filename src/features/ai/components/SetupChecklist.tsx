import { CheckCircle2, CircleAlert } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { STATUS } from '../aiDisplay';
import type { SchoolAiAnalytics, SchoolAiStatus } from '../types/aiTypes';

const PLAN_PROBLEMS: SchoolAiStatus[] = ['no_plan', 'not_started', 'expired', 'suspended', 'exhausted'];

/** What still has to be done before AI works for this school. Only shown while something is missing. */
export function SetupChecklist({ data }: { data: SchoolAiAnalytics }) {
  const { school, platform, missingRates } = data;
  const items = [
    {
      done: school.settings.keySource !== 'none',
      label: 'API key',
      todo: 'Add a Gemini key for this school below, or set a default key on the AI Management page.',
    },
    {
      done: missingRates.length === 0,
      label: 'Model prices',
      todo: `Add a price for ${missingRates.join(' and ')} on the AI Management page.`,
    },
    {
      done: school.plan !== null && !PLAN_PROBLEMS.includes(school.aiStatus),
      label: 'Yearly plan',
      todo: school.plan
        ? `${STATUS[school.aiStatus].label}. Edit the plan below.`
        : 'Set the credits, contract dates and price below.',
    },
    { done: platform.enabled, label: 'AI for all schools', todo: 'Turn on the switch on the AI Management page.' },
    { done: school.settings.enabled, label: 'AI for this school', todo: 'Use the switch at the top of this page.' },
    {
      done: school.status === 'active',
      label: 'School workspace',
      todo: `The school is ${school.status}. Change it under Schools & Modules.`,
    },
  ];
  return (
    <Card>
      <CardHeader title="AI is not live for this school" description="Finish the steps marked below." />
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.label} className="flex items-start gap-2.5 text-sm">
              {item.done ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="Done" />
              ) : (
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-label="To do" />
              )}
              <div>
                <p className="font-medium text-slate-900">{item.label}</p>
                {item.done ? null : <p className="text-xs text-slate-600">{item.todo}</p>}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
