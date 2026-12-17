import Dexie from 'dexie';

export const db = new Dexie('rodeo');

// Esquema v1
//  animals: caravana es ÚNICA (&). madre/padre guardan el número de caravana (o texto libre).
//  eventos: vacunas / tratamientos. loteId agrupa las aplicaciones hechas por lote.
db.version(1).stores({
  animals: '++id, &caravana, estado, categoria, madre, padre, createdAt',
  eventos: '++id, animalId, fecha, producto, tipo, loteId, [animalId+fecha]',
});

// Esquema v2: reproducción (servicio / tacto / parto) y pesajes
db.version(2).stores({
  animals: '++id, &caravana, estado, categoria, madre, padre, createdAt',
  eventos: '++id, animalId, fecha, producto, tipo, loteId, [animalId+fecha]',
  repro: '++id, animalId, fecha, tipo, [animalId+fecha]',
  pesajes: '++id, animalId, fecha, [animalId+fecha]',
});

// Esquema v3: ajustes (perfil del dueño y del campo), clave/valor
db.version(3).stores({
  ajustes: '&clave',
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

// ───────────── Reproducción ─────────────
export const HEMBRAS = ['Vaca', 'Vaquillona', 'Ternera'];
export const HEMBRAS_ADULTAS = ['Vaca', 'Vaquillona'];

/** tipo: 'Servicio' | 'Tacto'. Campos extra según el tipo (metodo, toro, resultado, meses). */
export async function addRepro(rec) {
  return db.repro.add({ ...rec, notas: rec.notas?.trim() || '', createdAt: new Date().toISOString() });
}

/**
 * Registra un parto. Si viene caravana de la cría (y no nació muerta) la da de alta
 * con madre y padre. Una vaquillona que pare pasa a Vaca.
 */
export async function addParto({ madreId, fecha, sexo, criaCaravana, padre, pesoNacer, dificil, muerta, notas }) {
  return db.transaction('rw', db.animals, db.repro, db.pesajes, async () => {
    const madre = await db.animals.get(madreId);
    if (!madre) throw new Error('No se encontró la madre.');
    let criaId = null;
    const car = normCaravana(criaCaravana);
    if (car && !muerta) {
      criaId = await saveAnimal({
        caravana: car,
        categoria: sexo === 'Macho' ? 'Ternero' : 'Ternera',
        raza: madre.raza,
        nacimiento: fecha,
        madre: madre.caravana,
        padre,
      });
    }
    const id = await db.repro.add({
      animalId: madreId, fecha, tipo: 'Parto', sexo, criaId, criaCaravana: car, padre: normCaravana(padre),
      pesoNacer: pesoNacer ? Number(pesoNacer) : null, dificil: !!dificil, muerta: !!muerta,
      notas: notas?.trim() || '', createdAt: new Date().toISOString(),
    });
    if (criaId && pesoNacer) await db.pesajes.add({ animalId: criaId, fecha, peso: Number(pesoNacer), notas: 'Al nacer', createdAt: new Date().toISOString() });
    if (madre.categoria === 'Vaquillona') await db.animals.update(madreId, { categoria: 'Vaca', updatedAt: new Date().toISOString() });
    return { id, criaId };
  });
}

export const deleteRepro = (id) => db.repro.delete(id);

// ───────────── Pesajes ─────────────
export async function addPesaje({ animalId, fecha, peso, notas }) {
  const kg = Number(String(peso).replace(',', '.'));
  if (!kg || kg <= 0) throw new Error('Ingresá un peso válido.');
  return db.pesajes.add({ animalId, fecha, peso: kg, notas: notas?.trim() || '', createdAt: new Date().toISOString() });
}
export const deletePesaje = (id) => db.pesajes.delete(id);

// ───────────── Perfil del campo ─────────────
export const PERFIL_VACIO = { nombre: '', campo: '', renspa: '', cuit: '', localidad: '', provincia: '', telefono: '' };

export async function getPerfil() {
  const r = await db.ajustes.get('perfil');
  return r ? { ...PERFIL_VACIO, ...r.valor } : null;
}

export async function savePerfil(p) {
  const valor = Object.fromEntries(Object.keys(PERFIL_VACIO).map((k) => [k, String(p[k] ?? '').trim()]));
  if (!valor.nombre) throw new Error('Poné el nombre del dueño.');
  if (!valor.campo) throw new Error('Poné el nombre del campo.');
  await db.ajustes.put({ clave: 'perfil', valor, updatedAt: new Date().toISOString() });
  return valor;
}
