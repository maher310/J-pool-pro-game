import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register service worker to satisfy Chromium PWA criteria and enable beforeinstallprompt
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch((err) => {
        console.warn('SW registration failed:', err);
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);

// Smoothly fade out and remove inline pre-loader splash screen
if (typeof window !== 'undefined') {
  window.requestAnimationFrame(() => {
    const splash = document.getElementById('juzoor-inline-splash');
    if (splash) {
      splash.style.opacity = '0';
      splash.style.visibility = 'hidden';
      setTimeout(() => splash.remove(), 400);
    }
  });
}

