# WARSET PR

**Un set a la muerte.** El único rival sos vos de ayer.

App de registro de entrenamiento (PWA) en español, pensada para el celular:
- Sin cuentas, sin anuncios y sin servidor propio: todo queda en el teléfono.
- Funciona **offline** después de la primera carga.
- Se instala en Android desde Chrome como una app más.

## Qué hace

- **Rutinas por músculo** (no por días fijos). Cada rutina tiene un **ejercicio principal**, que es el que se mide en cada entrenamiento.
- **Plantillas clásicas** editables: Full Body, Torso / Pierna, Push / Pull / Legs y Arnold Split. También podés armar rutinas de cero.
- **Series**: aproximación 50 %, aproximación 80 %, series de trabajo, marcar al fallo, **rest-pause** (pausa configurable + reps extra) y **drop set** (peso y reps extra). El fallo, rest-pause y drop set son extras que se anotan pero no cambian el resultado.
- **Descanso** configurable por ejercicio (60 / 120 / 180 s, con −15 / +15 / saltar), campana y vibración al terminar.
- **Resultado**: compara tu mejor serie de trabajo contra tu última marca del ejercicio principal con una tolerancia de ±2 %:
  - **Mejoraste** / **Igualaste** / **Bajaste**.
  - La primera vez no hay comparación: queda como **PR inicial**.
- **Récord**: balance de entrenamientos, PRs por ejercicio, últimos 10 entrenamientos y las últimas 3 marcas de cada ejercicio.
- **Unidades** kg o lb, biblioteca de ejercicios con imágenes (86 populares offline + el resto desde CDN con caché), backup JSON para exportar e importar.

## Probar en la PC

La app son archivos estáticos: necesita servirse por HTTP (no alcanza con abrir `index.html` con doble clic).

**Opción fácil (Windows):** hacé doble clic en `iniciar-servidor.bat` y abrí `http://localhost:5173/` en Chrome.

**Opción manual:** con Node instalado (o el Node portable si lo tenés a mano):

```bash
node scripts/serve.mjs 5173
```

El servidor muestra también la dirección para probar desde el celular en la misma Wi-Fi.
Ojo: en el celular, por `http://192.168.x.x` la app se ve y se usa, pero Chrome no habilita la instalación ni el modo offline porque no es HTTPS. Para la PWA completa usá la URL publicada.

## Publicar gratis con Netlify Drop

1. Entrá a <https://app.netlify.com/drop> y creá una cuenta gratis (con email o GitHub).
2. Arrastrá **esta carpeta completa** (la que contiene `index.html`) al recuadro de Netlify Drop.
3. Esperá unos segundos: Netlify te da una URL tipo `https://algo-random.netlify.app`.
4. Opcional: entrá al sitio → *Site configuration* → *Change site name* y poné un nombre lindo (por ejemplo `warset-pr`).
5. Abrí esa URL en el celular y compartila por WhatsApp.

Alternativa similar: **Cloudflare Pages** → *Workers & Pages* → *Create* → *Pages* → *Upload assets* y subir la carpeta.

## Instalar en Android

1. Abrí la URL publicada en **Chrome**.
2. Menú ⋮ → **Instalar aplicación** (o **Agregar a pantalla de inicio**).
3. Listo: aparece el icono de WARSET PR y se abre a pantalla completa, sin barra del navegador.
4. La primera vez necesita internet para descargar la biblioteca e imágenes (unos 11 MB). Después funciona sin conexión.

## Compartir por WhatsApp

Pasale el link `https://tu-sitio.netlify.app` por WhatsApp: el que lo abra en Chrome va a poder instalarlo igual que vos. Cada persona guarda sus propios datos en su teléfono.

## Respaldo de datos

En **Ajustes → Respaldo** podés exportar un archivo JSON con perfil, rutinas, historial y PRs, e importarlo en otro teléfono. Importar un backup reemplaza los datos actuales.

## Si cambiás el código

- Después de tocar `index.html`, `css/`, `js/`, `fonts/`, `icons/` o `data/`, regenerá el service worker:

```bash
node scripts/build-sw.mjs
```

Eso actualiza `sw-manifest.js` y cambia la versión del caché, para que los celulares que ya tienen la app instalada bajen la versión nueva en la próxima visita.
- Volvé a subir la carpeta a Netlify (arrastrándola de nuevo en *Deploys* del sitio) y avisá que hay que abrir la app con conexión una vez para actualizar.

## Estructura

```
index.html            entrada de la PWA
css/app.css           estilos
js/                   lógica y vistas (ES modules, sin build)
data/exercises.json   biblioteca (897 ejercicios, 86 curados en español)
data/img/             imágenes offline de los ejercicios populares
fonts/  icons/        fuentes e iconos locales
sw.js  sw-manifest.js service worker y lista de precache generada
scripts/              utilidades de desarrollo (servidor, build de datos y de SW)
```
