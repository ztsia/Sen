import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * The screens a slice has built, by id. Each is its own chunk, loaded when shown. A screen listed here
 * is `real` in the registry; every other one is still a skeleton (registry.ts).
 */
export const REAL: Record<string, LazyExoticComponent<ComponentType>> = {
  'sign-in': lazy(() => import('./outside/sign-in')),
  'settings/capture': lazy(() => import('./capture/capture')),
  'settings/capture/apps': lazy(() => import('./capture/apps')),
  'settings/capture/access': lazy(() => import('./capture/access')),
  'settings/capture/running': lazy(() => import('./capture/running')),
  'settings/capture/captured': lazy(() => import('./capture/captured')),
  'settings/member': lazy(() => import('./settings/member')),
  'settings/account': lazy(() => import('./account')),
  'settings/data': lazy(() => import('./settings/data')),
  // B08
  'first-run': lazy(() => import('./outside/first-run')),
  accounts: lazy(() => import('./money/accounts')),
  account: lazy(() => import('./money/account')),
  'settings/you': lazy(() => import('./settings/you')),
  'settings/categories': lazy(() => import('./settings/categories')),
  // B09
  payments: lazy(() => import('./more/payments')),
  txn: lazy(() => import('./more/txn')),
  skipped: lazy(() => import('./review/skipped')),
};
