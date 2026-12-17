# CV Tailoring

Editor en **Angular 21** para adaptar un CV a una oferta laboral. Necesita la API de
`CvTailoringBack` en `http://localhost:3000`.

```bash
npm install
npm start        # http://localhost:4200
npm test
npm run build
```

La URL de la API está en `src/environments/`. Cambia `environment.prod.ts` antes de publicar.

## Estructura

```
src/app/features/studio/
├── studio-page/      Contenedor: paneles, lienzo, zoom y exportación
├── source-panel/     Oferta, CV, idioma y API key
├── content-editor/   Edición de todos los bloques
├── design-panel/     Plantilla, color, espaciado y foto
├── ats-panel/        Puntaje, keywords, sugerencias y cambios
├── cv-sheet/         El documento: lo que se ve es lo que se imprime
├── photo-frame/, item-actions/, text-field/, list-field/
├── services/         StudioStore (signals) y TailoringApiService
├── models/           Contratos compartidos con la API y opciones de diseño
└── utils/            Exportación, títulos y foto
```

## Notas

- El estado vive en `sessionStorage`: resiste una recarga y desaparece al cerrar la pestaña.
- La foto se reduce y encuadra en el navegador. "Solo el fondo" también se hace ahí (MediaPipe). Los
  estilos que cambian la ropa envían dos recortes de 408 × 510 px a la API, que usa Cloudflare.
- El PDF se genera con la impresión del navegador, con texto seleccionable. Usa Chrome o Edge 130+
  para conservar los márgenes en todas las páginas.
- En `cv-sheet` no uses `position` en los textos: cambia el orden en que se escriben en el PDF y un
  ATS los leería desordenados.
- Para añadir una plantilla: una entrada en `models/design.options.ts` y un bloque `.tpl-*` en
  `cv-sheet.component.scss`.
- Las pantallas de login y usuarios de la plantilla base siguen en el código sin ruta activa.
