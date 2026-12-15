import { HEMBRAS_ADULTAS } from '../db';

const DAY = 86400000;
const d = (iso) => new Date(iso + 'T00:00:00');
export const diasEntre = (a, b) => Math.round((d(b) - d(a)) / DAY);

export function sumarMeses(iso, meses) {
  const x = d(iso);
  x.setMonth(x.getMonth() + meses);
  return x.toISOString().slice(0, 10);
}

/** Agrupa registros por animalId, ordenados por fecha ascendente. */
export function porAnimal(rows) {
  const m = new Map();
  for (const r of rows) {
    if (!m.has(r.animalId)) m.set(r.animalId, []);
    m.get(r.animalId).push(r);
  }
  for (const list of m.values()) list.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id);
  return m;
}

/**
 * Estado reproductivo según el último tacto y partos posteriores.
 * Devuelve { estado: 'Preñada' | 'Vacía' | 'Sin tacto', tacto, parto, partoEstimado, ultimoServicio }
 */
export function estadoRepro(recs = []) {
  const tactos = recs.filter((r) => r.tipo === 'Tacto');
  const partos = recs.filter((r) => r.tipo === 'Parto');
  const servicios = recs.filter((r) => r.tipo === 'Servicio');
  const tacto = tactos.at(-1);
  const parto = partos.at(-1);
  const ultimoServicio = servicios.at(-1);
  let estado = 'Sin tacto';
  let partoEstimado = null;
  if (tacto && !(parto && parto.fecha >= tacto.fecha)) {
    estado = tacto.resultado === 'Preñada' ? 'Preñada' : 'Vacía';
    if (estado === 'Preñada') {
      if (tacto.meses) partoEstimado = sumarMeses(tacto.fecha, 9 - Number(tacto.meses));
      else if (ultimoServicio && ultimoServicio.fecha <= tacto.fecha) partoEstimado = new Date(d(ultimoServicio.fecha).getTime() + 283 * DAY).toISOString().slice(0, 10);
    }
  }
  return { estado, tacto, parto, partoEstimado, ultimoServicio, partos: partos.length };
}

export const esHembraAdulta = (a) => HEMBRAS_ADULTAS.includes(a?.categoria);

export const reproColor = {
  'Preñada': 'bg-campo-900 text-white',
  'Vacía': 'bg-red-700 text-white',
  'Sin tacto': 'bg-neutral-300 text-neutral-900',
};

/** Peso actual y aumento diario de peso (kg/día) entre los dos últimos pesajes y en total. */
export function resumenPeso(pesajes = []) {
  if (!pesajes.length) return null;
  const ult = pesajes.at(-1);
  const prev = pesajes.at(-2);
  const primero = pesajes[0];
  const gdp = (a, b) => {
    const dias = diasEntre(a.fecha, b.fecha);
    return dias > 0 ? (b.peso - a.peso) / dias : null;
  };
  return {
    actual: ult.peso,
    fecha: ult.fecha,
    gdpUltimo: prev ? gdp(prev, ult) : null,
    gdpTotal: pesajes.length > 1 ? gdp(primero, ult) : null,
    diferencia: prev ? ult.peso - prev.peso : null,
  };
}

export const fmtKg = (n) => (n == null ? '—' : `${Number(n).toLocaleString('es-AR', { maximumFractionDigits: 1 })} kg`);
export const fmtGdp = (n) => (n == null ? '—' : `${n >= 0 ? '+' : ''}${n.toLocaleString('es-AR', { maximumFractionDigits: 2, minimumFractionDigits: 2 })} kg/día`);
