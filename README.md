# Rodeo — Gestión ganadera offline

PWA *offline-first* para gestionar caravanas, genealogía y sanidad desde el celular, sin internet.

**Stack:** React 19 · Tailwind CSS 4 · Lucide · Dexie (IndexedDB) · vite-plugin-pwa (Workbox)

## Uso

```bash
npm install
npm run dev        # desarrollo (el Service Worker sólo se activa en build)
npm run build      # genera dist/ con SW + manifest
npm run preview    # prueba el build en http://localhost:4173
npm run deploy     # compila y publica en Netlify (https://rodeo-campo.netlify.app)
```

**Dirección oficial:** https://rodeo-campo.netlify.app — la vieja (`gianrrizzotti-ctrl.github.io/rodeo-offline`)
sólo muestra un aviso de mudanza para bajar la copia y abrir la nueva (`npm run deploy:aviso-github`).

## Instalar en el celular

Un Service Worker necesita **HTTPS** (o localhost). Subí la carpeta `dist/` a cualquier hosting estático
gratuito (Netlify Drop, Vercel, GitHub Pages, Cloudflare Pages). Abrí la URL una vez con internet en el
celular → menú del navegador → **"Instalar app" / "Agregar a pantalla de inicio"**. Desde ahí abre y funciona
sin conexión. Los datos quedan sólo en el teléfono.

## Arquitectura

```
src/
  db.js                 Esquema Dexie + operaciones (alta/edición, baja lógica, eventos por lote)
  router.js             Router por hash (#/animal/3): sin servidor, compatible con "atrás" de Android
  App.jsx               Shell: rutas, barra inferior, aviso "sin conexión"
  lib/
    backup.js           Exportar/importar JSON, exportar CSV (separador ";" + BOM para Excel en español)
    format.js           Fechas, edad
  components/
    ui.jsx              Header, BottomNav, Field, Segmented, EstadoBadge, Empty
    CaravanaInput.jsx   Autocompletado de madre/padre (o texto libre)
    AnimalPicker.jsx    Selector múltiple con buscador y filtro por categoría (lotes)
    Toast.jsx           Avisos de confirmación / error
  screens/
    AnimalsList.jsx     Buscador por caravana + filtro por estado
    AnimalForm.jsx      Alta / edición
    AnimalDetail.jsx    Ficha: datos, genealogía (madre, padre, hijos), historial sanitario, baja
    EventForm.jsx       Vacuna/tratamiento individual o por lote
    EventHistory.jsx    Historial filtrable por producto, fechas y caravana
    Backup.jsx          Copia de seguridad
```

### Modelo de datos (IndexedDB `rodeo`)

| Tabla | Campos clave |
|---|---|
| `animals` | `id`, `caravana` (única), `nombre`, `categoria`, `raza`, `nacimiento`, `madre`, `padre`, `estado` (Activo/Vendido/Muerto), `fechaBaja`, `observaciones` |
| `eventos` | `id`, `animalId`, `fecha`, `tipo`, `producto`, `dosis`, `notas`, `loteId` (agrupa aplicaciones por lote) |
| `repro` | `id`, `animalId`, `fecha`, `tipo` (Servicio / Tacto / Parto) y según el tipo: `metodo`, `toro`, `resultado`, `meses`, `sexo`, `criaId`, `pesoNacer`, `dificil`, `muerta` |
| `pesajes` | `id`, `animalId`, `fecha`, `peso` (kg) |

El estado reproductivo (Preñada / Vacía / Sin tacto) no se guarda: se calcula del último tacto y los partos posteriores
(`src/lib/repro.js`). Un parto deja a la hembra "Sin tacto" hasta el próximo tacto.

`madre`/`padre` guardan el número de caravana: si coincide con un animal cargado se vincula (y aparece como hijo
en su ficha); si no, queda como texto libre (ej. pajuela de inseminación). Al cambiar una caravana, se actualizan
las referencias de sus hijos.

Las fechas se guardan como `AAAA-MM-DD`. Para agregar campos en el futuro, sumá `db.version(2).stores(...)` en `db.js`.
