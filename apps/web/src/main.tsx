import './lib/zod-config';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadCharts } from '@/blocks/chart/load';
import { App } from './app';
import { router } from './router';
import { installPress } from './frame/press';
import { initShell } from './shell/native';
import { registerServiceWorker } from './shell/service-worker';
import { applyTheme, useTheme } from './theme/store';
import './styles/app.css';

// The look and mode go on <html> before the first render, so nothing flashes in the wrong colours.
applyTheme();
useTheme.subscribe((s) => applyTheme(s));

// No long-press menus or link previews (patterns.md §10), except on text that's meant to be selected.
document.addEventListener('contextmenu', (e) => {
  const t = e.target as Element | null;
  if (!t?.closest('input, textarea, [contenteditable], .selectable')) e.preventDefault();
});

// Inside the Android shell: back, and the system bars (B02). The service worker keeps the app working
// offline, in the shell and in a browser alike.
initShell(router);
installPress();
registerServiceWorker();

const root = document.getElementById('root');
if (!root) throw new Error('No #root in index.html');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// The charts' code is its own chunk (blocks/chart): fetched once the first frame has painted, so the
// first screen's code doesn't carry it and a chart rarely waits for it.
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    const warm = () => void loadCharts();
    if ('requestIdleCallback' in window) window.requestIdleCallback(warm);
    else setTimeout(warm, 200);
  }),
);
