import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useRoute } from './router';
import { BottomNav } from './components/ui';
import { ToastProvider } from './components/Toast';
import AnimalsList from './screens/AnimalsList';
import AnimalForm from './screens/AnimalForm';
import AnimalDetail from './screens/AnimalDetail';
import EventForm from './screens/EventForm';
import EventHistory from './screens/EventHistory';
import Backup from './screens/Backup';
import Cargar from './screens/Cargar';
import Manga from './screens/Manga';
import ReproForm from './screens/ReproForm';
import Reproduccion from './screens/Reproduccion';
import { Bienvenida } from './screens/Perfil';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { MovedNotice } from './components/Moved';

function Screen({ route }) {
  const [a, b, c] = route.parts;
  if (a === 'animal' && b === 'nuevo') return <AnimalForm key="nuevo" query={route.query} />;
  if (a === 'animal' && b && c === 'editar') return <AnimalForm key={`e${b}`} id={Number(b)} query={route.query} />;
  if (a === 'animal' && b) return <AnimalDetail key={b} id={Number(b)} />;
  if (a === 'vacunar') return <EventForm key={route.query.animal || 'lote'} query={route.query} />;
  if (a === 'cargar') return <Cargar />;
  if (a === 'manga' && (b === 'tacto' || b === 'pesaje')) return <Manga key={b + (route.query.animal || '')} modo={b} query={route.query} />;
  if (a === 'servicio' || a === 'parto') return <ReproForm key={a + (route.query.animal || '')} tipo={a} query={route.query} />;
  if (a === 'reproduccion') return <Reproduccion />;
  if (a === 'historial') return <EventHistory />;
  if (a === 'respaldo') return <Backup />;
  return <AnimalsList />;
}

function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const up = () => setOn(true), down = () => setOn(false);
    window.addEventListener('online', up); window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  return on;
}

export default function App() {
  const route = useRoute();
  const online = useOnline();
  // undefined = cargando, null = sin registrar
  const perfil = useLiveQuery(async () => (await db.ajustes.get('perfil')) ?? null, []);
  if (MovedNotice.active) return <ToastProvider><MovedNotice /></ToastProvider>;
  if (perfil === undefined) return null;
  if (perfil === null) return <ToastProvider><Bienvenida /></ToastProvider>;
  return (
    <ToastProvider>
      <div className="mx-auto min-h-full max-w-xl pb-[calc(84px+env(safe-area-inset-bottom))]">
        {!online && (
          <div className="flex items-center justify-center gap-2 bg-neutral-900 py-1 text-sm font-bold text-yellow-300">
            <WifiOff size={16} /> Sin conexión · todo sigue funcionando
          </div>
        )}
        <Screen route={route} />
      </div>
      <BottomNav path={route.path} />
    </ToastProvider>
  );
}
