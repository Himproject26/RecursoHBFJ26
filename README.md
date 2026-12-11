# FE360 — Aplicación Local-First de Recursos Cristianos Adventistas

## 📱 Generar el APK (Android)

FE360 está construida como una **PWA (Progressive Web App)** y se empaqueta como APK nativo usando **Capacitor**. Sigue estos pasos en tu computadora local:

### Prerrequisitos

1. **Node.js** instalado (v18 o superior)
2. **Android Studio** instalado con el SDK de Android
3. **Java JDK 11 o superior**
4. Una cuenta de **Cloudflare** con el bucket R2 `archivos-fe360` configurado

### Paso 1: Instalar dependencias

```bash
cd C:\Users\OEM\Documents\RecursoHBFJ26
npm install
```

### Paso 2: Configurar variables de entorno

Copia el archivo de ejemplo y completa tus valores:

```bash
copy .env.example .env
```

Edita `.env` y agrega tus claves de Cloudflare R2 (opcional para desarrollo local):

```
R2_BUCKET_NAME=archivos-fe360
R2_PUBLIC_URL=https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev
R2_ACCOUNT_ID=tu_account_id
R2_ACCESS_KEY_ID=tu_access_key
R2_SECRET_ACCESS_KEY=tu_secret_key
```

> ⚠️ **Nunca subas el archivo `.env` a GitHub.** Está en `.gitignore`.

### Paso 3: Inicializar Capacitor (solo la primera vez)

```bash
npm run cap:init
npm run cap:add:android
```

### Paso 4: Sincronizar la web con el proyecto nativo

```bash
npm run cap:copy
npm run cap:sync
```

### Paso 5: Abrir en Android Studio y generar el APK

```bash
npm run cap:open:android
```

Luego en Android Studio:
1. Espera a que se sincronice Gradle
2. Ve a **Build → Build Bundle(s) / APK(s) → Build APK(s)**
3. El APK se generará en: `android/app/build/outputs/apk/debug/app-debug.apk`

### Paso 6: Instalar en tu dispositivo

```bash
# Opción A: Instalar directamente desde Android Studio
# Opción B: Copiar el APK al teléfono e instalarlo
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 🏗️ Arquitectura de la App

| Capa | Tecnología | Propósito |
|------|-----------|-----------|
| Frontend | HTML5 + CSS3 + JS Vanilla (ES6+) | Interfaz moderna, sin dependencias pesadas |
| PWA | Service Worker + Web App Manifest | Offline, instalable como app |
| Almacenamiento | IndexedDB + localStorage | Datos en el dispositivo, no en la nube |
| Multimedia | Cloudflare R2 (`archivos-fe360`) | Audio y archivos pesados |
| Empaque | Capacitor + Android Studio | Generación de APK nativo |

---

## 🎯 Principios de Diseño

- **Local-first:** Todo se guarda en el dispositivo del usuario
- **Sin anuncios:** La app está completamente libre de publicidad
- **Funciona offline:** Service Worker cachea recursos estáticos
- **Login opcional:** Solo para sincronizar favoritos, historial, progreso
- **Sin secretos en código:** Variables de entorno en `.env`
- **Respeto a derechos de autor:** Créditos a fuentes originales

---

## 📁 Estructura del Proyecto

```
RecursoHBFJ26/
├── app/
│   ├── index.html          # Entrada principal PWA
    ├── styles.css           # Estilos modernos (glassmorphism)
    ├── app.js               # Lógica de navegación y módulos
    ├── manifest.json        # PWA manifest
    ├── sw.js                # Service Worker (offline)
    ├── capacitor.config.ts  # Configuración Capacitor
    ├── assets/icons/        # Iconos de la app
    └── modules/himnario/    # Módulo piloto
├── datos/
│   └── 28creencias/         # Datos JSON ligeros (GitHub)
├── audios/                  # BLOQUEADO en .gitignore (va a R2)
├── .clinerules              # Reglas permanentes
├── .gitignore               # Bloquea multimedia en GitHub
├── .env.example             # Variables de entorno (ejemplo)
├── package.json             # Dependencias y scripts
├── DOCUMENTACION_TECNICA_FE360.md
└── README.md
```

---

## 🚀 Módulos Planificados

1. **Himnario** (Piloto) — Cantado, Instrumental, búsqueda, letras con acordes
2. **Biblia** — Versiones, búsqueda, lectura de voz
3. **Escuela Sabática** — Lección del día, API propia
4. **Devoción Matutina** — Matinales, sin anuncios
5. **Fe de Jesús** — Lecciones, avance por usuario
6. **Las 28 Creencias** — Búsqueda por palabra/frase/título
7. **Clubes y JA** — Contenido desde mundoja.org
8. **Calendario** — Eventos y alertas

---

## ⚠️ Notas Importantes

- Los archivos `.mp3` y otros multimedia **NUNCA** se suben a GitHub
- Los archivos de audio se sirven desde Cloudflare R2
- Solo los `.json` ligeros van a `/datos` en GitHub
- El APK se genera localmente con Android Studio, no en este repositorio
