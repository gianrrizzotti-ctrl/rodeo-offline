import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, Syringe, Baby, Trash2, Users, CalendarDays, Plus } from 'lucide-react';
import { db, setEstado, deleteEvento } from '../db';
import { navigate } from '../router';
import { Header, EstadoBadge, Empty } from '../components/ui';
import { useToast } from '../components/Toast';
import { fmtDate, edad, today } from '../lib/format';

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
    const [madre, padre, hijosM, hijosP, eventos] = await Promise.all([
      a.madre ? db.animals.where('caravana').equals(a.madre).first() : null,
      a.padre ? db.animals.where('caravana').equals(a.padre).first() : null,
      db.animals.where('madre').equals(a.caravana).toArray(),
      db.animals.where('padre').equals(a.caravana).toArray(),
      db.eventos.where('animalId').equals(id).toArray(),
    ]);
    const hijos = [...new Map([...hijosM, ...hijosP].map((h) => [h.id, h])).values()].sort((x, y) => (y.nacimiento || '').localeCompare(x.nacimiento || ''));
    eventos.sort((x, y) => y.fecha.localeCompare(x.fecha) || y.id - x.id);
    return { a, madre, padre, hijos, eventos };
  }, [id]);

  if (!data) return <Header title="Cargando…" back="/" />;
  const { a, madre, padre, hijos, eventos } = data;
  if (!a) return (<><Header title="No encontrado" back="/" /><Empty title="El animal no existe" /></>);

  const esHembra = ['Vaca', 'Vaquillona', 'Ternera'].includes(a.categoria);

  async function confirmarBaja() {
    await setEstado(id, baja.estado, baja.fecha);
    toast(`${a.caravana} marcado como ${baja.estado}`);
    setBaja(null);
  }

  const datos = [
    ['Categoría', a.categoria], ['Raza', a.raza],
    ['Nacimiento', a.nacimiento && `${fmtDate(a.nacimiento)}`], ['Edad', edad(a.nacimiento)],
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

        <div className="grid grid-cols-2 gap-3">
          <button className="btn-primary" onClick={() => navigate(`/vacunar?animal=${id}`)}><Syringe size={24} /> Vacunar</button>
          {esHembra ? (
            <button className="btn-secondary" onClick={() => navigate(`/animal/nuevo?madre=${encodeURIComponent(a.caravana)}`)}><Baby size={24} /> Cría</button>
          ) : (
            <button className="btn-secondary" onClick={() => navigate(`/animal/${id}/editar`)}><Pencil size={22} /> Editar</button>
          )}
        </div>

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
