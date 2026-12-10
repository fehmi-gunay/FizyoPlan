import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import App from './App.tsx';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element in index.html');

// A new release removes the old page chunks: when one fails to load, reload once to get the new index.html.
// The sessionStorage flag stops a reload loop when the failure is something else (e.g. no connection).
const RELOAD_FLAG = 'fizyoplan.chunkReload';
window.addEventListener('vite:preloadError', (event) => {
  if (sessionStorage.getItem(RELOAD_FLAG)) return;
  sessionStorage.setItem(RELOAD_FLAG, '1');
  event.preventDefault();
  window.location.reload();
});
window.addEventListener('load', () => {
  // The page came up after the reload: allow one more reload for the next release
  window.setTimeout(() => sessionStorage.removeItem(RELOAD_FLAG), 10_000);
});

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
