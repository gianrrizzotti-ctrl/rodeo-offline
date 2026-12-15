import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, Syringe, Baby, Trash2, Users, CalendarDays, Plus, Scale, HeartPulse, Heart } from 'lucide-react';
import { db, setEstado, deleteEvento, deleteRepro, deletePesaje, HEMBRAS } from '../db';
import { navigate } from '../router';
import { Header, EstadoBadge, Empty } from '../components/ui';
import { useToast } from '../components/Toast';
import { fmtDate, edad, today } from '../lib/format';
import { estadoRepro, resumenPeso, reproColor, fmtKg, fmtGdp, diasEntre } from '../lib/repro';

function Pariente({ rol, caravana, animal }) {
  if (!caravana) return (
    <div className="rounded-xl border-2 border-dashed border-neutral-400 p-3">
      <div className="text-sm font-bold text-neutral-600">{rol}</div>
      <div className="text-lg text-neutral-500">Sin dato</div>
    </div>
  );
  const Tag = animal ? 'button' : 'div';
  return (
    <Tag
      onClick={animal ? () => navigate(`/animal/${animal.id}`) : undefined}
      className={`rounded-xl border-2 p-3 text-left ${animal ? 'border-neutral-900 bg-campo-50 active:bg-yellow-100' : 'border-neutral-400'}`}
    >
      <div className="text-sm font-bold text-neutral-700">{rol}</div>
      <div className="text-xl font-black">{caravana}</div>
      <div className="truncate text-sm text-neutral-700">{animal ? [animal.nombre, animal.categoria].filter(Boolean).join(' · ') || 'Ver ficha' : 'No registrado'}</div>
    </Tag>
  );
}

export default function AnimalDetail({ id }) {
  const toast = useToast();
  const [baja, setBaja] = useState(null);
  const data = useLiveQuery(async () => {
    const a = await db.animals.get(id);
    if (!a) return { a: null };
    const [madre, padre, hijosM, hijosP, eventos, repro, pesajes] = await Promise.all([
      a.madre ? db.animals.where('caravana').equals(a.madre).first() : null,
      a.padre ? db.animals.where('caravana').equals(a.padre).first() : null,
      db.animals.where('madre').equals(a.caravana).toArray(),
      db.animals.where('padre').equals(a.caravana).toArray(),
      db.eventos.where('animalId').equals(id).toArray(),
      db.repro.where('animalId').equals(id).toArray(),
      db.pesajes.where('animalId').equals(id).toArray(),
    ]);
    const asc = (x, y) => x.fecha.localeCompare(y.fecha) || x.id - y.id;
    repro.sort(asc); pesajes.sort(asc);
    const hijos = [...new Map([...hijosM, ...hijosP].map((h) => [h.id, h])).values()].sort((x, y) => (y.nacimiento || '').localeCompare(x.nacimiento || ''));
    eventos.sort((x, y) => y.fecha.localeCompare(x.fecha) || y.id - x.id);
    return { a, madre, padre, hijos, eventos, repro, pesajes };
  }, [id]);

  if (!data) return <Header title="Cargando…" back="/" />;
  const { a, madre, padre, hijos, eventos, repro, pesajes } = data;
  if (!a) return (<><Header title="No encontrado" back="/" /><Empty title="El animal no existe" /></>);

  const esHembra = HEMBRAS.includes(a.categoria);
  const esAdulta = ['Vaca', 'Vaquillona'].includes(a.categoria);
  const rep = estadoRepro(repro);
  const peso = resumenPeso(pesajes);
  const borrar = async (texto, fn) => { if (confirm(`¿Borrar ${texto}?`)) { await fn(); toast('Registro borrado'); } };

  async function confirmarBaja() {
    await setEstado(id, baja.estado, baja.fecha);
    toast(`${a.caravana} marcado como ${baja.estado}`);
    setBaja(null);
  }

  const datos = [
    ['Categoría', a.categoria], ['Raza', a.raza],
    ['Nacimiento', a.nacimiento && `${fmtDate(a.nacimiento)}`], ['Edad', edad(a.nacimiento)],
    ['Peso actual', peso && fmtKg(peso.actual)], ['Aumento diario', peso?.gdpTotal != null && fmtGdp(peso.gdpTotal)],
    (esAdulta || repro.length > 0) && ['Reproducción', <span className={`rounded-md px-2 py-0.5 text-base font-bold ${reproColor[rep.estado]}`}>{rep.estado}</span>],
    rep.partoEstimado && ['Parto estimado', fmtDate(rep.partoEstimado)],
    a.estado !== 'Activo' && [a.estado === 'Vendido' ? 'Fecha venta' : 'Fecha muerte', fmtDate(a.fechaBaja)],
  ].filter(Boolean);

  return (
    <>
      <Header
        title={a.caravana}
        back="/"
        right={
          <button onClick={() => navigate(`/animal/${id}/editar`)} className="flex h-12 items-center gap-1 rounded-xl bg-white/15 px-3 font-bold active:bg-white/30">
            <Pencil size={22} /> Editar
          </button>
        }
      />
      <div className="space-y-5 p-4 pb-8">
        {/* Datos básicos */}
        <section className="card">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <div className="text-4xl font-black leading-none">{a.caravana}</div>
              {a.nombre && <div className="mt-1 text-xl font-semibold">{a.nombre}</div>}
            </div>
            <EstadoBadge estado={a.estado} />
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            {datos.map(([k, v]) => (
              <div key={k}>
                <dt className="text-sm font-bold text-neutral-600">{k}</dt>
                <dd className="text-lg font-semibold">{v || '—'}</dd>
              </div>
            ))}
          </dl>
          {a.observaciones && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-yellow-100 p-3 text-base">{a.observaciones}</p>}
        </section>

        {a.estado === 'Activo' && (
          <div className="grid grid-cols-2 gap-3">
            <button className="btn-primary" onClick={() => navigate(`/vacunar?animal=${id}`)}><Syringe size={24} /> Vacunar</button>
            <button className="btn-primary" onClick={() => navigate(`/manga/pesaje?animal=${id}`)}><Scale size={24} /> Pesar</button>
            {esHembra && <button className="btn-secondary" onClick={() => navigate(`/manga/tacto?animal=${id}`)}><HeartPulse size={24} /> Tacto</button>}
            {esHembra && <button className="btn-secondary" onClick={() => navigate(`/servicio?animal=${id}`)}><Heart size={24} /> Servicio</button>}
            {esHembra && <button className="btn-secondary col-span-2" onClick={() => navigate(`/parto?animal=${id}`)}><Baby size={24} /> Parto</button>}
          </div>
        )}

        {/* Reproducción */}
        {(esHembra || repro.length > 0) && (
          <section>
            <h2 className="mb-2 flex items-center gap-2 text-xl font-black"><HeartPulse size={24} /> Reproducción</h2>
            {rep.partos > 0 && <p className="mb-2 text-base font-semibold">{rep.partos} {rep.partos === 1 ? 'parto registrado' : 'partos registrados'}</p>}
            {repro.length ? (
              <ul className="space-y-2">
                {[...repro].reverse().map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-2 rounded-xl border-2 border-neutral-900 p-3">
                    <div>
                      <div className="text-sm font-bold text-neutral-700">{fmtDate(r.fecha)} · {r.tipo}</div>
                      {r.tipo === 'Tacto' && <div className={`text-lg font-black ${r.resultado === 'Preñada' ? 'text-campo-800' : 'text-red-700'}`}>{r.resultado}{r.meses ? ` · ${r.meses} meses` : ''}</div>}
                      {r.tipo === 'Servicio' && <div className="text-lg font-black">{r.metodo === 'IA' ? 'Inseminación' : 'Toro'}: {r.toro}</div>}
                      {r.tipo === 'Parto' && (
                        <div className="text-lg font-black">
                          {r.muerta ? 'Nació muerta' : r.criaId ? <button className="underline" onClick={() => navigate(`/animal/${r.criaId}`)}>{r.criaCaravana}</button> : 'Cría sin caravana'}
                          <span className="font-semibold"> · {r.sexo}{r.pesoNacer ? ` · ${fmtKg(r.pesoNacer)}` : ''}{r.dificil ? ' · difícil' : ''}</span>
                        </div>
                      )}
                      {r.notas && <div className="text-base text-neutral-700">{r.notas}</div>}
                    </div>
                    <button onClick={() => borrar(`el ${r.tipo.toLowerCase()} del ${fmtDate(r.fecha)}`, () => deleteRepro(r.id))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-700 active:bg-red-100" aria-label="Borrar"><Trash2 size={22} /></button>
                  </li>
                ))}
              </ul>
            ) : <p className="rounded-xl border-2 border-dashed border-neutral-400 p-4 text-neutral-600">Sin servicios, tactos ni partos.</p>}
          </section>
        )}

        {/* Peso */}
        <section>
          <h2 className="mb-2 flex items-center gap-2 text-xl font-black"><Scale size={24} /> Pesajes</h2>
          {pesajes.length ? (
            <div className="overflow-hidden rounded-xl border-2 border-neutral-900">
              <table className="w-full text-left text-base">
                <thead className="bg-neutral-100 text-sm"><tr><th className="px-3 py-2">Fecha</th><th className="px-2 py-2">Peso</th><th className="px-2 py-2">Aumento diario</th><th /></tr></thead>
                <tbody className="divide-y divide-neutral-300">
                  {[...pesajes].reverse().map((p, i, arr) => {
                    const prev = arr[i + 1];
                    const dias = prev ? diasEntre(prev.fecha, p.fecha) : 0;
                    const gdp = prev && dias > 0 ? (p.peso - prev.peso) / dias : null;
                    return (
                      <tr key={p.id}>
                        <td className="px-3 py-2">{fmtDate(p.fecha)}</td>
                        <td className="px-2 py-2 font-black">{fmtKg(p.peso)}</td>
                        <td className={`px-2 py-2 font-semibold ${gdp != null && gdp < 0 ? 'text-red-700' : ''}`}>{gdp != null ? fmtGdp(gdp) : '—'}</td>
                        <td className="w-11"><button onClick={() => borrar(`el pesaje del ${fmtDate(p.fecha)}`, () => deletePesaje(p.id))} className="flex h-11 w-11 items-center justify-center text-red-700" aria-label="Borrar"><Trash2 size={20} /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="rounded-xl border-2 border-dashed border-neutral-400 p-4 text-neutral-600">Sin pesajes.</p>}
        </section>

        {/* Genealogía */}
        <section>
          <h2 className="mb-2 flex items-center gap-2 text-xl font-black"><Users size={24} /> Genealogía</h2>
          <div className="grid grid-cols-2 gap-3">
            <Pariente rol="Madre" caravana={a.madre} animal={madre} />
            <Pariente rol="Padre" caravana={a.padre} animal={padre} />
          </div>
          <div className="mt-3 rounded-xl border-2 border-neutral-900">
            <div className="border-b-2 border-neutral-900 px-3 py-2 font-bold">Hijos registrados ({hijos.length})</div>
            {hijos.length ? (
              <ul className="divide-y divide-neutral-300">
                {hijos.map((h) => (
                  <li key={h.id}>
                    <button onClick={() => navigate(`/animal/${h.id}`)} className="flex min-h-14 w-full items-center justify-between gap-2 px-3 text-left active:bg-yellow-100">
                      <span className="text-lg font-black">{h.caravana}</span>
                      <span className="truncate text-base text-neutral-700">{[h.categoria, h.nacimiento && fmtDate(h.nacimiento), h.estado !== 'Activo' && h.estado].filter(Boolean).join(' · ')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="px-3 py-3 text-neutral-600">Sin hijos registrados</p>}
          </div>
        </section>

        {/* Historial sanitario */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-black"><CalendarDays size={24} /> Historial sanitario</h2>
            <button onClick={() => navigate(`/vacunar?animal=${id}`)} className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-neutral-900" aria-label="Agregar evento"><Plus size={24} /></button>
          </div>
          {eventos.length ? (
            <ol className="relative ml-3 border-l-4 border-campo-800">
              {eventos.map((e) => (
                <li key={e.id} className="relative mb-3 ml-5">
                  <span className="absolute -left-[31px] top-4 h-5 w-5 rounded-full border-4 border-white bg-campo-800 ring-2 ring-campo-800" />
                  <div className="rounded-xl border-2 border-neutral-900 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-neutral-700">{fmtDate(e.fecha)} · {e.tipo}{e.loteId ? ' · Lote' : ''}</div>
                        <div className="text-lg font-black">{e.producto}</div>
                        {e.dosis && <div className="text-base">Dosis: {e.dosis}</div>}
                        {e.notas && <div className="text-base text-neutral-700">{e.notas}</div>}
                      </div>
                      <button
                        onClick={async () => { if (confirm(`¿Borrar "${e.producto}" del ${fmtDate(e.fecha)}?`)) { await deleteEvento(e.id); toast('Evento borrado'); } }}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-700 active:bg-red-100"
                        aria-label="Borrar evento"
                      >
                        <Trash2 size={22} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : <p className="rounded-xl border-2 border-dashed border-neutral-400 p-4 text-neutral-600">Sin vacunas ni tratamientos registrados.</p>}
        </section>

        {/* Baja lógica */}
        <section className="rounded-2xl border-2 border-neutral-900 p-3">
          <h2 className="mb-2 text-lg font-black">Estado del animal</h2>
          {a.estado === 'Activo' ? (
            baja ? (
              <div className="space-y-3">
                <p className="text-lg font-bold">Marcar como <u>{baja.estado}</u></p>
                <input type="date" className="input" value={baja.fecha} max={today()} onChange={(e) => setBaja({ ...baja, fecha: e.target.value })} />
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn-secondary" onClick={() => setBaja(null)}>Cancelar</button>
                  <button className="btn-danger" onClick={confirmarBaja}>Confirmar</button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button className="btn-secondary" onClick={() => setBaja({ estado: 'Vendido', fecha: today() })}>Vendido</button>
                <button className="btn-secondary" onClick={() => setBaja({ estado: 'Muerto', fecha: today() })}>Muerto</button>
              </div>
            )
          ) : (
            <button className="btn-secondary w-full" onClick={async () => { await setEstado(id, 'Activo'); toast(`${a.caravana} reactivado`); }}>
              Volver a Activo
            </button>
          )}
        </section>
      </div>
    </>
  );
}
