import { useState } from 'react';
import { Smartphone, Download, X, Share, PlusSquare, MoreVertical, Copy, ExternalLink, CheckCircle2 } from 'lucide-react';
import { useInstall, device } from '../lib/install';
import { useToast } from './Toast';

function Paso({ n, children }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-campo-900 text-lg font-black text-white">{n}</span>
      <div className="pt-1 text-lg leading-snug">{children}</div>
    </li>
  );
}

const Chip = ({ children }) => (
  <span className="mx-1 inline-flex items-center gap-1 rounded-lg border-2 border-neutral-900 bg-neutral-100 px-2 py-0.5 align-middle font-bold">{children}</span>
);

function Instrucciones({ onDone }) {
  const { canPrompt, prompt } = useInstall();
  const toast = useToast();
  const url = window.location.href.split('#')[0];

  const copiar = async () => {
    try { await navigator.clipboard.writeText(url); toast('Link copiado'); }
    catch { toast('No se pudo copiar: mantené apretado el link', 'error'); }
  };

  if (device.inApp) {
    return (
      <div className="space-y-4">
        <p className="text-lg">Abriste el link desde otra app (WhatsApp, Instagram…). Desde acá <b>no se puede instalar</b>.</p>
        <ol className="space-y-4">
          <Paso n={1}>Tocá el menú <Chip><MoreVertical size={18} /></Chip> o <Chip><ExternalLink size={18} /></Chip> y elegí <b>"Abrir en {device.ios ? 'Safari' : 'Chrome'}"</b>.</Paso>
          <Paso n={2}>Si no aparece, copiá el link y pegalo en {device.ios ? 'Safari' : 'Chrome'}.</Paso>
        </ol>
        <button className="btn-secondary w-full" onClick={copiar}><Copy size={22} /> Copiar link</button>
        <p className="break-all rounded-xl bg-neutral-100 p-3 text-base font-semibold">{url}</p>
      </div>
    );
  }

  if (canPrompt) {
    return (
      <div className="space-y-4">
        <p className="text-lg">Tocá el botón y confirmá. El ícono <b>Rodeo</b> va a aparecer en tu pantalla de inicio y abre sin internet.</p>
        <button className="btn-primary w-full min-h-16 text-xl" onClick={async () => { if (await prompt()) { toast('¡App instalada!'); onDone?.(); } }}>
          <Download size={26} /> Instalar ahora
        </button>
      </div>
    );
  }

  if (device.ios) {
    const safari = !device.iosChrome && !device.iosOther;
    return (
      <div className="space-y-4">
        <ol className="space-y-4">
          {safari ? (
            <Paso n={1}>Tocá el botón Compartir <Chip><Share size={18} /></Chip> en la barra de abajo de Safari.</Paso>
          ) : (
            <Paso n={1}>Tocá el botón Compartir <Chip><Share size={18} /></Chip> arriba a la derecha, al lado de la dirección.</Paso>
          )}
          <Paso n={2}>Bajá en la lista y tocá <Chip><PlusSquare size={18} /> Agregar a inicio</Chip>.</Paso>
          <Paso n={3}>Tocá <b>Agregar</b> arriba a la derecha.</Paso>
        </ol>
        {!safari && (
          <p className="rounded-xl bg-yellow-100 p-3 text-base">Si no ves esa opción, abrí el link en <b>Safari</b> y repetí los pasos.</p>
        )}
        {!safari && <button className="btn-secondary w-full" onClick={copiar}><Copy size={22} /> Copiar link para Safari</button>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ol className="space-y-4">
        <Paso n={1}>Tocá el menú <Chip><MoreVertical size={18} /></Chip> arriba a la derecha de Chrome.</Paso>
        <Paso n={2}>Elegí <Chip><Download size={18} /> Instalar app</Chip> o <b>"Agregar a la pantalla principal"</b>.</Paso>
        <Paso n={3}>Confirmá con <b>Instalar</b>.</Paso>
      </ol>
      {!device.android && <p className="rounded-xl bg-yellow-100 p-3 text-base">Hacé esto desde el navegador del celular abriendo este mismo link.</p>}
    </div>
  );
}

export function InstallSheet({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div className="safe-bottom max-h-[90vh] w-full max-w-xl overflow-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-2xl font-black"><Smartphone size={28} /> Instalar en el celular</h2>
          <button onClick={onClose} className="flex h-12 w-12 items-center justify-center rounded-xl active:bg-neutral-200" aria-label="Cerrar"><X size={28} /></button>
        </div>
        <Instrucciones onDone={onClose} />
        <button className="btn-secondary mt-5 w-full" onClick={onClose}>Cerrar</button>
      </div>
    </div>
  );
}

/** Aviso en la pantalla principal; se puede ocultar. */
export function InstallBanner() {
  const { installed, canPrompt, prompt } = useInstall();
  const [hidden, setHidden] = useState(() => localStorage.getItem('installBannerHidden') === '1');
  const [open, setOpen] = useState(false);
  if (installed || hidden) return null;

  const onClick = async () => { if (canPrompt) await prompt(); else setOpen(true); };

  return (
    <>
      <div className="flex items-center gap-2 border-b-2 border-neutral-900 bg-yellow-300 py-2 pl-3 pr-1">
        <Smartphone size={26} className="shrink-0" />
        <button onClick={onClick} className="min-h-12 flex-1 text-left text-base font-black leading-tight">
          Instalá la app en el celular para usarla sin internet <u>Instalar</u>
        </button>
        <button onClick={() => { localStorage.setItem('installBannerHidden', '1'); setHidden(true); }} className="flex h-12 w-12 shrink-0 items-center justify-center" aria-label="Ocultar aviso">
          <X size={24} />
        </button>
      </div>
      {open && <InstallSheet onClose={() => setOpen(false)} />}
    </>
  );
}

/** Tarjeta fija en la pantalla de Respaldo (siempre disponible). */
export function InstallCard() {
  const { installed } = useInstall();
  const [open, setOpen] = useState(false);
  if (installed) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-campo-50 p-3 text-base font-bold text-campo-900">
        <CheckCircle2 size={22} /> App instalada en este dispositivo
      </p>
    );
  }
  return (
    <>
      <button className="btn-primary w-full min-h-16 bg-yellow-400 text-xl text-neutral-950 ring-2 ring-neutral-950" onClick={() => setOpen(true)}>
        <Smartphone size={26} /> Instalar en el celular
      </button>
      {open && <InstallSheet onClose={() => setOpen(false)} />}
    </>
  );
}
