import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './lib/theme.js';
createRoot(document.getElementById('root')).render(<App />);
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  if (!window.Capacitor || !window.Capacitor.isNativePlatform || !window.Capacitor.isNativePlatform()) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('bg', document.visibilityState === 'hidden'));
