import { useSearchParams } from 'react-router-dom';
import { RANGES } from '../aiDisplay';
import type { UsageRange } from '../types/aiTypes';

/** The period lives in the address, so it stays the same when you open a school or share the link. */
export function useRangeParam(): [UsageRange, (range: UsageRange) => void] {
  const [params, setParams] = useSearchParams();
  const range = RANGES.find((r) => r === params.get('range')) ?? '30d';
  return [range, (next) => setParams({ range: next }, { replace: true })];
}
