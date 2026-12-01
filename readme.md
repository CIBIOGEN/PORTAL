# Página web CIBIOGEN

Sitio institucional de CIBIOGEN (Centro de Investigación en Biotecnología y Genética, UNSAAC).
Se despliega con GitHub Pages en `cibiogen.net.pe`.

## Estructura

- `index.html` — portada (hero sináptico, carrusel de servicios, artículos, quiénes somos, libros, únete, asociados)
- `articulos.html`, `asesores.html`, `invest.html` — secciones secundarias
- `carnet.html` — carnet estudiantil con código QR (guarda en localStorage o en Apps Script)
- `eventos.html` — lista de eventos y registro de asistencia
- `admin.html` — panel para subir y quitar las imágenes del slider de la portada
- `admin-eventos.html` — panel para crear eventos y ver/exportar asistencia
- `login.html` — redirección a `carnet.html` (se retiró el antiguo "login" falso por seguridad)
- `formulario/` — formulario de postulación (desplegado en `cibiogen.net.pe/formulario`)
- `css/theme.css` — define los 2 temas globales (noche / día)
- `css/main.css` — estilos base y componentes (usa variables de theme.css)
- `css/plataforma.css` — estilos de carnets, eventos y paneles
- `js/theme.js` — botón que alterna el tema (noche ↔ día) y lo guarda en localStorage
- `js/carousel.js` — genera y anima el carrusel de servicios (drag + touch)
- `js/synapse.js` — animación de conexiones sinápticas del hero
- `js/slider.js` — slider automático de artículos
- `js/carnet.js` — genera el carnet y su QR
- `js/eventos.js` — lista de eventos y registro de asistencia
- `js/admin-eventos.js` — creación de eventos y exportación de asistencia
- `js/cibiogen-api.js` — cliente de datos (modo local o Apps Script)
- `apps-script/` — backend de carnets/eventos (Sheets + Drive) e instrucciones
- `img/` — logo, fotos y recursos

## Funcionalidades

- Carnet estudiantil con código QR y copia de enlace.
- Eventos con requisitos, cupo y reglamento.
- Registro de asistencia por evento con código de 6 dígitos.
- Panel para crear eventos, ver asistencia y exportar CSV.
- Gestor de imágenes del slider de la portada.
- **Flyers del centro (próximamente):** el gestor guardará los flyers del centro para administrarlos y publicarlos.

## Temas globales

Cada página carga `css/theme.css` + `css/main.css` y `js/theme.js`.
El tema se guarda en `localStorage` (`cibiogen-theme`) y se aplica a todas las páginas.

## Backend del formulario

Ver `formulario/README.md` (Apps Script: `Codigo.gs` + Spreadsheet + carpeta Drive).