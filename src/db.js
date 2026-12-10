import Dexie from 'dexie';

export const db = new Dexie('rodeo');

// Esquema v1
//  animals: caravana es ÚNICA (&). madre/padre guardan el número de caravana (o texto libre).
//  eventos: vacunas / tratamientos. loteId agrupa las aplicaciones hechas por lote.
db.version(1).stores({
  animals: '++id, &caravana, estado, categoria, madre, padre, createdAt',
  eventos: '++id, animalId, fecha, producto, tipo, loteId, [animalId+fecha]',
});

export const CATEGORIAS = ['Vaca', 'Toro', 'Vaquillona', 'Novillo', 'Ternero', 'Ternera'];
export const ESTADOS = ['Activo', 'Vendido', 'Muerto'];
export const TIPOS_EVENTO = ['Vacuna', 'Tratamiento', 'Desparasitación', 'Otro'];

export const normCaravana = (s) => String(s ?? '').trim().toUpperCase();

/** Crea o actualiza un animal. Si cambia la caravana, actualiza las referencias de sus hijos. */
export async function saveAnimal(data, id) {
  const now = new Date().toISOString();
  const animal = {
    caravana: normCaravana(data.caravana),
    nombre: data.nombre?.trim() || '',
    categoria: data.categoria || '',
    raza: data.raza?.trim() || '',
    nacimiento: data.nacimiento || '',
    madre: normCaravana(data.madre),
    padre: normCaravana(data.padre),
    observaciones: data.observaciones?.trim() || '',
    estado: data.estado || 'Activo',
    fechaBaja: data.fechaBaja || '',
    updatedAt: now,
  };
  if (!animal.caravana) throw new Error('El número de caravana es obligatorio.');

  return db.transaction('rw', db.animals, async () => {
    const dup = await db.animals.where('caravana').equals(animal.caravana).first();
    if (dup && dup.id !== id) throw new Error(`Ya existe un animal con la caravana ${animal.caravana}.`);

    if (id) {
      const prev = await db.animals.get(id);
      await db.animals.update(id, animal);
      if (prev && prev.caravana !== animal.caravana) {
        await db.animals.where('madre').equals(prev.caravana).modify({ madre: animal.caravana });
        await db.animals.where('padre').equals(prev.caravana).modify({ padre: animal.caravana });
      }
      return id;
    }
    return db.animals.add({ ...animal, createdAt: now });
  });
}

export async function setEstado(id, estado, fechaBaja = '') {
  await db.animals.update(id, { estado, fechaBaja: estado === 'Activo' ? '' : fechaBaja, updatedAt: new Date().toISOString() });
}

/** Registra un evento sanitario para uno o varios animales (lote). */
export async function addEventos({ animalIds, fecha, tipo, producto, dosis, notas }) {
  if (!animalIds?.length) throw new Error('Seleccioná al menos un animal.');
  if (!producto?.trim()) throw new Error('Indicá el producto / vacuna.');
  const loteId = animalIds.length > 1 ? (crypto.randomUUID?.() ?? String(Date.now())) : '';
  const now = new Date().toISOString();
  const rows = animalIds.map((animalId) => ({
    animalId, fecha, tipo, producto: producto.trim(), dosis: dosis?.trim() || '', notas: notas?.trim() || '', loteId, createdAt: now,
  }));
  await db.eventos.bulkAdd(rows);
  return rows.length;
}

export const deleteEvento = (id) => db.eventos.delete(id);

/** Pide al navegador que no borre los datos si falta espacio. */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch { /* noop */ }
}
