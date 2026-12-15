import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Save } from 'lucide-react';
import { db, addRepro, addParto, normCaravana, HEMBRAS } from '../db';
import { goBack, navigate } from '../router';
import { Header, Field, Segmented } from '../components/ui';
import { CaravanaInput } from '../components/CaravanaInput';
import { useToast } from '../components/Toast';
import { today } from '../lib/format';
import { estadoRepro } from '../lib/repro';

/** Formulario de Servicio o Parto. tipo = 'servicio' | 'parto'. */
export default function ReproForm({ tipo, query }) {
  const toast = useToast();
  const fijo = query.animal ? Number(query.animal) : null;
  const [car, setCar] = useState('');
  const [f, setF] = useState({ fecha: today(), metodo: 'Toro', toro: '', sexo: 'Hembra', cria: '', padre: '', pesoNacer: '', dificil: false, muerta: false, notas: '' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v?.target ? (v.target.type === 'checkbox' ? v.target.checked : v.target.value) : v }));

  const animals = useLiveQuery(() => db.animals.where('estado').equals('Activo').toArray(), []) || [];
  const madre = useMemo(() => (fijo ? animals.find((a) => a.id === fijo) : animals.find((a) => a.caravana === normCaravana(car))), [animals, car, fijo]);
  const recs = useLiveQuery(() => (madre ? db.repro.where('animalId').equals(madre.id).sortBy('fecha') : []), [madre?.id]);

  // En el parto, propone como padre el toro del último servicio
  useEffect(() => {
    if (tipo !== 'parto' || !recs) return;
    const serv = estadoRepro(recs).ultimoServicio;
    if (serv?.toro) setF((p) => (p.padre ? p : { ...p, padre: serv.toro }));
  }, [recs, tipo]);

  const esParto = tipo === 'parto';

  async function submit(e) {
    e.preventDefault();
    if (!madre) return toast('Elegí una hembra existente', 'error');
    if (!HEMBRAS.includes(madre.categoria)) return toast(`${madre.caravana} no es hembra`, 'error');
    setSaving(true);
    try {
      if (esParto) {
        if (f.cria && (await db.animals.where('caravana').equals(normCaravana(f.cria)).count())) throw new Error(`Ya existe la caravana ${normCaravana(f.cria)}.`);
        const { criaId } = await addParto({ madreId: madre.id, fecha: f.fecha, sexo: f.sexo, criaCaravana: f.cria, padre: f.padre, pesoNacer: f.pesoNacer, dificil: f.dificil, muerta: f.muerta, notas: f.notas });
        toast(criaId ? `Parto cargado y cría ${normCaravana(f.cria)} dada de alta` : `Parto de ${madre.caravana} cargado`);
      } else {
        if (!f.toro.trim()) throw new Error(f.metodo === 'Toro' ? 'Indicá el toro.' : 'Indicá la pajuela / toro.');
        await addRepro({ animalId: madre.id, fecha: f.fecha, tipo: 'Servicio', metodo: f.metodo, toro: normCaravana(f.toro), notas: f.notas });
        toast(`Servicio de ${madre.caravana} cargado`);
      }
      if (fijo) goBack(`/animal/${fijo}`); else navigate(`/animal/${madre.id}`, { replace: true });
    } catch (err) {
      toast(err.message, 'error');
    } finally { setSaving(false); }
  }

  return (
    <>
      <Header title={`${esParto ? 'Parto' : 'Servicio'}${madre && fijo ? ` · ${madre.caravana}` : ''}`} back={fijo ? `/animal/${fijo}` : '/cargar'} />
      <form onSubmit={submit} className="space-y-5 p-4 pb-8">
        {!fijo && (
          <Field label={esParto ? 'Caravana de la madre' : 'Caravana de la hembra'}>
            <CaravanaInput value={car} onChange={setCar} strict categorias={['Vaca', 'Vaquillona']} inputClass="text-2xl font-black" autoFocus placeholder="N°" />
          </Field>
        )}
        <Field label="Fecha">
          <input type="date" className="input" value={f.fecha} max={today()} onChange={set('fecha')} required />
        </Field>

        {esParto ? (
          <>
            <div>
              <span className="label">Sexo de la cría</span>
              <Segmented value={f.sexo} onChange={set('sexo')} options={[{ value: 'Hembra', label: 'Hembra' }, { value: 'Macho', label: 'Macho' }]} />
            </div>
            <label className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-neutral-900 px-4 text-lg font-bold">
              <input type="checkbox" className="h-7 w-7 accent-red-700" checked={f.muerta} onChange={set('muerta')} /> Nació muerta
            </label>
            {!f.muerta && (
              <Field label="Caravana de la cría" hint="Si la ponés, se da de alta como Ternero/a con su madre y padre.">
                <input className="input text-xl font-black uppercase" value={f.cria} onChange={set('cria')} placeholder="Opcional" autoComplete="off" />
              </Field>
            )}
            <Field label="Padre">
              <CaravanaInput value={f.padre} onChange={set('padre')} categorias={['Toro']} placeholder="Toro o pajuela" />
            </Field>
            <Field label="Peso al nacer (kg)">
              <input className="input" inputMode="decimal" value={f.pesoNacer} onChange={set('pesoNacer')} placeholder="Opcional" />
            </Field>
            <label className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-neutral-900 px-4 text-lg font-bold">
              <input type="checkbox" className="h-7 w-7 accent-campo-900" checked={f.dificil} onChange={set('dificil')} /> Parto difícil (asistido)
            </label>
          </>
        ) : (
          <>
            <div>
              <span className="label">Método</span>
              <Segmented value={f.metodo} onChange={set('metodo')} options={[{ value: 'Toro', label: 'Toro (natural)' }, { value: 'IA', label: 'Inseminación' }]} />
            </div>
            <Field label={f.metodo === 'Toro' ? 'Toro' : 'Pajuela / toro'}>
              <CaravanaInput value={f.toro} onChange={set('toro')} categorias={['Toro']} placeholder={f.metodo === 'Toro' ? 'Caravana del toro' : 'Nombre de la pajuela'} />
            </Field>
          </>
        )}

        <Field label="Notas">
          <textarea className="input min-h-20 py-3" rows={2} value={f.notas} onChange={set('notas')} />
        </Field>
        <button type="submit" disabled={saving || !madre} className="btn-primary min-h-16 w-full text-xl"><Save size={26} /> Guardar</button>
      </form>
    </>
  );
}
