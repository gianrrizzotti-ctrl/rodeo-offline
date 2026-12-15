import { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Undo2, Save } from 'lucide-react';
import { db, addRepro, addPesaje, deleteRepro, deletePesaje, normCaravana, HEMBRAS } from '../db';
import { goBack } from '../router';
import { Header, Field } from '../components/ui';
import { CaravanaInput } from '../components/CaravanaInput';
import { useToast } from '../components/Toast';
import { today, fmtDate } from '../lib/format';
import { porAnimal, estadoRepro, resumenPeso, fmtKg, fmtGdp, reproColor } from '../lib/repro';

/**
 * Carga rápida en la manga: caravana → resultado → siguiente.
 * modo = 'tacto' | 'pesaje'. Con ?animal=ID carga sólo ese animal y vuelve a la ficha.
 */
export default function Manga({ modo, query }) {
  const toast = useToast();
  const unico = query.animal ? Number(query.animal) : null;
  const inputRef = useRef();
  const pesoRef = useRef();
  const [fecha, setFecha] = useState(today());
  const [car, setCar] = useState('');
  const [meses, setMeses] = useState('');
  const [peso, setPeso] = useState('');
  const [hechos, setHechos] = useState([]);

  const data = useLiveQuery(async () => {
    const [animals, repro, pesajes] = await Promise.all([db.animals.where('estado').equals('Activo').toArray(), db.repro.toArray(), db.pesajes.toArray()]);
    return { animals, repro: porAnimal(repro), pesajes: porAnimal(pesajes) };
  }, []);

  const animal = useMemo(() => {
    if (!data) return null;
    if (unico) return data.animals.find((a) => a.id === unico) || null;
    const c = normCaravana(car);
    return c ? data.animals.find((a) => a.caravana === c) || null : null;
  }, [data, car, unico]);

  const esTacto = modo === 'tacto';
  const titulo = esTacto ? 'Tacto' : 'Pesaje';
  const info = animal && (esTacto ? estadoRepro(data.repro.get(animal.id)) : resumenPeso(data.pesajes.get(animal.id)));

  function siguiente() {
    if (unico) return goBack(`/animal/${unico}`);
    setCar(''); setMeses(''); setPeso('');
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  async function guardarTacto(resultado) {
    if (!animal) return toast('Elegí una caravana existente', 'error');
    if (!HEMBRAS.includes(animal.categoria)) return toast(`${animal.caravana} no es hembra`, 'error');
    const id = await addRepro({ animalId: animal.id, fecha, tipo: 'Tacto', resultado, meses: resultado === 'Preñada' && meses ? Number(meses) : null });
    setHechos((h) => [{ id, caravana: animal.caravana, texto: resultado + (resultado === 'Preñada' && meses ? ` · ${meses} m` : ''), ok: resultado === 'Preñada' }, ...h]);
    toast(`${animal.caravana}: ${resultado}`);
    siguiente();
  }

  async function guardarPeso(e) {
    e?.preventDefault();
    if (!animal) return toast('Elegí una caravana existente', 'error');
    try {
      const prev = resumenPeso(data.pesajes.get(animal.id));
      const kg = Number(String(peso).replace(',', '.'));
      const id = await addPesaje({ animalId: animal.id, fecha, peso });
      const dif = prev ? ` (${kg - prev.actual >= 0 ? '+' : ''}${Math.round((kg - prev.actual) * 10) / 10} kg)` : '';
      setHechos((h) => [{ id, caravana: animal.caravana, texto: fmtKg(kg) + dif, ok: true }, ...h]);
      toast(`${animal.caravana}: ${fmtKg(kg)}`);
      siguiente();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function deshacer(item) {
    await (esTacto ? deleteRepro(item.id) : deletePesaje(item.id));
    setHechos((h) => h.filter((x) => x !== item));
    toast(`Se borró ${item.caravana}`);
  }

  const pesaron = hechos.filter((h) => h.ok).length;

  return (
    <>
      <Header title={unico && animal ? `${titulo} · ${animal.caravana}` : titulo} back={unico ? `/animal/${unico}` : '/cargar'} />
      <div className="space-y-4 p-4 pb-8">
        <Field label="Fecha">
          <input type="date" className="input" value={fecha} max={today()} onChange={(e) => setFecha(e.target.value)} />
        </Field>

        {!unico && (
          <Field label="Caravana">
            <CaravanaInput
              value={car} onChange={setCar} strict inputRef={inputRef} autoFocus
              inputClass="min-h-16 text-3xl font-black" placeholder="N°"
              categorias={esTacto ? HEMBRAS : undefined}
              onEnter={() => (esTacto ? null : pesoRef.current?.focus())}
            />
          </Field>
        )}

        {/* Siempre ocupa el mismo lugar para que los botones no se muevan */}
        <div className="flex min-h-14 items-center rounded-xl bg-neutral-100 px-3 py-2 text-base">
          {!animal ? <span className="text-neutral-600">{unico ? '' : 'Escribí la caravana'}</span> : !info ? <span>Primer {esTacto ? 'tacto' : 'pesaje'} de {animal.caravana}</span> : esTacto ? (
              <span>Estado actual: <span className={`rounded-md px-2 py-0.5 font-bold ${reproColor[info.estado]}`}>{info.estado}</span>
                {info.tacto && <> · último tacto {fmtDate(info.tacto.fecha)}</>}</span>
            ) : (
              <span>Último peso: <b>{fmtKg(info.actual)}</b> el {fmtDate(info.fecha)}{info.gdpTotal != null && <> · {fmtGdp(info.gdpTotal)}</>}</span>
            )}
        </div>

        {esTacto ? (
          <>
            <div>
              <span className="label">Meses de preñez (opcional)</span>
              <div className="grid grid-cols-9 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((m) => (
                  <button key={m} type="button" onClick={() => setMeses(meses === String(m) ? '' : String(m))}
                    className={`min-h-12 rounded-lg border-2 border-neutral-900 text-lg font-black ${meses === String(m) ? 'bg-yellow-300' : 'bg-white'}`}>{m}</button>
                ))}
              </div>
              <p className="mt-1 text-sm text-neutral-700">Con los meses calcula la fecha estimada de parto.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button disabled={!animal} onClick={() => guardarTacto('Preñada')} className="btn min-h-24 bg-campo-900 text-2xl text-white">PREÑADA</button>
              <button disabled={!animal} onClick={() => guardarTacto('Vacía')} className="btn min-h-24 bg-red-700 text-2xl text-white">VACÍA</button>
            </div>
          </>
        ) : (
          <form onSubmit={guardarPeso} className="space-y-3">
            <Field label="Peso (kg)">
              <input ref={pesoRef} className="input min-h-16 text-3xl font-black" inputMode="decimal" enterKeyHint="done"
                value={peso} onChange={(e) => setPeso(e.target.value)} placeholder="0" autoFocus={!!unico} />
            </Field>
            <button type="submit" disabled={!animal || !peso} className="btn-primary min-h-16 w-full text-xl"><Save size={26} /> Guardar peso</button>
          </form>
        )}

        {hechos.length > 0 && (
          <section className="rounded-2xl border-2 border-neutral-900">
            <div className="border-b-2 border-neutral-900 px-3 py-2 font-black">
              Cargados ahora: {hechos.length}{esTacto ? ` · ${pesaron} preñadas (${Math.round((pesaron / hechos.length) * 100)}%)` : ''}
            </div>
            <ul className="divide-y divide-neutral-300">
              {hechos.map((h) => (
                <li key={h.id} className="flex min-h-14 items-center gap-3 px-3">
                  <span className="text-lg font-black">{h.caravana}</span>
                  <span className={`flex-1 text-base font-semibold ${h.ok ? 'text-campo-800' : 'text-red-700'}`}>{h.texto}</span>
                  <button onClick={() => deshacer(h)} className="flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-bold text-neutral-700 active:bg-neutral-200">
                    <Undo2 size={20} /> Deshacer
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
