export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function fmtDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function edad(nacimiento) {
  if (!nacimiento) return '';
  const n = new Date(nacimiento + 'T00:00:00');
  const now = new Date();
  let meses = (now.getFullYear() - n.getFullYear()) * 12 + (now.getMonth() - n.getMonth());
  if (now.getDate() < n.getDate()) meses--;
  if (meses < 0) return '';
  if (meses < 1) return 'menos de 1 mes';
  if (meses < 24) return `${meses} ${meses === 1 ? 'mes' : 'meses'}`;
  const a = Math.floor(meses / 12), r = meses % 12;
  return `${a} años${r ? ` y ${r} m` : ''}`;
}

export const estadoColor = {
  Activo: 'bg-campo-900 text-white',
  Vendido: 'bg-blue-800 text-white',
  Muerto: 'bg-neutral-700 text-white',
};
