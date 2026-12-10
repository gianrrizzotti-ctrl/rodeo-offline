import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ClipboardList, Filter, X } from 'lucide-react';
import { db } from '../db';
import { navigate } from '../router';
import { Header, Empty, Field } from '../components/ui';
import { fmtDate } from '../lib/format';

export default function EventHistory() {
  const [producto, setProducto] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [caravana, setCaravana] = useState('');

  const data = useLiveQuery(async () => {
    const [eventos, animals] = await Promise.all([db.eventos.toArray(), db.animals.toArray()]);
    return { eventos, byId: new Map(animals.map((a) => [a.id, a])) };
  }, []);

  const productos = useMemo(() => [...new Set(data?.eventos.map((e) => e.producto))].sort((a, b) => a.localeCompare(b, 'es')), [data]);

  // Agrupa por jornada (fecha + producto + lote) para que una aplicación por lote se vea como un solo bloque
  const grupos = useMemo(() => {
    if (!data) return [];
    const t = caravana.trim().toUpperCase();
    const filtrados = data.eventos.filter((e) =>
      (!producto || e.producto === producto) &&
      (!desde || e.fecha >= desde) &&
      (!hasta || e.fecha <= hasta) &&
      (!t || data.byId.get(e.animalId)?.caravana.includes(t)));
    const m = new Map();
    for (const e of filtrados) {
      const k = e.loteId || `${e.fecha}|${e.producto}|${e.tipo}|${e.dosis}`;
      if (!m.has(k)) m.set(k, { ...e, key: k, animales: [] });
      m.get(k).animales.push(data.byId.get(e.animalId) || { id: e.animalId, caravana: '(eliminado)' });
    }
    return [...m.values()].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  }, [data, producto, desde, hasta, caravana]);

  const total = grupos.reduce((s, g) => s + g.animales.length, 0);
  const hayFiltro = producto || desde || hasta || caravana;

  return (
    <>
      <Header title="Historial sanitario" />
      <div className="space-y-3 border-b-2 border-neutral-900 bg-neutral-50 p-3">
        <div className="flex items-center gap-2 font-bold"><Filter size={20} /> Filtros</div>
        <Field label="Producto / Vacuna">
          <select className="input" value={producto} onChange={(e) => setProducto(e.target.value)}>
            <option value="">Todos</option>
            {productos.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Desde"><input type="date" className="input" value={desde} onChange={(e) => setDesde(e.target.value)} /></Field>
          <Field label="Hasta"><input type="date" className="input" value={hasta} onChange={(e) => setHasta(e.target.value)} /></Field>
        </div>
        <Field label="Caravana">
          <input className="input uppercase" value={caravana} onChange={(e) => setCaravana(e.target.value)} placeholder="Opcional" />
        </Field>
        {hayFiltro && (
          <button className="btn-secondary w-full" onClick={() => { setProducto(''); setDesde(''); setHasta(''); setCaravana(''); }}>
            <X size={22} /> Quitar filtros
          </button>
        )}
      </div>

      {data && data.eventos.length === 0 ? (
        <Empty icon={ClipboardList} title="Sin registros todavía">Cargá una vacuna desde la pestaña <b>Vacunar</b>.</Empty>
      ) : (
        <div className="space-y-3 p-3 pb-8">
          <p className="font-bold text-neutral-800">{grupos.length} {grupos.length === 1 ? "aplicación" : "aplicaciones"} · {total} {total === 1 ? "animal" : "animales"}</p>
          {grupos.map((g) => (
            <article key={g.key} className="card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-neutral-700">{fmtDate(g.fecha)} · {g.tipo}</div>
                  <div className="text-xl font-black">{g.producto}</div>
                  {g.dosis && <div>Dosis: {g.dosis}</div>}
                  {g.notas && <div className="text-neutral-700">{g.notas}</div>}
                </div>
                <span className="rounded-lg bg-campo-900 px-3 py-1 text-lg font-black text-white">{g.animales.length}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {g.animales.sort((a, b) => a.caravana.localeCompare(b.caravana, 'es', { numeric: true })).map((a, i) => (
                  <button key={a.id + '-' + i} onClick={() => a.estado && navigate(`/animal/${a.id}`)} className="min-h-11 rounded-lg border-2 border-neutral-900 px-3 text-base font-bold active:bg-yellow-200">
                    {a.caravana}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
