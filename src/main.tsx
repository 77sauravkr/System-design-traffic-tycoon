import { Capacitor } from '@capacitor/core';
import '@xyflow/react/dist/style.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);

// Only in the built app: a cached copy would get in the way while developing.
if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js');
