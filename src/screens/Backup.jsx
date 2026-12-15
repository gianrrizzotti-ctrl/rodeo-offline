import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Upload, FileSpreadsheet, ShieldCheck, AlertTriangle, Database } from 'lucide-react';
import { db } from '../db';
import { exportJSON, importJSON, exportAnimalsCSV, exportEventosCSV, exportReproCSV, exportPesajesCSV } from '../lib/backup';
import { Header } from '../components/ui';
import { useToast } from '../components/Toast';
import { fmtDate } from '../lib/format';
import { InstallCard } from '../components/Install';

export default function Backup() {
  const toast = useToast();
  const fileRef = useRef();
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(() => localStorage.getItem('lastBackup'));
  const stats = useLiveQuery(async () => ({ animals: await db.animals.count(), eventos: (await db.eventos.count()) + (await db.repro.count()) + (await db.pesajes.count()) }), []);

  const run = (fn) => async (...args) => {
    setBusy(true);
    try { await fn(...args); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  const onExport = run(async () => {
    const r = await exportJSON();
    setLast(localStorage.getItem('lastBackup'));
    toast(`Copia creada: ${r.animals} animales`);
  });

  const onImport = run(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!confirm('Restaurar REEMPLAZA todos los datos actuales de este teléfono por los del archivo. ¿Continuar?')) return;
    const r = await importJSON(file);
    toast(`Restaurado: ${r.animals} animales`);
  });

  const diasDesde = last ? Math.floor((Date.now() - new Date(last)) / 86400000) : null;

  return (
    <>
      <Header title="Copia de seguridad" />
      <div className="space-y-5 p-4 pb-8">
        <InstallCard />
        <section className="card flex items-center gap-4">
          <Database size={40} className="shrink-0 text-campo-900" />
          <div>
            <div className="text-lg font-black">{stats?.animals ?? '…'} animales · {stats?.eventos ?? '…'} registros</div>
            <div className={`text-base font-semibold ${diasDesde === null || diasDesde > 14 ? 'text-red-700' : 'text-campo-800'}`}>
              {last ? `Última copia: ${fmtDate(last)}${diasDesde > 0 ? ` (hace ${diasDesde} días)` : ' (hoy)'}` : 'Nunca hiciste una copia'}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xl font-black"><ShieldCheck size={24} /> Copia completa (.json)</h2>
          <p className="text-neutral-800">Guarda todo en un archivo. Mandalo por WhatsApp, mail o guardalo en Drive para restaurarlo si cambiás de teléfono.</p>
          <button className="btn-primary w-full min-h-16 text-xl" onClick={onExport} disabled={busy}>
            <Download size={26} /> Exportar copia
          </button>
          <button className="btn-secondary w-full min-h-16 text-xl" onClick={() => fileRef.current.click()} disabled={busy}>
            <Upload size={26} /> Restaurar desde archivo
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
          <p className="flex gap-2 rounded-xl bg-yellow-100 p-3 text-base">
            <AlertTriangle size={22} className="shrink-0 text-yellow-800" />
            Restaurar borra los datos actuales del teléfono y los reemplaza por los del archivo.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xl font-black"><FileSpreadsheet size={24} /> Planillas para Excel (.csv)</h2>
          <button className="btn-secondary w-full" onClick={run(async () => toast(`${await exportAnimalsCSV()} animales exportados`))} disabled={busy}>
            <FileSpreadsheet size={24} /> Planilla de animales
          </button>
          <button className="btn-secondary w-full" onClick={run(async () => toast(`${await exportEventosCSV()} eventos exportados`))} disabled={busy}>
            <FileSpreadsheet size={24} /> Planilla sanitaria
          </button>
          <button className="btn-secondary w-full" onClick={run(async () => toast(`${await exportReproCSV()} registros exportados`))} disabled={busy}>
            <FileSpreadsheet size={24} /> Planilla reproductiva
          </button>
          <button className="btn-secondary w-full" onClick={run(async () => toast(`${await exportPesajesCSV()} pesajes exportados`))} disabled={busy}>
            <FileSpreadsheet size={24} /> Planilla de pesajes
          </button>
        </section>

        <p className="pt-2 text-center text-sm text-neutral-600">Los datos se guardan sólo en este dispositivo (IndexedDB) y funcionan sin internet.</p>
      </div>
    </>
  );
}
