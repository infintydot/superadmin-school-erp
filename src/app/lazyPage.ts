import { lazy, type ComponentType } from 'react';

/** A page whose code is downloaded the first time it is opened, so the app itself starts sooner. */
export function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(async () => ({ default: (await load())[name] }));
}
