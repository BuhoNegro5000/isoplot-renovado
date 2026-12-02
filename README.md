# ISOPLOT Renovado 0.4.0

Laboratorio isotópico responsive para navegador y aplicación de escritorio Windows. Los cálculos se ejecutan en el dispositivo con el mismo núcleo R/IsoplotR 7.2. La web permite preparar el uso sin conexión.

La matriz [function-parity.json](docs/function-parity.json) enlaza las 55 funciones de hoja y las 95 entradas del manual con 108 análisis y utilidades ejecutables. Consulta [convenciones, variantes y evidencia](docs/LABORATORY.md). La cobertura implementada no se debe confundir con una certificación de equivalencia numérica universal.

## Desarrollo

Windows x64, Node 24:

```sh
npm ci
npm run prepare:engine
npm run prepare:web
npm test
npm run test:engine
npm run test:variants
npm run test:engine:golden
npm run build
npm run test:desktop
npm run preview
```

La revisión compilada abre en http://127.0.0.1:4175 . Con ese servidor activo, `npm run test:web`, `npm run test:formats`, `npm run test:equivalence` y `npm run test:offline` comprueban el navegador. Usa `ISOPLOT_WEB_URL` para otro puerto. Los tests de navegador utilizan Edge instalado. `npm run desktop:build` genera el portable.

La preparación verifica artefactos oficiales y no ejecuta el instalador de R. Los binarios nativos se fijan en engine/runtime-lock.json; WebR se fija en package-lock.json y la dependencia MASS WebAssembly en engine/vendor. Los archivos generados para web quedan en public/engine y public/webr, ignorados por Git.

## Revisión

Abre el proyecto de ejemplo o crea uno. Selecciona método y formato, importa o pega datos, revisa convenciones y exclusiones y ejecuta. Los resultados se guardan en el proyecto. Exporta `.isoplot.json` para copias y transferencia; XLSX, JSON y SVG para intercambio y resultados.

## Licencias

GPL-3.0-only para la aplicación y las adaptaciones del original. LICENSE, NOTICE y engine/vendor preservan atribuciones y licencias. La distribución debe acompañar el código fuente correspondiente del motor y de la aplicación. No se ejecutan macros del Excel.
