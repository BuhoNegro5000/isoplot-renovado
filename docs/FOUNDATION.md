# ISOPLOT 0.2.0: estado verificable

Esta entrega establece los fundamentos de una aplicación independiente. El alcance final conserva todos los análisis originales; **esta versión no tiene paridad completa con Isoplot 3.75 ni certificación científica**.

## Cambios

- Motor TypeScript sin React ni acceso a archivos/red: media inversa de varianza, error analítico, MSWD/probabilidad, York 2004 con correlaciones y convergencia, edades básicas y conversiones de concordia con Jacobiano completo.
- Conversión pendiente/edad específica para Rb-Sr, Sm-Nd, Re-Os y Lu-Hf. Valores históricos identificados en `CONSTANTS`; no representan una recomendación de constantes actuales. No se propagan sus incertidumbres.
- Inversión numérica de 207Pb/206Pb radiogénico; Ar-Ar requiere J y lambda total. Estas utilidades todavía no tienen un formulario propio.
- Wetherill/Tera-Wasserburg: razones, ejes y covarianzas correctos. Interceptos nominales mediante búsqueda acotada, sin errores de intercepto ni búsqueda de raíces tangentes o negativas.
- Espectro Ar-Ar con gas por paso, edades y errores de edad; selección manual contigua de al menos tres pasos. No identifica automáticamente una meseta válida.
- XLS/XLSX mediante SheetJS 0.20.3 instalado desde la distribución oficial y empaquetado localmente. CSV con comillas y separador explícito. Selección de hoja, fila inicial/final, columnas, errores absolutos/porcentuales, 1σ/2σ y separador decimal. No se ejecutan macros ni se recalculan fórmulas.
- Errores de entrada inválidos se rechazan con su fila; no se inventa 0,01. Las fórmulas usan su resultado guardado, con aviso; una hoja con fórmulas sin caché se rechaza.
- Proyecto portable versionado con datos, metadatos de origen, historial, resultados, motor, constantes y checksum SHA-256. Una huella detecta alteraciones accidentales; no es firma ni prueba de autoría.
- Almacenamiento de escritorio en `userData/projects.json`, escritura atómica serializada, checksum y copia anterior; el navegador de desarrollo conserva la alternativa localStorage.
- El original se inspeccionó estáticamente: 46 módulos y 664 procedimientos; el libro de ejemplos contiene una hoja Data con 2526 filas y 31 columnas. Los números incluyen auxiliares e interfaz: no equivalen a 664 métodos científicos.
- Exportación XLSX de valores completos, correlaciones, exclusiones, metadatos y resultados; proyecto JSON para restaurar el estado completo. La importación genérica de un Excel exportado no restaura automáticamente exclusiones o análisis: para ello se abre el proyecto JSON.
- Gráficos SVG/PNG y diálogo de impresión/PDF, elipses de error correlacionadas y cajas de pasos Ar-Ar.

## Validación

`npm test` prueba identidades analíticas, datos Pearson/York, transformaciones/covarianzas, datos del XLS original comparados con minimización independiente en SciPy, precisión Excel, errores de entrada, integridad del proyecto y recuperación del almacenamiento. El fixture de referencia incluye origen y SHA-256. No se ejecutó el Excel original.

`npm run build` genera exportación estática y verifica TypeScript sin ignorar errores. `npm run test:desktop` ejercita Electron con ventana oculta y directorio temporal propio: creación, importación, cálculo, exportación, recarga, apertura del proyecto, reinicio del proceso y bloqueo de red. Las capturas y descargas son pruebas en `test-results/`, no datos del usuario.

## Pendientes explícitos

El catálogo JSON recoge 95 entradas documentales. Faltan, entre otros, los modelos 2/3 y robustos, propagación de constantes y dispersión externa, Edad Concordia, regresiones 3D, Th-U, PlateauChron y detección automática de mesetas, crecimiento Pb común, restricciones estratigráficas, Sambridge-Compston, TuffZirc, zircon detrítico más joven y el resto de utilidades.

Hay que cotejar el inventario documental con los módulos VBA, incorporar más casos originales y revisar métodos con un especialista. Las implementaciones matemáticas nuevas no deben presentarse como traducciones idénticas del York 1969 modificado de Isoplot: aquí la primera regresión es York et al. 2004.

Las dependencias de compilación pueden tener avisos de auditoría transitivos; deben revisarse antes de una distribución pública. No se fuerzan retrocesos de herramientas para silenciar el auditor. El ejecutable de desarrollo no está firmado y usa el icono provisional de Electron.

## Referencias

- Ludwig, manual Isoplot 3.75 adjunto: entrada de errores p.8–9, regresión p.22–25, concordia p.26–34, Ar-Ar p.43–46, utilidades p.54–62.
- York et al. (2004), https://doi.org/10.1119/1.1632486
- Electron, aislamiento, sandbox y protocolos: https://www.electronjs.org/docs/latest/tutorial/security
- SheetJS, distribución oficial: https://docs.sheetjs.com/docs/getting-started/installation/nodejs/

El README del ZIP original declara GPLv3. Esta entrega no redistribuye el complemento original ni sus módulos VBA. Antes de portar o distribuir código original se debe documentar licencia y atribución; tampoco se asigna una nueva licencia al código previo del repositorio.
