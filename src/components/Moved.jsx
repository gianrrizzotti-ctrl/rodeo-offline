import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, ExternalLink, Truck } from 'lucide-react';
import { db } from '../db';
import { exportJSON } from '../lib/backup';
import { APP_URL, OLD_HOSTS } from '../config';
import { useToast } from './Toast';

/** Pantalla que aparece en la dirección vieja: bajar la copia y abrir la nueva. */
export function MovedNotice() {
  const toast = useToast();
  const [hecha, setHecha] = useState(false);
  const total = useLiveQuery(() => db.animals.count(), []);
  return (
    <div className="mx-auto min-h-full max-w-xl">
      <div className="safe-top bg-campo-900 px-5 pb-6 pt-8 text-white">
        <Truck size={48} className="mb-2 text-yellow-300" />
        <h1 className="text-3xl font-black">La app se mudó</h1>
        <p className="mt-1 text-lg">Ahora está en <b className="break-all">{APP_URL.replace(/^https:\/\//, '').replace(/\/$/, '')}</b></p>
      </div>
      <div className="space-y-5 p-5">
        {total > 0 ? (
          <>
            <p className="text-lg">Tenés <b>{total} animales</b> guardados acá. Para llevarlos:</p>
            <ol className="space-y-4 text-lg">
              <li><b>1.</b> Bajá la copia de seguridad.
                <button className="btn-primary mt-2 w-full min-h-16 text-xl" onClick={async () => { await exportJSON(); setHecha(true); toast('Copia descargada'); }}>
                  <Download size={26} /> Bajar copia
                </button>
              </li>
              <li className={hecha ? '' : 'opacity-50'}><b>2.</b> Abrí la nueva dirección y tocá <b>"Restaurar desde una copia"</b>.
                <a href={APP_URL} className="btn-secondary mt-2 w-full min-h-16 text-xl"><ExternalLink size={24} /> Abrir la app nueva</a>
              </li>
              <li><b>3.</b> Instalá la app nueva en el celular y borrá la vieja de la pantalla de inicio.</li>
            </ol>
          </>
        ) : (
          <>
            <p className="text-lg">No hay datos guardados en esta dirección. Abrí la nueva e instalala desde ahí.</p>
            <a href={APP_URL} className="btn-primary w-full min-h-16 text-xl"><ExternalLink size={24} /> Abrir la app nueva</a>
          </>
        )}
      </div>
    </div>
  );
}
MovedNotice.active = typeof location !== 'undefined' && OLD_HOSTS.includes(location.hostname);
