import { useEffect, useState } from 'react';
import { useRef } from 'react';
import { Save, Beef, Upload } from 'lucide-react';
import { importJSON } from '../lib/backup';
import { getPerfil, savePerfil, PERFIL_VACIO } from '../db';
import { Field } from '../components/ui';
import { useToast } from '../components/Toast';

const PROVINCIAS = ['Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'];

/** Formulario del perfil del dueño y del campo. Se usa en el registro inicial y para editar. */
export function PerfilForm({ onSaved, submitLabel = 'Guardar' }) {
  const toast = useToast();
  const [f, setF] = useState(null);
  useEffect(() => { getPerfil().then((p) => setF(p || PERFIL_VACIO)); }, []);
  if (!f) return null;
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    try { const p = await savePerfil(f); onSaved?.(p); } catch (err) { toast(err.message, 'error'); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Nombre del dueño *">
        <input className="input" value={f.nombre} onChange={set('nombre')} autoComplete="name" required />
      </Field>
      <Field label="Nombre del campo / establecimiento *">
        <input className="input" value={f.campo} onChange={set('campo')} required placeholder="Ej: El Cielo" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="RENSPA">
          <input className="input" value={f.renspa} onChange={set('renspa')} placeholder="00.000.0.00000/00" />
        </Field>
        <Field label="CUIT">
          <input className="input" value={f.cuit} onChange={set('cuit')} inputMode="numeric" placeholder="20-12345678-9" />
        </Field>
      </div>
      <Field label="Localidad / partido">
        <input className="input" value={f.localidad} onChange={set('localidad')} />
      </Field>
      <Field label="Provincia">
        <select className="input" value={f.provincia} onChange={set('provincia')}>
          <option value="">—</option>
          {PROVINCIAS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </Field>
      <Field label="Teléfono">
        <input className="input" type="tel" value={f.telefono} onChange={set('telefono')} autoComplete="tel" />
      </Field>
      <button type="submit" className="btn-primary min-h-16 w-full text-xl"><Save size={26} /> {submitLabel}</button>
    </form>
  );
}

/** Pantalla de bienvenida: aparece hasta que se registra el dueño y el campo. */
export function Bienvenida({ onDone }) {
  const toast = useToast();
  const fileRef = useRef();
  async function restaurar(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const r = await importJSON(file);
      toast(`Restaurado: ${r.animals} animales`);
    } catch (err) { toast(err.message, 'error'); }
  }
  return (
    <div className="mx-auto min-h-full max-w-xl bg-white">
      <div className="safe-top bg-campo-900 px-5 pb-6 pt-8 text-white">
        <Beef size={48} className="mb-2 text-yellow-300" />
        <h1 className="text-3xl font-black">Bienvenido a Rodeo</h1>
        <p className="mt-1 text-lg">Registrá tus datos y los de tu campo para empezar.</p>
      </div>
      <div className="p-5 pb-10">
        <PerfilForm onSaved={onDone} submitLabel="Empezar" />
        <p className="mt-4 text-center text-sm text-neutral-700">Los datos quedan sólo en este teléfono. No se necesita internet ni contraseña.</p>
        <div className="mt-8 border-t-2 border-neutral-200 pt-6">
          <p className="mb-2 text-lg font-bold">¿Ya usabas la app en otro teléfono o dirección?</p>
          <button type="button" className="btn-secondary w-full" onClick={() => fileRef.current.click()}><Upload size={24} /> Restaurar desde una copia</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={restaurar} />
          <p className="mt-1 text-sm text-neutral-700">Si la copia es vieja y no trae los datos del campo, después te los pide.</p>
        </div>
      </div>
    </div>
  );
}
