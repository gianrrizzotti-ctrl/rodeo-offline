import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

/**
 * Input con autocompletado de caravanas existentes. Acepta también texto libre
 * (ej. un toro de inseminación o una madre que no está cargada).
 */
export function CaravanaInput({ value, onChange, categorias, exclude, placeholder, strict = false, inputClass = "", autoFocus, inputRef, onEnter }) {
  const [open, setOpen] = useState(false);
  const animals = useLiveQuery(() => db.animals.toArray(), []) || [];
  const q = (value || '').trim().toUpperCase();

  const sugerencias = useMemo(() => {
    return animals
      .filter((a) => a.caravana !== exclude)
      .filter((a) => !categorias || categorias.includes(a.categoria))
      .filter((a) => !q || a.caravana.includes(q) || a.nombre?.toUpperCase().includes(q))
      .sort((a, b) => a.caravana.localeCompare(b.caravana, 'es', { numeric: true }))
      .slice(0, 8);
  }, [animals, q, categorias, exclude]);

  const exacta = animals.find((a) => a.caravana === q);

  return (
    <div className="relative">
      <input
        ref={inputRef}
        autoFocus={autoFocus}
        className={`input uppercase ${inputClass}`}
        onKeyDown={(e) => { if (e.key === 'Enter' && onEnter) { e.preventDefault(); onEnter(); } }}
        enterKeyHint="next"
        value={value}
        placeholder={placeholder}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        autoComplete="off"
        inputMode="text"
      />
      {strict && !q && <p className="mt-1 text-sm">&nbsp;</p>}
      {q && (
        <p className={`mt-1 text-sm font-semibold ${exacta ? 'text-campo-800' : strict ? 'text-red-700' : 'text-neutral-700'}`}>
          {exacta ? `✓ ${strict ? '' : 'Vinculado a '}${exacta.caravana}${exacta.nombre ? ` (${exacta.nombre})` : ''}${strict && exacta.categoria ? ` · ${exacta.categoria}` : ''}` : strict ? 'No existe esa caravana' : 'Texto libre (no está cargado en el rodeo)'}
        </p>
      )}
      {open && sugerencias.length > 0 && !exacta && (
        <ul className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border-2 border-neutral-900 bg-white shadow-xl">
          {sugerencias.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onChange(a.caravana); setOpen(false); }}
                className="flex min-h-14 w-full items-center justify-between gap-2 border-b border-neutral-200 px-4 text-left text-lg active:bg-yellow-200"
              >
                <span className="font-black">{a.caravana}</span>
                <span className="truncate text-base text-neutral-700">{[a.nombre, a.categoria].filter(Boolean).join(' · ')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
