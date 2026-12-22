import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './app/App';
import './styles.css';

const rootEl = document.getElementById('root')!;
const canHydrateHome =
  rootEl.dataset.ssrRoute === 'home' &&
  rootEl.hasChildNodes() &&
  window.location.pathname === '/' &&
  !window.location.hash.startsWith('#/work/');

if (canHydrateHome) {
  hydrateRoot(
    rootEl,
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} else {
  createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
