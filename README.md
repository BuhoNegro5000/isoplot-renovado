# ISOPLOT Renovado

Aplicación independiente de escritorio para Windows x64. Funciona sin Excel, servidor ni conexión a internet. Incluye R 4.6.2, IsoplotR 7.2 y adaptaciones identificadas de algoritmos clásicos de Isoplot 3.75.

La versión 0.3.0 incorpora un laboratorio con 95 entradas ejecutables. Las pruebas de ejecución de todas las entradas pasan; **esto no acredita equivalencia integral con el Excel original ni validación científica de todos los casos**. Consulta [cobertura y diferencias](docs/LABORATORY.md). El estado anterior se conserva en [FOUNDATION.md](docs/FOUNDATION.md).

## Uso

Crea un proyecto y abre la pestaña Laboratorio. Selecciona análisis, formato y convenciones; pega columnas desde Excel o importa XLS/XLSX/CSV. Guarda tablas y resultados, y exporta datos completos a XLSX, gráficos a SVG y análisis a JSON. El proyecto `.isoplot.json` conserva entradas, constantes efectivas, versiones, semillas, resultados y huellas SHA-256. Los resultados anteriores se recuperan desde el laboratorio.

## Desarrollo reproducible

Windows x64 y Node 24:

```sh
npm ci
npm run prepare:engine
npm test
npm run test:engine
npm run test:engine:golden
npm run build
npm run test:desktop
npm start
```

La preparación descarga artefactos oficiales con SHA-256 fijado en `engine/runtime-lock.json`, extrae R sin ejecutar su instalador y comprueba las versiones. La aplicación final incluye ese motor y no descarga paquetes al calcular. `npm run desktop:build` genera el ejecutable portable en `dist/`.

## Licencias

GPL-3.0-only para la aplicación y adaptaciones del original; consulta LICENSE y NOTICE. R y MASS conservan sus licencias; IsoplotR usa GPL-3. Las distribuciones deben acompañar el código fuente correspondiente y los avisos de los componentes. No se distribuyen las macros originales como código ejecutable.
