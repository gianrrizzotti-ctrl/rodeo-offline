import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null);
  const show = useCallback((text, type = 'ok') => {
    setMsg({ text, type, key: Date.now() });
    setTimeout(() => setMsg((m) => (m && m.text === text ? null : m)), 3200);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      {msg && (
        <div key={msg.key} className="pointer-events-none fixed inset-x-3 bottom-24 z-50 mx-auto max-w-lg">
          <div className={`flex items-center gap-3 rounded-2xl px-4 py-4 text-lg font-bold text-white shadow-2xl ${msg.type === 'error' ? 'bg-red-700' : 'bg-neutral-950'}`}>
            {msg.type === 'error' ? <AlertTriangle size={26} /> : <CheckCircle2 size={26} className="text-yellow-300" />}
            {msg.text}
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
