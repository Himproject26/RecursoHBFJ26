/**
 * build-data.mjs — Convierte los datos REALES de /datos a formato consumible por la app.
 * Genera: app/data/himnario.json, creencias.json, fe-de-jesus.json, biblia-*.json
 *
 * Uso:  node scripts/build-data.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'app', 'data');
fs.mkdirSync(OUT, { recursive: true });

// --- Nombres de los 66 libros (orden canónico) ---
const LIBROS = [
  'Génesis','Éxodo','Levítico','Números','Deuteronomio','Josué','Jueces','Rut',
  '1 Samuel','2 Samuel','1 Reyes','2 Reyes','1 Crónicas','2 Crónicas','Esdras',
  'Nehemías','Ester','Job','Salmos','Proverbios','Eclesiastés','Cantares',
  'Isaías','Jeremías','Lamentaciones','Ezequiel','Daniel','Oseas','Joel','Amós',
  'Abdías','Jonás','Miqueas','Nahúm','Habacuc','Sofonías','Hageo','Zacarías',
  'Malaquías','Mateo','Marcos','Lucas','Juan','Hechos','Romanos','1 Corintios',
  '2 Corintios','Gálatas','Efesios','Filipenses','Colosenses','1 Tesalonicenses',
  '2 Tesalonicenses','1 Timoteo','2 Timoteo','Tito','Filemón','Hebreos','Santiago',
  '1 Pedro','2 Pedro','1 Juan','2 Juan','3 Juan','Judas','Apocalipsis'
];

function writeJSON(file, obj) {
  const full = path.join(OUT, file);
  fs.writeFileSync(full, JSON.stringify(obj), 'utf8');
  const kb = (fs.statSync(full).size / 1024).toFixed(0);
  console.log(`  ✓ ${file} (${kb} KB)`);
}

// ============ 1. HIMNARIO ============
function buildHimnario() {
  const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'datos', 'Himnario', 'himnos.json'), 'utf8'));
  const himnos = src.hymns.map((h) => ({
    id: `him-${String(h.number).padStart(3, '0')}`,
    numero: h.number,
    titulo: h.title,
    referencia: h.bibleReference || '',
    acapella: !!h.hasAcapella,
    // Versos: cada verso con sus estrofas de contenido
    versos: (h.verses || []).map((v) => ({
      numero: v.number,
      estrofas: (v.contents || []).map((c) => c.content),
    })),
    // Enlaces de audio (fuente original + R2 local 001.mp3)
    audioOriginal: h.mp3Url || '',
    audioOriginalInstr: h.mp3UrlInstr || '',
    audioR2Cantado: `Musica/Cantado/${String(h.number).padStart(3, '0')}.mp3`,
    audioR2Instrumental: `Musica/Instrumental/${String(h.number).padStart(3, '0')}.mp3`,
  }));
  writeJSON('himnario.json', { modulo: 'himnario', total: himnos.length, himnos });
}

// ============ 2. 28 CREENCIAS ============
function buildCreencias() {
  const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'datos', '28creencias', 'creencias.json'), 'utf8'));
  // Aplanar creencias manteniendo categoría
  const creencias = [];
  for (const cat of src.categorias || []) {
    for (const cr of cat.creencias || []) {
      creencias.push({
        categoria: cat.nombre,
        categoriaId: cat.id,
        numero: cr.numero,
        titulo: cr.titulo,
        declaracion: cr.declaracion || '',
        contenido: cr.contenido || '',
        citas: cr.citas_biblicas || [],
      });
    }
  }
  creencias.sort((a, b) => (a.numero || 0) - (b.numero || 0));
  writeJSON('creencias.json', {
    modulo: 'las-28-creencias',
    titulo: src.titulo,
    total: creencias.length,
    categorias: (src.categorias || []).map((c) => c.nombre),
    creencias,
  });
}

// ============ 3. FE DE JESÚS ============
function buildFeDeJesus() {
  const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'datos', 'Fedejesus', 'la_fe_de_jesus.json'), 'utf8'));
  const lecciones = (src.lecciones || []).map((l) => ({
    numero: l.numero,
    titulo: l.titulo,
    origen: l.url_origen || '',
    preguntas: (l.preguntas || []).map((p) => ({
      numero: p.numero_pregunta,
      pregunta: p.pregunta || '',
      cita: p.cita_biblica || '',
      respuesta: p.respuesta || '',
    })),
  }));
  writeJSON('fe-de-jesus.json', {
    modulo: 'fe-de-jesus',
    titulo: src.titulo,
    autor: src.autor || '',
    licencia: src.licencia || '',
    total: lecciones.length,
    lecciones,
  });
}

// ============ 4. BIBLIA (parser .bi) ============
function parseBI(filePath) {
  const txt = fs.readFileSync(filePath, 'utf8');
  const libros = {}; // num -> { nombre, capitulos: { num: [versos] } }
  for (const line of txt.split(/\r?\n/)) {
    if (!line) continue;
    const idx = line.indexOf('|');
    if (idx < 0) continue;
    const parts = line.split('|');
    if (parts.length < 4) continue;
    const libro = parseInt(parts[0], 10);
    const cap = parseInt(parts[1], 10);
    const ver = parseInt(parts[2], 10);
    const texto = parts.slice(3).join('|').trim();
    if (!libro || !cap || !ver) continue;
    if (!libros[libro]) libros[libro] = { numero: libro, nombre: LIBROS[libro - 1] || `Libro ${libro}`, capitulos: {} };
    if (!libros[libro].capitulos[cap]) libros[libro].capitulos[cap] = [];
    libros[libro].capitulos[cap].push({ v: ver, t: texto });
  }
  return Object.values(libros).sort((a, b) => a.numero - b.numero);
}

function buildBiblia(fichero, id, nombre, testamento) {
  const libros = parseBI(fichero);
  writeJSON(`biblia-${id}.json`, {
    modulo: 'biblia',
    version: nombre,
    id,
    testamentoInfo: testamento,
    totalLibros: libros.length,
    libros,
  });
}

console.log('Construyendo datos reales de FE360...\n');
buildHimnario();
buildCreencias();
buildFeDeJesus();

const rv = path.join(ROOT, 'temp_bi', 'rv', 'Reina Valera 1960 - RV1960.bi');
if (fs.existsSync(rv)) buildBiblia(rv, 'rv1960', 'Reina Valera 1960');

const lbla = path.join(ROOT, 'temp_bi', 'lbla', 'La Biblia de las Américas - LBLA.bi');
if (fs.existsSync(lbla)) buildBiblia(lbla, 'lbla', 'La Biblia de las Américas');

console.log('\n✓ Datos generados en app/data/');
