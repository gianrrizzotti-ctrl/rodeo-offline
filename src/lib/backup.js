import { db } from '../db';

const APP_ID = 'rodeo-ganaderia';
const FORMAT_VERSION = 2; // v1 no tenía repro ni pesajes: se importan igual

function download(filename, content, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');

export async function exportJSON() {
  const [animals, eventos, repro, pesajes] = await Promise.all([db.animals.toArray(), db.eventos.toArray(), db.repro.toArray(), db.pesajes.toArray()]);
  const data = { app: APP_ID, version: FORMAT_VERSION, exportedAt: new Date().toISOString(), animals, eventos, repro, pesajes };
  download(`rodeo-backup-${stamp()}.json`, JSON.stringify(data, null, 2), 'application/json');
  localStorage.setItem('lastBackup', data.exportedAt);
  return { animals: animals.length, eventos: eventos.length };
}

export async function importJSON(file) {
  const text = await file.text();
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('El archivo no es un JSON válido.'); }
  if (data?.app !== APP_ID || !Array.isArray(data.animals) || !Array.isArray(data.eventos)) {
    throw new Error('El archivo no es una copia de seguridad de esta app.');
  }
  await db.transaction('rw', [db.animals, db.eventos, db.repro, db.pesajes], async () => {
    await Promise.all([db.animals.clear(), db.eventos.clear(), db.repro.clear(), db.pesajes.clear()]);
    await db.animals.bulkAdd(data.animals);
    await db.eventos.bulkAdd(data.eventos);
    await db.repro.bulkAdd(data.repro || []);
    await db.pesajes.bulkAdd(data.pesajes || []);
  });
  return { animals: data.animals.length, eventos: data.eventos.length };
}

// CSV con ";" y BOM UTF-8: Excel en español lo abre directo con columnas y acentos correctos.
function toCSV(headers, rows) {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))];
  return '﻿' + lines.join('\r\n');
}

export async function exportAnimalsCSV() {
  const animals = await db.animals.orderBy('caravana').toArray();
  const csv = toCSV(
    ['Caravana', 'Nombre', 'Categoría', 'Raza', 'Nacimiento', 'Madre', 'Padre', 'Estado', 'Fecha baja', 'Observaciones'],
    animals.map((a) => [a.caravana, a.nombre, a.categoria, a.raza, a.nacimiento, a.madre, a.padre, a.estado, a.fechaBaja, a.observaciones]),
  );
  download(`rodeo-animales-${stamp()}.csv`, csv, 'text/csv;charset=utf-8');
  return animals.length;
}

export async function exportEventosCSV() {
  const [eventos, animals] = await Promise.all([db.eventos.orderBy('fecha').toArray(), db.animals.toArray()]);
  const byId = new Map(animals.map((a) => [a.id, a]));
  const csv = toCSV(
    ['Fecha', 'Caravana', 'Tipo', 'Producto', 'Dosis', 'Notas', 'Lote'],
    eventos.map((e) => [e.fecha, byId.get(e.animalId)?.caravana ?? '(eliminado)', e.tipo, e.producto, e.dosis, e.notas, e.loteId ? 'Sí' : '']),
  );
  download(`rodeo-sanidad-${stamp()}.csv`, csv, 'text/csv;charset=utf-8');
  return eventos.length;
}

export async function exportReproCSV() {
  const [repro, animals] = await Promise.all([db.repro.orderBy('fecha').toArray(), db.animals.toArray()]);
  const byId = new Map(animals.map((a) => [a.id, a]));
  const csv = toCSV(
    ['Fecha', 'Caravana', 'Tipo', 'Resultado', 'Meses', 'Método', 'Toro / Padre', 'Sexo cría', 'Caravana cría', 'Peso al nacer', 'Parto difícil', 'Nació muerta', 'Notas'],
    repro.map((r) => [r.fecha, byId.get(r.animalId)?.caravana ?? '(eliminado)', r.tipo, r.resultado, r.meses, r.metodo, r.toro || r.padre, r.sexo,
      r.criaCaravana, r.pesoNacer, r.tipo === 'Parto' ? (r.dificil ? 'Sí' : 'No') : '', r.tipo === 'Parto' ? (r.muerta ? 'Sí' : 'No') : '', r.notas]),
  );
  download(`rodeo-reproduccion-${stamp()}.csv`, csv, 'text/csv;charset=utf-8');
  return repro.length;
}

export async function exportPesajesCSV() {
  const [pesajes, animals] = await Promise.all([db.pesajes.orderBy('fecha').toArray(), db.animals.toArray()]);
  const byId = new Map(animals.map((a) => [a.id, a]));
  const csv = toCSV(
    ['Fecha', 'Caravana', 'Categoría', 'Peso (kg)', 'Notas'],
    pesajes.map((p) => [p.fecha, byId.get(p.animalId)?.caravana ?? '(eliminado)', byId.get(p.animalId)?.categoria, String(p.peso).replace('.', ','), p.notas]),
  );
  download(`rodeo-pesajes-${stamp()}.csv`, csv, 'text/csv;charset=utf-8');
  return pesajes.length;
}
