# Laboratorio científico 0.3.0

## Funcionalidad integrada

El laboratorio ejecuta 95 entradas definidas en `engine/catalog.json`, con selección explícita de formato y columnas. El número cuenta análisis y utilidades; no equivale a los 95 rótulos del inventario documental ni a los 664 procedimientos VBA, muchos de los cuales son controles de Excel.

Se integran isócronas Rb-Sr, Sm-Nd, Re-Os, Lu-Hf, Pb-Pb, Th-Pb, K-Ca y Ar-Ar; concordia Wetherill/Tera-Wasserburg, discordia, total Pb/U, Th-U y evolución, regresiones 2D/3D, plano 3D, media XY, estadísticas robustas, densidades, mezclas, TuffZirc, zircon joven, estratigrafía, espectros Ar-Ar, meseta clásica y PlateauChron. Hay adaptadores de las utilidades de hoja, isócronas 238U/235U, crecimiento de Pb, simulaciones Monte Carlo y curvas paramétricas restringidas.

El backend moderno es IsoplotR 7.2. `engine/legacy.R`, `utilities.R` y `advanced.R` identifican las adaptaciones clásicas. La interfaz no ejecuta macros, comandos del usuario ni código R libre.

## Unidades y trazabilidad

Los formatos y opciones se enumeran en el catálogo. Entrada por defecto: errores absolutos de 1 sigma. U-Pb e isócronas usan Ma; series Th-U usan ka. Las utilidades Lambda/La usan año^-1 y HalfLife años. Las constantes personalizadas se ingresan por año y 1 sigma; internamente se convierten a las unidades de IsoplotR.

El perfil `original-3.75` usa constantes extraídas del XLA suministrado, incluida 238U/235U=137.88 y lambda176Lu=1.867e-11 año^-1. Para 235U, 238U, 234U y 230Th, las incertidumbres porcentuales originales son de 2 sigma y se convierten a 1 sigma. Para otras constantes sin incertidumbre disponible se usa cero; no debe interpretarse como una determinación de incertidumbre física nula. Los parámetros no reemplazados conservan valores del backend, registrados con el resultado. Por ello este perfil no reproduce automáticamente todas las configuraciones históricas posibles.

Cada cálculo guarda entrada, opciones efectivas, constantes efectivas, semilla, versiones, marcas temporales, advertencias y SHA-256. Se recupera desde Resultados guardados. Una huella permite detectar alteración accidental; no constituye firma de identidad. XLSX conserva todas las columnas originales del análisis y el JSON completo dividido en celdas menores de 32767 caracteres. La restauración integral usa `.isoplot.json`.

## Evidencia automatizada

- 95 pruebas de ejecución: datos de referencia de IsoplotR y casos sintéticos por entrada; lectura de resultado y SVG.
- Nueve invariantes independientes: media conocida, edades sintéticas, constantes personalizadas y su huella, simulación reproducible y rechazo de expresiones no permitidas.
- 41 pruebas unitarias: núcleo anterior, lectura XLS/XLSX, precisión, covarianzas, trazabilidad, almacenamiento y validación del puente.
- Flujo real de Electron: importar CSV, regresión, laboratorio local, guardar tabla, exportar XLSX/JSON/SVG, recargar, reabrir proyecto, reiniciar proceso y recuperar resultados. Peticiones externas bloqueadas.

Las pruebas de ejecución no son una validación estadística exhaustiva ni un contraste de todos los resultados con el Excel original. Los resultados de las baterías se guardan en `test-results/` y se ejecutan en Windows en CI.

## Diferencias y validación pendiente

La equivalencia total con Isoplot 3.75 continúa pendiente. Se requiere un corpus de resultados originales que cubra modelos, proyecciones, dominios, opciones y casos degenerados, además de revisión científica externa.

- Las regresiones robustas usan bootstrap y omiten pares verticales; no reproducen el tratamiento histórico mediante perturbación de X.
- Zircon joven usa cuantiles simulados y moda de histograma de 50 intervalos. La moda puede diferir del histograma histórico.
- La estratigrafía normal usa Gibbs truncado con 2000 iteraciones de calentamiento; falta diagnóstico de tamaño efectivo de muestra y convergencia. No interpretar intervalos difíciles como certificados por la ejecución exitosa.
- Monte Carlo de regresión/concordia simula errores analíticos correlacionados; no incluye errores de constantes. Se exige p >= 0.15 y al menos 95% de soluciones válidas. El resultado declara esta limitación.
- La meseta clásica y PlateauChron aplican criterios explícitos; la equivalencia de las reglas de extremos con el VBA requiere contraste adicional.
- Algunas utilidades conservan una interfaz numérica simplificada. Opciones históricas adicionales (por ejemplo variantes de edad modelo y ciertas convenciones de incertidumbre) no están todas expuestas. Los errores propagados de utilidades deben leerse según la convención indicada, no deducirse únicamente de su nombre histórico.
- El catálogo documental de la pestaña Métodos conserva el estado del inventario inicial; el catálogo ejecutable vigente es el Laboratorio. No confundir disponibilidad con equivalencia.
- El portable no está firmado. El análisis de dependencias de compilación conserva incidencias moderadas transitivas documentadas en FOUNDATION.md; no se aplican degradaciones forzadas del empaquetador.

## Reproducir y distribuir

Consulta README para la secuencia. Las versiones/huellas de binarios están fijadas en `engine/runtime-lock.json`. La extracción de R no ejecuta su instalador ni modifica el registro. El motor final se incluye en recursos locales de Electron.

La distribución acompaña LICENSE, NOTICE y los fuentes correspondientes de la aplicación, R 4.6.2, IsoplotR 7.2 y MASS 7.3-66. El archivo fuente de R incluye los paquetes recomendados de esa distribución. Deben conservarse estos fuentes y avisos al redistribuir.
