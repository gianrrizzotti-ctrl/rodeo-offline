import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, Plus, X, Beef, ChevronRight, HeartPulse } from 'lucide-react';
import { db, ESTADOS, CATEGORIAS } from '../db';
import { navigate } from '../router';
import { Header, EstadoBadge, Empty } from '../components/ui';
import { edad } from '../lib/format';
import { porAnimal, estadoRepro, resumenPeso, reproColor, fmtKg, esHembraAdulta } from '../lib/repro';
import { InstallBanner } from '../components/Install';

export default function AnimalsList() {
  const [q, setQ] = useState(() => sessionStorage.getItem('q') || '');
  const [estado, setEstado] = useState(() => sessionStorage.getItem('estado') ?? 'Activo');
  const [cat, setCat] = useState(() => sessionStorage.getItem('cat') || '');
  const [rep, setRep] = useState(() => sessionStorage.getItem('rep') || '');
  const campo = useLiveQuery(async () => (await db.ajustes.get('perfil'))?.valor?.campo, []);
  const data = useLiveQuery(async () => {
    const [animals, repro, pesajes] = await Promise.all([db.animals.toArray(), db.repro.toArray(), db.pesajes.toArray()]);
    const r = porAnimal(repro), p = porAnimal(pesajes);
    return animals.map((a) => ({ ...a, _rep: esHembraAdulta(a) ? estadoRepro(r.get(a.id)).estado : null, _peso: resumenPeso(p.get(a.id)) }));
  }, []);
  const animals = data;
  const setCategoria = (v) => { setCat(v); sessionStorage.setItem('cat', v); };
  const setReproF = (v) => { setRep(v); sessionStorage.setItem('rep', v); };

  const setQuery = (v) => { setQ(v); sessionStorage.setItem('q', v); };
  const setEst = (v) => { setEstado(v); sessionStorage.setItem('estado', v); };

  const lista = useMemo(() => {
    if (!animals) return [];
    const t = q.trim().toUpperCase();
    return animals
      .filter((a) => !estado || a.estado === estado)
      .filter((a) => !cat || a.categoria === cat)
      .filter((a) => !rep || a._rep === rep)
      .filter((a) => !t || a.caravana.includes(t) || a.nombre?.toUpperCase().includes(t))
      .sort((a, b) => {
        // coincidencia exacta / prefijo primero
        if (t) {
          const pa = a.caravana.startsWith(t) ? 0 : 1, pb = b.caravana.startsWith(t) ? 0 : 1;
          if (pa !== pb) return pa - pb;
        }
        return a.caravana.localeCompare(b.caravana, 'es', { numeric: true });
      });
  }, [animals, q, estado, cat, rep]);

  // Tarjetas por categoría (sobre el estado elegido)
  const porCategoria = useMemo(() => {
    const base = (animals || []).filter((a) => !estado || a.estado === estado);
    const extra = [...new Set(base.map((a) => a.categoria).filter((c) => c && !CATEGORIAS.includes(c)))];
    return [...CATEGORIAS, ...extra, ''].map((c) => ({ c, n: base.filter((a) => (a.categoria || '') === c).length })).filter((x) => x.n > 0);
  }, [animals, estado]);
  const reproCounts = useMemo(() => {
    const base = (animals || []).filter((a) => a.estado === 'Activo' && a._rep);
    return { 'Preñada': base.filter((a) => a._rep === 'Preñada').length, 'Vacía': base.filter((a) => a._rep === 'Vacía').length, 'Sin tacto': base.filter((a) => a._rep === 'Sin tacto').length, total: base.length };
  }, [animals]);

  const counts = useMemo(() => {
    const c = { '': animals?.length || 0 };
    ESTADOS.forEach((e) => (c[e] = animals?.filter((a) => a.estado === e).length || 0));
    return c;
  }, [animals]);

  return (
    <>
      <Header title={campo || 'Mi Rodeo'} />
      <InstallBanner />
      <div className="sticky top-16 z-10 space-y-2 border-b-2 border-neutral-900 bg-white p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-700" size={28} />
          <input
            className="input min-h-16 pl-14 text-2xl font-bold uppercase"
            placeholder="N° de caravana"
            value={q}
            onChange={(e) => setQuery(e.target.value)}
            inputMode="search"
            enterKeyHint="search"
            onKeyDown={(e) => { if (e.key === 'Enter' && lista.length === 1) navigate(`/animal/${lista[0].id}`); }}
          />
          {q && (
            <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center" aria-label="Limpiar búsqueda">
              <X size={28} />
            </button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {[...ESTADOS, ''].map((e) => (
            <button
              key={e || 'todos'}
              onClick={() => setEst(e)}
              className={`shrink-0 rounded-full border-2 border-neutral-900 px-4 py-2 text-base font-bold ${estado === e ? 'bg-neutral-950 text-white' : 'bg-white'}`}
            >
              {e || 'Todos'} ({counts[e]})
            </button>
          ))}
        </div>
      </div>

      {animals && animals.length > 0 && (
        <div className="space-y-3 border-b-2 border-neutral-900 p-3">
          <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
            {porCategoria.map(({ c, n }) => (
              <button key={c || 'sin'} onClick={() => setCategoria(cat === c ? '' : c)}
                className={`flex min-w-[88px] shrink-0 flex-col items-start rounded-xl border-2 border-neutral-900 px-3 py-2 text-left ${cat === c && c !== '' ? 'bg-yellow-300' : 'bg-white'}`}>
                <span className="text-xs font-black uppercase tracking-wide text-neutral-700">{c || 'Sin categoría'}</span>
                <span className="text-3xl font-black leading-none">{n}</span>
              </button>
            ))}
          </div>
          {reproCounts.total > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto">
              {['Preñada', 'Vacía', 'Sin tacto'].map((r) => (
                <button key={r} onClick={() => setReproF(rep === r ? '' : r)}
                  className={`shrink-0 rounded-full border-2 border-neutral-900 px-3 py-2 text-base font-bold ${rep === r ? reproColor[r] : 'bg-white'}`}>
                  {r === 'Preñada' ? 'Preñadas' : r === 'Vacía' ? 'Vacías' : 'Sin tacto'} ({reproCounts[r]})
                </button>
              ))}
              <button onClick={() => navigate('/reproduccion')} className="flex shrink-0 items-center gap-1 px-2 py-2 text-base font-bold text-campo-800 underline">
                <HeartPulse size={20} /> Resumen
              </button>
            </div>
          )}
          {(cat || rep) && (
            <button onClick={() => { setCategoria(''); setReproF(''); }} className="flex items-center gap-1 text-base font-bold text-red-700"><X size={20} /> Quitar filtros ({lista.length} animales)</button>
          )}
        </div>
      )}

      {animals && animals.length === 0 ? (
        <Empty icon={Beef} title="Todavía no hay animales">Tocá el botón <b>+</b> para cargar la primera caravana.</Empty>
      ) : lista.length === 0 && animals ? (
        <Empty icon={Search} title="Sin resultados">
          {q && (
            <button className="btn-primary mt-4" onClick={() => navigate(`/animal/nuevo?caravana=${encodeURIComponent(q.trim().toUpperCase())}`)}>
              <Plus /> Cargar {q.trim().toUpperCase()}
            </button>
          )}
        </Empty>
      ) : (
        <ul className="divide-y-2 divide-neutral-200">
          {lista.map((a) => (
            <li key={a.id}>
              <button onClick={() => navigate(`/animal/${a.id}`)} className="flex min-h-20 w-full items-center gap-3 px-4 py-3 text-left active:bg-yellow-100">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black">{a.caravana}</span>
                    {a.estado !== 'Activo' && <EstadoBadge estado={a.estado} />}
                    {a.estado === 'Activo' && a._rep && a._rep !== 'Sin tacto' && <span className={`rounded-md px-2 py-0.5 text-sm font-bold ${reproColor[a._rep]}`}>{a._rep}</span>}
                    {a._peso && <span className="ml-auto text-base font-bold text-neutral-800">{fmtKg(a._peso.actual)}</span>}
                  </div>
                  <div className="truncate text-base text-neutral-700">
                    {[a.nombre, a.categoria, a.raza, edad(a.nacimiento)].filter(Boolean).join(' · ') || 'Sin datos'}
                  </div>
                </div>
                <ChevronRight size={28} className="shrink-0 text-neutral-500" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        onClick={() => navigate('/animal/nuevo')}
        className="fixed bottom-24 right-4 z-20 flex h-18 w-18 items-center justify-center rounded-full bg-yellow-400 text-neutral-950 shadow-xl ring-4 ring-neutral-950 active:scale-95"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Nuevo animal"
      >
        <Plus size={40} strokeWidth={3} />
      </button>
    </>
  );
}
