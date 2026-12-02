# ISOPLOT 0.4.0: laboratorio web y escritorio

## Cobertura contra el material suministrado

`docs/function-parity.json` enlaza las 55 funciones públicas de hoja de Pub.bas y las 95 entradas del inventario del manual con los 108 análisis y utilidades ejecutables de `engine/catalog.json`. No quedan funciones de hoja sin asignar. Los procedimientos auxiliares de Excel (ventanas, celdas, menús, impresión y formato) se sustituyen por funciones de la aplicación; no son 664 análisis científicos independientes.

Se incluyen los sistemas isotópicos del original, regresiones modelos 1/2/3, residuos, concordia convencional e inversa, interceptos, regresión lineal y planar 3D, total Pb/U, series Th-U 2D/3D, conversiones y corrección detrítica, medias y estimadores robustos, espectros y mesetas, PlateauChron, densidades y distribución acumulada, mezclas, estratigrafía, TuffZirc, zircon más joven, curvas paramétricas y las utilidades de hoja.

## Variantes cerradas

- Correcciones con 204Pb, edad 234U con error y punto discordante anclado.
- Crecimiento Pb-Pb terminado en t2; propagación de constantes y selección de sigma y porcentaje de entrada/salida.
- Edad modelo de manto empobrecido de DePaolo, fuentes originales y lambda alternativa.
- Normalización Ca42/Ca44 y razón beta/captura electrónica de K40.
- Formatos inversos de U238/Pb y U235/Pb, Pb208/Pb206, Th/Pb y formatos Th-U Rosholt/Osmond y equilibrio 2D.
- Estimación clásica de varianza externa aditiva y estimación lognormal moderna, seleccionables por separado.
- Intervalos por rangos de Theil, bootstrap de Siegel y tratamiento explícito de pares verticales.
- Meseta manual contigua, reglas de extremos y criterios de pendiente, probabilidad y gas.
- Monte Carlo con incertidumbre de las constantes en los interceptos de concordia.
- Muestreo estratigráfico independiente por rechazo; Gibbs alternativo con cuatro cadenas, Rhat y tamaño efectivo. Un diagnóstico insuficiente detiene la publicación del resultado.
- Parámetros editables de crecimiento de Pb común y superposición en diagramas de Pb.

Las convenciones del Excel original se pueden aplicar con un botón. La interfaz siempre muestra las convenciones elegidas, en lugar de inferirlas silenciosamente.

## Un núcleo científico

El laboratorio y los accesos de análisis de datasets utilizan los mismos scripts R. En Windows se ejecutan con R 4.6.2; en navegador, con WebR 0.6.1/R 4.6.0. Ambos cargan IsoplotR 7.2 y las mismas adaptaciones clásicas. El navegador calcula en el dispositivo: no envía observaciones a un servidor de cálculo.

Los módulos TypeScript de la primera base se conservan para compatibilidad y pruebas históricas; las pestañas de análisis ahora redirigen los datos al núcleo del laboratorio. La versión del contenedor de proyecto antiguo no debe confundirse con las constantes efectivas de cada cálculo, que se registran en su resultado.

## Datos y trazabilidad

Entrada explícita XLS/XLSX/CSV/TSV o pegado desde Excel, selección de hoja/rango/columnas, fórmulas con valores calculados guardados, revisión de filas y exclusión con motivo. Se conservan datos originales, entradas efectivas, opciones, constantes, semilla y versiones. La huella de implementación incluye los archivos reales del motor. SHA-256 detecta alteraciones accidentales; no es una firma de identidad.

Los proyectos web se guardan en IndexedDB. El archivo `.isoplot.json` permite transferirlos y conservar una copia. XLSX incluye entrada, valores numéricos, decisiones, constantes y JSON completo fraccionado en celdas compatibles. SVG conserva el gráfico vectorial. La interfaz muestra valores legibles y permite ampliar el gráfico; JSON/XLSX conservan la precisión numérica.

El perfil original utiliza las constantes extraídas del XLA, incluidas U238/U235=137.88 y lambda176Lu=1.867e-11 año^-1. Las incertidumbres porcentuales originales de 2 sigma se convierten a 1 sigma. Las edades modelo conservan sus propias fuentes/lambdas históricas. Los parámetros no sustituidos del backend también quedan registrados. Las constantes personalizadas se ingresan por año y con error absoluto de 1 sigma.

## Verificación

- 108 casos de comparación entre R nativo y WebAssembly, con solicitudes y huellas idénticas.
- 28 casos adicionales de formatos, modelos y convenciones de error.
- 15 contrastes de variantes, incluidas soluciones analíticas y diagnósticos de muestreo.
- Nueve invariantes del motor y 44 pruebas unitarias.
- Flujo de escritorio con reinicio de proceso, persistencia, importación/exportación y red externa bloqueada.
- Flujo web de producción con XLSX/JSON/SVG, IndexedDB, ampliación del gráfico, preparación offline, recarga sin red y cálculo nuevo sin conexión.
- Revisión de layout a 390, 768 y 1440 píxeles, sin desbordamiento horizontal; cancelación y recuperación del motor web.

La comparación automática entre runtimes usa una tolerancia de 1e-6 multiplicada por el máximo de 1 y los valores absolutos comparados. Los contrastes analíticos emplean tolerancias específicas. La disponibilidad del inventario y estas pruebas no demuestran identidad numérica con todas las configuraciones posibles del Excel original. Los generadores aleatorios y algunos tratamientos de casos degenerados difieren de VBA; se conservan opciones históricas explícitas y se registran los algoritmos utilizados. La aplicación no se presenta como certificada por los autores originales.

## Uso sin conexión y límites prácticos

En web, pulsa Preparar uso sin conexión mientras haya red; espera la confirmación. Se cachean la aplicación, R, paquetes, fuentes y ejemplos. Después puedes recargar y calcular en ese navegador sin red. El almacenamiento puede ser eliminado por el usuario o el navegador; conserva copias de proyecto. Los límites de memoria de WebAssembly varían entre navegadores, especialmente en móviles. El diseño móvil se comprueba mediante distintos tamaños de viewport; esto no equivale a ensayar cada teléfono físico.

El portable Windows incluye su runtime y funciona sin instalar R ni Excel. Conserva sus licencias y fuentes correspondientes al redistribuir. Los artefactos todavía no tienen firma de código.
