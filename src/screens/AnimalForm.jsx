import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { db, saveAnimal, CATEGORIAS, ESTADOS } from '../db';
import { navigate, goBack } from '../router';
import { Header, Field, Segmented } from '../components/ui';
import { CaravanaInput } from '../components/CaravanaInput';
import { useToast } from '../components/Toast';
import { today } from '../lib/format';

const VACIO = { caravana: '', nombre: '', categoria: '', raza: '', nacimiento: '', madre: '', padre: '', observaciones: '', estado: 'Activo', fechaBaja: '' };

export default function AnimalForm({ id, query }) {
  const toast = useToast();
  const [f, setF] = useState(null);
  const [razas, setRazas] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (id) {
        const a = await db.animals.get(id);
        setF(a ? { ...VACIO, ...a } : VACIO);
      } else {
        setF({ ...VACIO, caravana: query.caravana || '', madre: query.madre || '' });
      }
      const all = await db.animals.toArray();
      setRazas([...new Set(all.map((a) => a.raza).filter(Boolean))].sort());
    })();
  }, [id]);

  if (!f) return <Header title="Cargando…" back="/" />;
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const newId = await saveAnimal(f, id);
      toast(id ? 'Cambios guardados' : `Caravana ${f.caravana.trim().toUpperCase()} cargada`);
      if (id) goBack(`/animal/${id}`);
      else navigate(`/animal/${newId}`, { replace: true });
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Header title={id ? `Editar ${f.caravana}` : 'Nuevo animal'} back={id ? `/animal/${id}` : '/'} />
      <form onSubmit={submit} className="space-y-5 p-4 pb-8">
        <Field label="N° de caravana *">
          <input className="input text-2xl font-black uppercase" value={f.caravana} onChange={set('caravana')} required autoFocus={!id} autoComplete="off" />
        </Field>
        <Field label="Nombre / Apodo">
          <input className="input" value={f.nombre} onChange={set('nombre')} placeholder="Opcional" />
        </Field>
        <div>
          <span className="label">Categoría</span>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIAS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => set('categoria')(f.categoria === c ? '' : c)}
                className={`min-h-14 rounded-xl border-2 border-neutral-900 text-base font-bold ${f.categoria === c ? 'bg-campo-900 text-white' : 'bg-white'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <Field label="Raza">
          <input className="input" value={f.raza} onChange={set('raza')} list="razas" placeholder="Ej: Angus, Hereford, Braford…" />
          <datalist id="razas">{razas.map((r) => <option key={r} value={r} />)}</datalist>
        </Field>
        <Field label="Fecha de nacimiento">
          <input type="date" className="input" value={f.nacimiento} max={today()} onChange={set('nacimiento')} />
        </Field>
        <Field label="Caravana de la madre">
          <CaravanaInput value={f.madre} onChange={set('madre')} categorias={['Vaca', 'Vaquillona']} exclude={f.caravana.toUpperCase()} placeholder="Buscar o escribir" />
        </Field>
        <Field label="Padre">
          <CaravanaInput value={f.padre} onChange={set('padre')} categorias={['Toro']} exclude={f.caravana.toUpperCase()} placeholder="Caravana, nombre o pajuela" />
        </Field>
        <Field label="Observaciones">
          <textarea className="input min-h-28 py-3" value={f.observaciones} onChange={set('observaciones')} rows={3} />
        </Field>
        {id && (
          <div className="space-y-3 rounded-2xl border-2 border-neutral-900 p-3">
            <span className="label">Estado</span>
            <Segmented value={f.estado} onChange={(v) => setF((p) => ({ ...p, estado: v, fechaBaja: v === 'Activo' ? '' : p.fechaBaja || today() }))} options={ESTADOS.map((e) => ({ value: e, label: e }))} />
            {f.estado !== 'Activo' && (
              <Field label={f.estado === 'Vendido' ? 'Fecha de venta' : 'Fecha de muerte'}>
                <input type="date" className="input" value={f.fechaBaja} onChange={set('fechaBaja')} />
              </Field>
            )}
          </div>
        )}
        <button type="submit" disabled={saving} className="btn-primary w-full min-h-16 text-xl">
          <Save size={26} /> Guardar
        </button>
      </form>
    </>
  );
}
