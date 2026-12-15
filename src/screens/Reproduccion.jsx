import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { HeartPulse } from 'lucide-react';
import { db } from '../db';
import { navigate } from '../router';
import { Header, Empty } from '../components/ui';
import { fmtDate, today } from '../lib/format';
import { porAnimal, estadoRepro, esHembraAdulta, diasEntre } from '../lib/repro';

function Stat({ label, value, sub }) {
  return (
    <div className="rounded-2xl border-2 border-neutral-900 p-3">
      <div className="text-xs font-black uppercase tracking-wide text-neutral-700">{label}</div>
      <div className="text-3xl font-black leading-tight">{value}</div>
      {sub && <div className="text-sm text-neutral-700">{sub}</div>}
    </div>
  );
}

const Fila = ({ a, children }) => (
  <li>
    <button onClick={() => navigate(`/animal/${a.id}`)} className="flex min-h-14 w-full items-center justify-between gap-2 px-3 text-left active:bg-yellow-100">
      <span className="text-lg font-black">{a.caravana}</span>
      <span className="text-base text-neutral-800">{children}</span>
    </button>
  </li>
);

export default function Reproduccion() {
  const [anio, setAnio] = useState(new Date().getFullYear());
  const data = useLiveQuery(async () => {
    const [animals, repro] = await Promise.all([db.animals.toArray(), db.repro.toArray()]);
    return { animals, repro, by: porAnimal(repro) };
  }, []);

  const r = useMemo(() => {
    if (!data) return null;
    const hoy = today();
    const hembras = data.animals.filter((a) => a.estado === 'Activo' && esHembraAdulta(a)).map((a) => ({ a, e: estadoRepro(data.by.get(a.id)) }));
    const del = (x) => x.fecha.startsWith(String(anio));
    const tactosAnio = data.repro.filter((x) => x.tipo === 'Tacto' && del(x));
    // último tacto del año por hembra
    const ultTacto = new Map();
    tactosAnio.sort((x, y) => x.fecha.localeCompare(y.fecha)).forEach((t) => ultTacto.set(t.animalId, t));
    const tactadas = [...ultTacto.values()];
    const preñadasAnio = tactadas.filter((t) => t.resultado === 'Preñada').length;
    const partos = data.repro.filter((x) => x.tipo === 'Parto' && del(x));
    const byId = new Map(data.animals.map((a) => [a.id, a]));
    return {
      hembras,
      tactadas: tactadas.length,
      prenez: tactadas.length ? Math.round((preñadasAnio / tactadas.length) * 100) : null,
      preñadasAnio,
      partos,
      machos: partos.filter((p) => p.sexo === 'Macho').length,
      dificiles: partos.filter((p) => p.dificil).length,
      muertas: partos.filter((p) => p.muerta).length,
      porParir: hembras.filter((h) => h.e.estado === 'Preñada').sort((x, y) => (x.e.partoEstimado || '9999').localeCompare(y.e.partoEstimado || '9999')),
      vacias: hembras.filter((h) => h.e.estado === 'Vacía'),
      sinTacto: hembras.filter((h) => h.e.estado === 'Sin tacto').length,
      hoy,
      ultimosPartos: [...partos].sort((x, y) => y.fecha.localeCompare(x.fecha)).slice(0, 10).map((p) => ({ p, madre: byId.get(p.animalId) })),
    };
  }, [data, anio]);

  if (!r) return <Header title="Reproducción" back="/" />;
  const anios = [...new Set([new Date().getFullYear(), ...(data.repro.map((x) => Number(x.fecha.slice(0, 4))))])].sort((a, b) => b - a);

  return (
    <>
      <Header title="Reproducción" back="/" />
      <div className="space-y-5 p-4 pb-8">
        {r.hembras.length === 0 ? (
          <Empty icon={HeartPulse} title="No hay vacas ni vaquillonas activas" />
        ) : (
          <>
            <div className="flex gap-2 overflow-x-auto">
              {anios.map((y) => (
                <button key={y} onClick={() => setAnio(y)} className={`shrink-0 rounded-full border-2 border-neutral-900 px-4 py-2 font-bold ${anio === y ? 'bg-neutral-950 text-white' : ''}`}>{y}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Preñez" value={r.prenez == null ? '—' : `${r.prenez}%`} sub={`${r.preñadasAnio} de ${r.tactadas} tactadas`} />
              <Stat label="Sin tacto" value={r.sinTacto} sub={`de ${r.hembras.length} hembras adultas`} />
              <Stat label="Partos" value={r.partos.length} sub={r.partos.length ? `${r.partos.length - r.machos} H · ${r.machos} M` : `en ${anio}`} />
              <Stat label="Difíciles / muertas" value={`${r.dificiles} / ${r.muertas}`} sub={`en ${anio}`} />
            </div>
            <p className="text-sm text-neutral-700">La preñez se calcula sólo sobre las hembras tactadas en el año, no sobre todo el rodeo.</p>

            <section className="rounded-2xl border-2 border-neutral-900">
              <h2 className="border-b-2 border-neutral-900 px-3 py-2 text-lg font-black">Preñadas por parir ({r.porParir.length})</h2>
              {r.porParir.length ? (
                <ul className="divide-y divide-neutral-300">
                  {r.porParir.map(({ a, e }) => {
                    const dias = e.partoEstimado ? diasEntre(r.hoy, e.partoEstimado) : null;
                    return (
                      <Fila key={a.id} a={a}>
                        {e.partoEstimado
                          ? <span className={dias < 0 ? 'font-bold text-red-700' : dias <= 30 ? 'font-bold text-campo-800' : ''}>{fmtDate(e.partoEstimado)} {dias < 0 ? `(atrasada ${-dias} d)` : `(en ${dias} d)`}</span>
                          : `tacto ${fmtDate(e.tacto.fecha)}`}
                      </Fila>
                    );
                  })}
                </ul>
              ) : <p className="p-3 text-neutral-600">No hay preñadas pendientes de parto.</p>}
            </section>

            <section className="rounded-2xl border-2 border-neutral-900">
              <h2 className="border-b-2 border-neutral-900 px-3 py-2 text-lg font-black">Vacías ({r.vacias.length})</h2>
              {r.vacias.length ? (
                <ul className="divide-y divide-neutral-300">
                  {r.vacias.map(({ a, e }) => <Fila key={a.id} a={a}>tacto {fmtDate(e.tacto.fecha)}</Fila>)}
                </ul>
              ) : <p className="p-3 text-neutral-600">Ninguna vacía.</p>}
            </section>

            {r.ultimosPartos.length > 0 && (
              <section className="rounded-2xl border-2 border-neutral-900">
                <h2 className="border-b-2 border-neutral-900 px-3 py-2 text-lg font-black">Últimos partos de {anio}</h2>
                <ul className="divide-y divide-neutral-300">
                  {r.ultimosPartos.map(({ p, madre }) => madre && (
                    <Fila key={p.id} a={madre}>{fmtDate(p.fecha)} · {p.muerta ? 'muerta' : p.criaCaravana || p.sexo}</Fila>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
