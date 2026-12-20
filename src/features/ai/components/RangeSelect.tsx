import { SelectInput } from '@/shared/components/ui/FormControls';
import { rangeOptions } from '../aiDisplay';
import type { UsageRange } from '../types/aiTypes';

export function RangeSelect({ value, contractLabel, onChange }: { value: UsageRange; contractLabel: string; onChange: (value: UsageRange) => void }) {
  return (
    <div className="w-44">
      <SelectInput aria-label="Period" className="h-11" value={value} onChange={(e) => onChange(e.target.value as UsageRange)}>
        {rangeOptions(contractLabel).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </SelectInput>
    </div>
  );
}
