import { useMemo, useState } from 'react';
import { Search, CheckSquare, Square, X } from 'lucide-react';
import { CATEGORIAS } from '../db';

/** Lista con buscador para seleccionar múltiples caravanas (aplicación por lote). */
export function AnimalPicker({ animals, selected, onChange, single = false }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');

  const filtrados = useMemo(() => {
    const t = q.trim().toUpperCase();
    return animals
      .filter((a) => !cat || a.categoria === cat)
      .filter((a) => !t || a.caravana.includes(t) || a.nombre?.toUpperCase().includes(t))
      .sort((a, b) => a.caravana.localeCompare(b.caravana, 'es', { numeric: true }));
  }, [animals, q, cat]);

  const sel = new Set(selected);
  const toggle = (id) => {
    if (single) return onChange(sel.has(id) ? [] : [id]);
    const s = new Set(sel);
    s.has(id) ? s.delete(id) : s.add(id);
    onChange([...s]);
  };
  const todosFiltradosSel = filtrados.length > 0 && filtrados.every((a) => sel.has(a.id));
  const toggleTodos = () => {
    const s = new Set(sel);
    filtrados.forEach((a) => (todosFiltradosSel ? s.delete(a.id) : s.add(a.id)));
    onChange([...s]);
  };

  return (
    <div className="rounded-2xl border-2 border-neutral-900">
      <div className="space-y-2 border-b-2 border-neutral-900 p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600" size={24} />
          <input className="input pl-12 uppercase" placeholder="Buscar caravana…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && (
            <button type="button" onClick={() => setQ('')} className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center" aria-label="Limpiar">
              <X size={24} />
            </button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['', ...CATEGORIAS].map((c) => (
            <button
              key={c || 'todas'}
              type="button"
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full border-2 border-neutral-900 px-4 py-2 text-base font-bold ${cat === c ? 'bg-neutral-950 text-white' : 'bg-white'}`}
            >
              {c || 'Todas'}
            </button>
          ))}
        </div>
        {!single && <div className="flex items-center justify-between">
          <button type="button" onClick={toggleTodos} className="flex min-h-12 items-center gap-2 text-base font-bold" disabled={!filtrados.length}>
            {todosFiltradosSel ? <CheckSquare size={26} /> : <Square size={26} />}
            {todosFiltradosSel ? 'Quitar visibles' : `Marcar visibles (${filtrados.length})`}
          </button>
          {selected.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="min-h-12 px-2 text-base font-bold text-red-700">
              Limpiar
            </button>
          )}
        </div>}
      </div>
      <ul className="max-h-[50vh] overflow-auto">
        {filtrados.map((a) => {
          const on = sel.has(a.id);
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => toggle(a.id)}
                className={`flex min-h-16 w-full items-center gap-3 border-b border-neutral-300 px-3 text-left ${on ? 'bg-yellow-200' : ''}`}
              >
                {on ? <CheckSquare size={30} className="shrink-0 text-campo-900" /> : <Square size={30} className="shrink-0 text-neutral-500" />}
                <span className="text-xl font-black">{a.caravana}</span>
                <span className="truncate text-base text-neutral-700">{[a.nombre, a.categoria].filter(Boolean).join(' · ')}</span>
              </button>
            </li>
          );
        })}
        {!filtrados.length && <li className="p-6 text-center text-neutral-700">Sin resultados</li>}
      </ul>
    </div>
  );
}
