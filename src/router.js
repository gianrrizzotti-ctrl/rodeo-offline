import { useEffect, useState } from 'react';

// Router mínimo basado en hash: funciona offline, con el botón "atrás" de Android
// y sin configurar el servidor. Rutas: #/ruta/:param?clave=valor
function parse() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { path, parts: path.split('/').filter(Boolean), query: Object.fromEntries(new URLSearchParams(qs || '')) };
}

export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => { setRoute(parse()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const navigate = (to, { replace = false } = {}) => {
  const url = '#' + to;
  if (replace) { history.replaceState(null, '', url); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else window.location.hash = to;
};

export const goBack = (fallback = '/') => {
  if (history.length > 1) history.back();
  else navigate(fallback, { replace: true });
};
