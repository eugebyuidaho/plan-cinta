# Plan en Cinta — cómo tenerla como app en el celular

Esta es una app web instalable (PWA): se guarda en la pantalla de inicio con su
ícono, abre a pantalla completa y funciona sin internet. Tus datos (días marcados,
peso y calorías) quedan guardados en tu propio teléfono.

## Archivos
- `index.html` — la app
- `manifest.webmanifest`, `sw.js` — para que se instale y funcione offline
- `icon-192.png`, `icon-512.png`, `icon-180.png` — el ícono

Todos tienen que quedar **juntos en la misma carpeta**.

El plan arranca el **lunes 20/07/2026** (semana 1 = 20/07 al 26/07; entrenás lunes a sábado,
domingo libre). Los pesos se cargan en **libras** y podés escribir con coma (194,9) o punto (194.9).
Si querés otro inicio,
abrí `index.html` y cambiá la línea `var START_DATE="2026-07-22";`.

## Publicarla con GitHub Pages (gratis, recomendado)
Ya usás GitHub, así que es directo:
1. Creá un repo nuevo, por ejemplo `plan-cinta`.
2. Subí los 6 archivos a la raíz del repo (arrastrándolos en "Add file → Upload files", o con git).
3. En el repo: **Settings → Pages**. En "Branch" elegí `main` y carpeta `/ (root)`, y Guardá.
4. Esperá ~1 minuto. Te va a dar una URL tipo:
   `https://TU-USUARIO.github.io/plan-cinta/`

## Agregarla a la pantalla de inicio
Abrí esa URL en el navegador del celular y:

**iPhone (Safari):** botón Compartir (cuadrado con flecha) → "Agregar a inicio".

**Android (Chrome):** menú ⋮ → "Agregar a la pantalla principal" / "Instalar app".

Listo: aparece el ícono del corredor. Al abrirlo se ve como una app, sin barra de
navegador, y anda aunque no tengas señal.

## Probarla antes de publicar
Podés abrir `index.html` en la compu para ver cómo funciona. Para que se *instale*
en el celular sí o sí necesita estar publicada con https (por eso GitHub Pages).

## Nota
Los datos viven en el navegador donde la instalás. Si cambiás de teléfono o borrás
los datos del sitio, se reinicia. Si más adelante querés respaldo/exportar, te lo agrego.

## Si actualizás la app más adelante
Subí los archivos nuevos y además abrí `sw.js` y cambiá el número de versión
(`plan-cinta-v2` → `plan-cinta-v3`). Sin ese cambio, los celulares donde ya está
instalada siguen mostrando la versión vieja guardada para uso offline.

## Sobre tus datos
Se guardan en el teléfono donde cargás la info, no se sincronizan entre dispositivos.
