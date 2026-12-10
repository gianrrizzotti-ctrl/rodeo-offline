import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Save, User, Users } from 'lucide-react';
import { db, addEventos, TIPOS_EVENTO } from '../db';
import { goBack } from '../router';
import { Header, Field, Segmented } from '../components/ui';
import { AnimalPicker } from '../components/AnimalPicker';
import { useToast } from '../components/Toast';
import { today, fmtDate } from '../lib/format';

export default function EventForm({ query }) {
  const toast = useToast();
  const desdeFicha = query.animal ? Number(query.animal) : null;
  const [modo, setModo] = useState(desdeFicha ? 'individual' : 'lote');
  const [selected, setSelected] = useState(desdeFicha ? [desdeFicha] : []);
  const [f, setF] = useState({ fecha: today(), tipo: 'Vacuna', producto: '', dosis: '', notas: '' });
  const [saving, setSaving] = useState(false);

  const animals = useLiveQuery(() => db.animals.where('estado').equals('Activo').toArray(), []) || [];
  const historial = useLiveQuery(() => db.eventos.orderBy('fecha').reverse().limit(500).toArray(), []) || [];

  // Productos usados antes, con su última dosis y tipo, para autocompletar
  const productos = useMemo(() => {
    const m = new Map();
    historial.forEach((e) => { if (!m.has(e.producto)) m.set(e.producto, e); });
    return m;
  }, [historial]);

  useEffect(() => {
    if (modo === 'individual' && selected.length > 1) setSelected(selected.slice(0, 1));
  }, [modo]);

  const set = (k) => (e) => {
    const v = e.target.value;
    setF((p) => {
      const n = { ...p, [k]: v };
      if (k === 'producto' && productos.has(v)) {
        const prev = productos.get(v);
        n.tipo = prev.tipo; if (!p.dosis) n.dosis = prev.dosis;
      }
      return n;
    });
  };

  const seleccionados = animals.filter((a) => selected.includes(a.id));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const n = await addEventos({ ...f, animalIds: selected });
      toast(n === 1 ? `Registrado: ${f.producto} a ${seleccionados[0]?.caravana}` : `${f.producto} registrado a ${n} animales`);
      if (desdeFicha) goBack(`/animal/${desdeFicha}`);
      else { setSelected([]); setF((p) => ({ ...p, notas: '' })); window.scrollTo(0, 0); }
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Header title="Vacunar / Tratar" back={desdeFicha ? `/animal/${desdeFicha}` : undefined} />
      <form onSubmit={submit} className="space-y-5 p-4 pb-8">
        <div className="grid grid-cols-2 gap-2">
          {[['individual', 'Individual', User], ['lote', 'Por lote', Users]].map(([v, l, Icon]) => (
            <button key={v} type="button" onClick={() => setModo(v)}
              className={`flex min-h-16 items-center justify-center gap-2 rounded-xl border-2 border-neutral-900 text-lg font-black ${modo === v ? 'bg-yellow-300' : 'bg-white'}`}>
              <Icon size={26} /> {l}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha">
            <input type="date" className="input" value={f.fecha} onChange={set('fecha')} required />
          </Field>
          <Field label="Tipo">
            <select className="input" value={f.tipo} onChange={set('tipo')}>
              {TIPOS_EVENTO.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Producto / Vacuna *">
          <input className="input font-bold" value={f.producto} onChange={set('producto')} list="productos" placeholder="Ej: Aftosa, Ivermectina…" required autoComplete="off" />
          <datalist id="productos">{[...productos.keys()].map((p) => <option key={p} value={p} />)}</datalist>
        </Field>
        <Field label="Dosis">
          <input className="input" value={f.dosis} onChange={set('dosis')} placeholder="Ej: 2 ml subcutánea" />
        </Field>
        <Field label="Notas">
          <textarea className="input min-h-20 py-3" rows={2} value={f.notas} onChange={set('notas')} placeholder="Lote del producto, vencimiento, etc." />
        </Field>

        <div>
          <span className="label">{modo === 'lote' ? `Animales (${selected.length} seleccionados)` : 'Animal'}</span>
          {modo === 'lote' && seleccionados.length > 0 && (
            <p className="mb-2 rounded-xl bg-campo-50 p-3 text-base font-semibold">
              {seleccionados.map((a) => a.caravana).sort((x, y) => x.localeCompare(y, 'es', { numeric: true })).join(', ')}
            </p>
          )}
          {modo === 'individual' && seleccionados[0] && (
            <p className="mb-2 rounded-xl bg-yellow-200 p-3 text-xl font-black">Caravana {seleccionados[0].caravana}</p>
          )}
          <AnimalPicker animals={animals} selected={selected} onChange={setSelected} single={modo === 'individual'} />
        </div>

        <div className="sticky bottom-[84px] z-10 -mx-4 bg-white/95 px-4 py-3 backdrop-blur">
          <button type="submit" disabled={saving || !selected.length || !f.producto.trim()} className="btn-primary w-full min-h-16 text-xl">
            <Save size={26} />
            {selected.length > 1 ? `Registrar a ${selected.length} animales` : 'Registrar'}
          </button>
          <p className="mt-1 text-center text-sm text-neutral-700">{fmtDate(f.fecha)} · {f.tipo}</p>
        </div>
      </form>
    </>
  );
}
