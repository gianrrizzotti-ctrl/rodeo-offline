import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, Plus, X, Beef, ChevronRight } from 'lucide-react';
import { db, ESTADOS } from '../db';
import { navigate } from '../router';
import { Header, EstadoBadge, Empty } from '../components/ui';
import { edad } from '../lib/format';
import { InstallBanner } from '../components/Install';

export default function AnimalsList() {
  const [q, setQ] = useState(() => sessionStorage.getItem('q') || '');
  const [estado, setEstado] = useState(() => sessionStorage.getItem('estado') ?? 'Activo');
  const animals = useLiveQuery(() => db.animals.toArray(), []);

  const setQuery = (v) => { setQ(v); sessionStorage.setItem('q', v); };
  const setEst = (v) => { setEstado(v); sessionStorage.setItem('estado', v); };

  const lista = useMemo(() => {
    if (!animals) return [];
    const t = q.trim().toUpperCase();
    return animals
      .filter((a) => !estado || a.estado === estado)
      .filter((a) => !t || a.caravana.includes(t) || a.nombre?.toUpperCase().includes(t))
      .sort((a, b) => {
        // coincidencia exacta / prefijo primero
        if (t) {
          const pa = a.caravana.startsWith(t) ? 0 : 1, pb = b.caravana.startsWith(t) ? 0 : 1;
          if (pa !== pb) return pa - pb;
        }
        return a.caravana.localeCompare(b.caravana, 'es', { numeric: true });
      });
  }, [animals, q, estado]);

  const counts = useMemo(() => {
    const c = { '': animals?.length || 0 };
    ESTADOS.forEach((e) => (c[e] = animals?.filter((a) => a.estado === e).length || 0));
    return c;
  }, [animals]);

  return (
    <>
      <Header title="Mi Rodeo" />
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
