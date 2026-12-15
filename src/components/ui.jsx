import { ArrowLeft, Beef, PlusCircle, ClipboardList, HardDriveDownload } from 'lucide-react';
import { goBack, navigate } from '../router';
import { estadoColor } from '../lib/format';

export function Header({ title, back, right }) {
  return (
    <header className="safe-top sticky top-0 z-20 bg-campo-900 text-white shadow-md">
      <div className="flex min-h-16 items-center gap-2 px-3">
        {back && (
          <button onClick={() => goBack(back)} className="-ml-1 flex h-12 w-12 items-center justify-center rounded-xl active:bg-white/20" aria-label="Volver">
            <ArrowLeft size={30} strokeWidth={2.5} />
          </button>
        )}
        <h1 className="flex-1 truncate text-2xl font-black tracking-tight">{title}</h1>
        {right}
      </div>
    </header>
  );
}

const TABS = [
  { to: '/', match: (p) => p === '/' || p.startsWith('/animal') || p.startsWith('/reproduccion'), label: 'Rodeo', Icon: Beef },
  { to: '/cargar', match: (p) => /^\/(cargar|vacunar|manga|servicio|parto)/.test(p), label: 'Cargar', Icon: PlusCircle },
  { to: '/historial', match: (p) => p.startsWith('/historial'), label: 'Historial', Icon: ClipboardList },
  { to: '/respaldo', match: (p) => p.startsWith('/respaldo'), label: 'Respaldo', Icon: HardDriveDownload },
];

export function BottomNav({ path }) {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t-2 border-neutral-900 bg-white">
      <div className="mx-auto grid max-w-xl grid-cols-4">
        {TABS.map(({ to, match, label, Icon }) => {
          const active = match(path);
          return (
            <button
              key={to}
              onClick={() => navigate(to)}
              className={`flex min-h-[68px] flex-col items-center justify-center gap-0.5 text-sm font-bold ${active ? 'bg-yellow-300 text-neutral-950' : 'text-neutral-800'}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={28} strokeWidth={active ? 2.75 : 2.25} />
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function EstadoBadge({ estado }) {
  return <span className={`inline-block rounded-lg px-2.5 py-1 text-sm font-bold ${estadoColor[estado] || 'bg-neutral-300'}`}>{estado}</span>;
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && <Icon size={56} className="mb-3 text-neutral-500" />}
      <p className="text-xl font-bold">{title}</p>
      {children && <div className="mt-2 text-neutral-700">{children}</div>}
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-neutral-700">{hint}</span>}
    </label>
  );
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="grid gap-1 rounded-xl border-2 border-neutral-900 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-12 rounded-lg px-2 text-base font-bold ${value === o.value ? 'bg-campo-900 text-white' : 'text-neutral-900'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
