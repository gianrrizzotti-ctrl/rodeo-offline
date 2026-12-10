import { useEffect, useState } from 'react';

// Chrome/Android dispara "beforeinstallprompt" muy temprano: lo capturamos al cargar el módulo
// (se importa en main.jsx antes de renderizar) para poder ofrecer "Instalar" con un toque.
let deferred = null;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; emit(); });
  window.addEventListener('appinstalled', () => { deferred = null; localStorage.setItem('installed', '1'); emit(); });
}

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';

export const device = {
  // iPadOS se presenta como Mac: lo reconocemos por pantalla táctil + UA de Macintosh
  ios: /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
  android: /Android/i.test(ua),
  // Navegadores internos de apps (no permiten instalar)
  inApp: /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Twitter|TikTok|GSA\/|; wv\)/i.test(ua),
  iosChrome: /CriOS/i.test(ua),
  iosOther: /FxiOS|EdgiOS|OPiOS/i.test(ua),
};

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  return {
    installed: isStandalone(),
    canPrompt: !!deferred,
    async prompt() {
      if (!deferred) return false;
      deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null;
      emit();
      return outcome === 'accepted';
    },
  };
}
