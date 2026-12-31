import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Standalone build: service worker registration disabled to guarantee instant iframe launch

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(<App />);
}

// Immediately fade out and remove splash screen
if (typeof window !== 'undefined') {
  const dismissSplash = () => {
    try {
      const splash = document.getElementById('juzoor-inline-splash');
      if (splash) {
        splash.style.opacity = '0';
        splash.style.visibility = 'hidden';
        setTimeout(() => {
          try {
            if (splash.parentNode) splash.parentNode.removeChild(splash);
          } catch {
            // ignore
          }
        }, 150);
      }
    } catch {
      // ignore
    }
  };

  dismissSplash();
  window.requestAnimationFrame(dismissSplash);
  setTimeout(dismissSplash, 100);
}

