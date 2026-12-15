import { Syringe, Scale, HeartPulse, Baby, Heart, Plus } from 'lucide-react';
import { navigate } from '../router';
import { Header } from '../components/ui';

const OPCIONES = [
  { to: '/vacunar', Icon: Syringe, titulo: 'Vacuna / tratamiento', sub: 'Individual o por lote' },
  { to: '/manga/tacto', Icon: HeartPulse, titulo: 'Tacto', sub: 'Preñada o vacía, una tras otra' },
  { to: '/manga/pesaje', Icon: Scale, titulo: 'Pesaje', sub: 'Caravana y kilos, una tras otra' },
  { to: '/servicio', Icon: Heart, titulo: 'Servicio', sub: 'Toro o inseminación' },
  { to: '/parto', Icon: Baby, titulo: 'Parto', sub: 'Da de alta la cría con su madre' },
  { to: '/animal/nuevo', Icon: Plus, titulo: 'Animal nuevo', sub: 'Alta de caravana' },
];

export default function Cargar() {
  return (
    <>
      <Header title="Cargar" />
      <div className="grid grid-cols-2 gap-3 p-4">
        {OPCIONES.map(({ to, Icon, titulo, sub }) => (
          <button key={to} onClick={() => navigate(to)}
            className="flex min-h-36 flex-col items-start justify-between rounded-2xl border-2 border-neutral-900 bg-white p-4 text-left active:bg-yellow-200">
            <Icon size={36} strokeWidth={2.25} className="text-campo-900" />
            <div>
              <div className="text-lg font-black leading-tight">{titulo}</div>
              <div className="text-sm leading-snug text-neutral-700">{sub}</div>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
