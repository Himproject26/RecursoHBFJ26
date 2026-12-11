# DOCUMENTACIÓN TÉCNICA — PROYECTO FE360

**Proyecto:** FE360 — Aplicación local-first de recursos cristianos adventistas  
**Versión:** 1.0.0  
**Fecha:** 11/12/2026  
**Estado:** Arquitectura base — Listo para desarrollo del módulo piloto

---

## 1. RESUMEN DE REQUISITOS

FE360 es una aplicación local-first (PWA) sin anuncios que agrupa múltiples módulos de contenido cristiano adventista.

### Requisitos principales

| Requisito | Detalle |
|-----------|---------|
| **Local-first** | Todo se guarda en el almacenamiento del dispositivo, no en el servidor |
| **Sin anuncios** | Libre de publicidad |
| **Contenido offline** | Descarga para funcionamiento offline |
| **Contenido grande desde Cloudflare R2** | Bucket `archivos-fe360`, URL `https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev` |
| **No guardar lecturas en servidor** | El servidor no almacena permanentemente lecturas ni descargas |
| **Login opcional** | Solo para sincronizar datos pequeños: favoritos, historial, progreso, notas, preferencias |
| **Archivos grandes en dispositivo o Cloudflare** | Nunca en el servidor propio |
| **Sin secretos en código** | Variables de entorno y configuración segura |
| **Respeto a derechos de autor** | Créditos exactos, robots.txt, APIs, términos de uso |

### Módulos definidos

| Módulo | Descripción |
|--------|-------------|
| **Himnario** | Cantado, Instrumental, búsqueda palabra/número/frase, letras por estrofas con acordes |
| **Biblia** | Selección de versiones, búsqueda, lectura de voz, favoritos, subrayado |
| **Escuela Sabática** | Lección del día, API propia, highlights, lectura en voz alta |
| **Devoción Matutina** | Matinales niños/jóvenes/adultos/damas, sin anuncios |
| **Fe de Jesús** | Selector de lecciones, avance por usuario |
| **Las 28 Creencias** | Búsqueda por palabra/frase/título |
| **Clubes y JA** | Contenido desde mundoja.org, API propia |
| **Calendario de eventos** | Actividades del usuario, alertas |

---

## 2. INVENTARIO DE LO QUE YA EXISTE

### Archivos en el repositorio (rama `main`)

| Ruta | Tamaño | Descripción |
|------|--------|-------------|
| `.clinerules` | 896 bytes | Reglas: Cloudflare R2, no subir multimedia a GitHub |
| `.gitignore` | 171 bytes | Bloquea `*.mp3, *.wav, *.ogg, *.m4a, *.flac, *.mp4, *.zip` y `audios/` |
| `index.html` | 248 bytes | Página placeholder |
| `PROYECTOFE360.docx` | 20,567 bytes | Especificación principal del proyecto |
| `audios/.gitkeep` | 0 bytes | Placeholder carpeta audios |
| `datos/.gitkeep` | 0 bytes | Placeholder carpeta datos |
| `datos/28creencias/creencias.json` | 1,179,695 bytes | Contenido de las 28 creencias |
| `datos/28creencias/schema_creencias.json` | 1,341 bytes | Esquema de las 28 creencias |
| `datos/Fedejesus/la_fe_de_jesus.json` | 270,037 bytes | Contenido Fe de Jesús |
| `audios/Musica/Cantado/` | ~613 archivos `.mp3` | Audio himnario cantado |
| `audios/Musica/Instrumental/` | ~613 archivos `.mp3` | Audio himnario instrumental |
| `datos/Biblias/` | 2 archivos `.bi` | Biblias LBLA y RV1960 (no .json) |

### Repositorio Git

- Rama: `main`
- Último commit: `85fcb28`
- Remoto: `https://github.com/Himproject26/RecursoHBFJ26.git`
- Estado: sincronizado

---

## 3. LISTA DE LO QUE FALTA

### Documentación
- [ ] ARQUITECTURA_BASE_FE360.md
- [ ] README.md con instrucciones de instalación y desarrollo

### Código base (arquitectura reutilizable)
- [ ] `package.json` con dependencias y scripts
- [ ] `.env.example` con variables de entorno
- [ ] `app/core/config.js` — configuración y entornos
- [ ] `app/core/storage.js` — almacenamiento local (IndexedDB + localStorage)
- [ ] `app/core/api.js` — API global propia
- [ ] `app/core/module-system.js` — sistema de módulos
- [ ] `app/core/navigation.js` — navegación principal
- [ ] `app/core/theme.js` — sistema de temas
- [ ] `app/core/errors.js` — manejo de errores
- [ ] `app/services/auth.js` — login opcional
- [ ] `app/services/sync.js` — sincronización de datos pequeños
- [ ] `app/index.html` — punto de entrada de la aplicación
- [ ] `app/manifest.json` — PWA manifest
- [ ] `app/sw.js` — Service Worker

### Módulo piloto
- [ ] `app/modules/himnario/` — MÓDULO PILOTO

### Despliegue
- [ ] Cloudflare R2 bucket `archivos-fe360` configurado
- [ ] Variables de entorno para API keys

---

## 4. RIESGOS TÉCNICOS Y LEGALES

### Riesgos técnicos

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| `wrangler` no instalable en entorno actual | Alto | Instalar localmente y subir archivos manualmente |
| 1,226 archivos `.mp3` bloqueados por `.gitignore` | Medio | Subir a Cloudflare R2 por separado |
| Archivos `.bi` no son `.json` | Medio | No versionar en GitHub, servir desde Cloudflare |
| Sin backend propio definido | Alto | API global como proxy serverless + caché |
| Dependencia de fuentes externas | Alto | Caché temporal y fallback offline |

### Riesgos legales

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Derechos de autor de contenido bíblico | Alto | Créditos exactos a fuentes originales |
| Scraping masivo de sitios externos | Alto | Usar APIs oficiales, respetar robots.txt |
| Comentarios adventistas | Medio | Atribuir a github.com/adventistaio/... |
| Logos y marcas de referencia | Medio | Solo referencia, no incluir sin autorización |

---

## 5. ARQUITECTURA RECOMENDADA

### Capas

```
┌─────────────────────────────────────────────────────────────┐
│              CAPA DE PRESENTACIÓN (PWA)                      │
│  Navegación │ Sistema de módulos │ Temas UI                  │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│              CAPA DE SERVICIOS COMUNES                        │
│  API Global │ Auth opcional │ Sincronización                  │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│              CAPA DE ALMACENAMIENTO LOCAL                     │
│  IndexedDB │ localStorage │ Cache API                         │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│            CAPA DE CONTENIDO EXTERNO (R2 / Fuentes)          │
│  Cloudflare R2 │ APIs externas │ Fuentes autorizadas         │
└─────────────────────────────────────────────────────────────┘
```

### Stack tecnológico

| Capa | Tecnología | Justificación |
|------|-----------|---------------|
| Frontend | HTML5 + CSS3 + JS vanilla (ES6+) | Sin dependencias pesadas, offline |
| Almacenamiento | IndexedDB + localStorage | Grandes volúmenes offline, transaccional |
| PWA | Service Worker + Web App Manifest | Offline, instalación como app |
| API global | Node.js + Cloudflare Workers | Proxy + caché, sin servidor permanente |
| Archivos | Cloudflare R2 (`archivos-fe360`) | Multimedia y pesados |

---

## 6. ESTRUCTURA DE CARPETAS

```
RecursoHBFJ26/
├── .clinerules
├── .gitignore
├── .env.example
├── index.html
├── README.md
├── DOCUMENTACION_TECNICA_FE360.md
├── package.json
├── app/
│   ├── index.html
│   ├── manifest.json
│   ├── sw.js
│   ├── core/
│   │   ├── config.js
│   │   ├── storage.js
│   │   ├── api.js
│   │   ├── module-system.js
│   │   ├── navigation.js
│   │   ├── theme.js
│   │   └── errors.js
│   ├── services/
│   │   ├── auth.js
│   │   └── sync.js
│   ├── ui/
│   │   ├── components/
│   │   └── styles/theme.css
│   ├── assets/
│   │   ├── icons/
│   │   └── images/
│   └── modules/
│       ├── himnario/          ← MÓDULO PILOTO
│       ├── biblia/
│       ├── escuela-sabatica/
│       ├── devocion-matutina/
│       ├── fe-de-jesus/
│       ├── las-28-creencias/
│       ├── clubes-ja/
│       └── calendario/
├── datos/
│   ├── .gitkeep
│   ├── 28creencias/
│   └── Fedejesus/
└── audios/                    ← BLOQUEADO en .gitignore
    └── .gitkeep
```

---

## 7. MODELO DE DATOS LOCAL

### IndexedDB `fe360_db`

**Tabla: `modulos`** — id, nombre, version, ultimaSincronizacion, contenidoTamanio

**Tabla: `contenido_modulo`** — id, moduloId, clave, titulo, contenido, tipo, urlExterna, tamanio, descargado, fechaDescarga, actualizado

**Tabla: `favoritos`** — id, moduloId, contenidoId, fecha, sincronizado

**Tabla: `historial`** — id, moduloId, contenidoId, fechaAcceso, sincronizado

**Tabla: `progreso`** — id, moduloId, leccionId, porcentaje, completado, sincronizado

**Tabla: `configuracion`** — clave, valor, tipo

**Tabla: `notas`** — id, moduloId, contenidoId, texto, fecha, sincronizado

---

## 8. DISEÑO DE LA API GLOBAL

### Endpoints

```
GET  /api/v1/contenido/:modulo/:clave
GET  /api/v1/buscar/:modulo?q=:termino
GET  /api/v1/modulos
GET  /api/v1/modulo/:id/info
POST /api/v1/sync/favoritos
POST /api/v1/sync/historial
POST /api/v1/sync/progreso
POST /api/v1/auth/login
POST /api/v1/auth/logout
```

### Reglas

1. No almacenar permanentemente lecturas ni descargas
2. Caché temporal opcional
3. Limpieza de anuncios antes de entregar
4. Headers CORS configurados
5. Rate limiting para fuentes externas

---

## 9. SISTEMA DE LOGIN OPCIONAL

### Comportamiento

| Sin login | Con login |
|-----------|-----------|
| App funciona completamente | App funciona + sincronización |
| Datos solo en dispositivo local | Datos sincronizados (datos pequeños) |
| No se requiere cuenta | Cuenta opcional |

### Datos que se sincronizan (solo con login)

Favoritos, historial, progreso, notas, preferencias.

### Datos que NUNCA se sincronizan

Archivos de audio grandes, lecturas completas, contenido descargado.

---

## 10. ALMACENAMIENTO LOCAL Y OFFLINE

### Estrategia

1. **IndexedDB** — Base de datos principal
2. **localStorage** — Configuración y preferencias
3. **Cache API (Service Worker)** — Recursos estáticos
4. **File System Access API** — Exportar/importar datos

### Funcionamiento offline

- Conexión: obtener contenido fresco y guardar en IndexedDB
- Sin conexión: servir desde IndexedDB
- Sin datos: mostrar "Contenido no disponible offline"

---

## 11. SINCRONIZACIÓN DE FAVORITOS, HISTORIAL Y PROGRESO

Solo datos pequeños, bajo demanda, cola para cuando no hay conexión, resolución por dispositivo más reciente.

---

## 12. INTEGRACIÓN CON CLOUDFLARE

### Bucket R2: `archivos-fe360`

| Tipo | Ruta en R2 |
|------|-----------|
| Audio himnario | `audios/himnario/cantado/` |
| Audio himnario | `audios/himnario/instrumental/` |
| Biblia | `biblias/` |
| Contenido módulos | `contenido/:modulo/` |

### URL pública base

```
https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev
```

### Comando para subir

```bash
npx wrangler r2 object put archivos-fe360/NOMBRE_LIMPIO --file="RUTA_ORIGEN" --remote
```

### Reglas

- NUNCA subir multimedia a GitHub
- Solo `.json` ligeros a `/datos` en GitHub (`https://pages.dev`)
- Enlaces R2: `https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev`

---

## 13. PLAN DE DESARROLLO POR FASES

| Fase | Objetivo | Módulos |
|------|----------|---------|
| **Fase 1** | Arquitectura base + módulo piloto | Himnario |
| **Fase 2** | Módulos principales | Biblia, Escuela Sabática, Devoción Matutina |
| **Fase 3** | Módulos complementarios | Fe de Jesús, 28 Creencias, Clubes y JA, Calendario |
| **Fase 4** | Login y sincronización | Auth opcional, sync de datos pequeños |
| **Fase 5** | Optimización y despliegue | R2, GitHub Pages, pruebas finales |

---

## 14. CRITERIOS DE ACEPTACIÓN Y PRUEBAS

### Módulo piloto: Himnario

| Criterio | Método |
|----------|--------|
| App sin anuncios | Inspección visual |
| Búsqueda palabra/número/frase | Pruebas unitarias y manuales |
| Letras por estrofas con acordes | Prueba visual |
| Descarga offline | Modo avión |
| Almacenamiento local | Verificación IndexedDB |
| Audio desde Cloudflare R2 | Verificación de URLs |
| `.mp3` no en GitHub | Verificación `.gitignore` |
| Créditos a fuentes | Página de créditos |
| Login opcional | Prueba sin autenticarse |
| Sin secretos en código | Revisión de código |

### Pruebas técnicas

1. `npm run build` completa sin errores
2. Modo avión: app funciona con contenido descargado
3. IndexedDB contiene datos esperados
4. Enlaces de audio apuntan a R2
5. Todas las fuentes tienen atribución

---

## ARCHIVOS CREADOS EN ESTA SESIÓN

| Archivo | Descripción |
|---------|-------------|
| `DOCUMENTACION_TECNICA_FE360.md` | Auditoría completa y arquitectura |

## ARCHIVOS QUE FALTAN POR CREAR

| Archivo | Descripción |
|---------|-------------|
| `package.json` | Dependencias y scripts |
| `.env.example` | Variables de entorno |
| `app/core/config.js` | Configuración y entornos |
| `app/core/storage.js` | Almacenamiento local |
| `app/core/api.js` | API global |
| `app/core/module-system.js` | Sistema de módulos |
| `app/core/navigation.js` | Navegación principal |
| `app/core/theme.js` | Sistema de temas |
| `app/core/errors.js` | Manejo de errores |
| `app/services/auth.js` | Login opcional |
| `app/services/sync.js` | Sincronización |
| `app/index.html` | Punto de entrada |
| `app/modules/himnario/` | Módulo piloto |

## PRERREQUISITOS

1. Cloudflare R2 bucket `archivos-fe360` configurado
2. `wrangler` instalado localmente
3. Variables de entorno para API keys
4. Repositorio GitHub sincronizado

## PRIMER MÓDULO PILOTO

**Módulo Himnario** — Primero porque ya tiene contenido de audio y datos JSON, permite probar almacenamiento offline, búsqueda y reproducción.

**Próximo paso:** Crear `package.json`, `.env.example`, y los archivos de la arquitectura base antes de desarrollar el módulo piloto Himnario.