import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './lib/install'; // captura temprana del aviso de instalación
import App from './App';
import { requestPersistence } from './db';
import './index.css';

// Service Worker: cachea toda la app y se actualiza solo cuando hay nueva versión
registerSW({ immediate: true });
requestPersistence();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
