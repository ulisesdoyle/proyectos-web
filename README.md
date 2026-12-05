# Ulises Doyle — Proyectos web

Selección de trabajos de desarrollo web: un juego en línea con servidor propio, un portafolio y webs de muestra para negocios. Todo hecho con HTML, CSS y JavaScript y publicado en Netlify.

## Proyectos

| Proyecto | Qué es | En línea |
|----------|--------|----------|
| [`rimazo/`](rimazo) | **Rimazo**, juego de rimas en español: 7 niveles, reto diario y clasificaciones en tiempo real. Validación contra un diccionario de más de 600.000 palabras. | [rimazo.es](https://rimazo.es) |
| [`portafolio/`](portafolio) | Portafolio personal. Los proyectos se editan desde un único archivo (`proyectos.js`). | — |
| [`muestra-bar/`](muestra-bar) | Web para un bar de tapas y brasa: carta con fotos, menú del día, horario, opiniones y botón de reserva fijo en el móvil. | [Demo](https://bar-ribera-demo.netlify.app) |
| [`muestra-patitas/`](muestra-patitas) | Web para un servicio de paseos y guardería para perros. | [Demo](https://patitas-paseos-demo.netlify.app) |
| [`video-gig/`](video-gig) | Vídeo promocional hecho con código usando [Remotion](https://www.remotion.dev/) (React). | — |
| [`galeria-fiverr/`](galeria-fiverr) | Imágenes y vídeo de presentación de los servicios. | — |
| [`rimazo-tools/`](rimazo-tools) | Scripts de apoyo para Rimazo: construcción del diccionario, generación de la marca y comprobaciones. | — |

## Rimazo en detalle

- **Frontend:** JavaScript sin frameworks (`public/game.js`), con las reglas compartidas en `public/core.js`, que usan tanto el navegador como el servidor.
- **Backend:** Netlify Functions (`netlify/functions/api.mjs`) y Netlify Blobs para guardar las clasificaciones.
- **Reto diario:** las mismas 5 palabras para todos, generadas con una semilla por fecha.

### Ejecutarlo en local

Servidor local que imita Netlify (sirve `rimazo/public` y la API con almacenamiento en memoria):

```bash
node rimazo-tools/dev-server.mjs 5520
```

## Vídeo (Remotion)

```bash
cd video-gig && npm install
npm run dev      # abre Remotion Studio
npm run render   # genera out/gig-video.mp4
```

## Webs estáticas

`portafolio/`, `muestra-bar/` y `muestra-patitas/` no necesitan instalación: basta con abrir su `index.html` o servir la carpeta con cualquier servidor estático.
