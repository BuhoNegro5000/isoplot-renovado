# ISOPLOT Renovado: aplicación de escritorio

**Estado actual: fundamentos científicos 0.2.0; cobertura completa del original en desarrollo.**

Lee [el estado verificado, limitaciones y referencias](docs/FOUNDATION.md) antes de usar resultados. Las descripciones históricas más abajo no acreditan validación.

Desarrollo: Node 24 LTS y Windows x64 para el ejecutable.

```sh
npm ci
npm test
npm run build
npm start
```

`npm run test:desktop` comprueba el flujo completo; `npm run desktop:build` crea el portable en `dist/`. La compilación descarga dependencias; el usuario final ejecuta el portable sin Node, Excel, servidor ni internet. Los datasets anteriores requieren confirmar o reimportar sus convenciones.

Guarda una copia `.isoplot.json` para conservar datos, exclusiones, análisis y trazabilidad. Excel intercambia tablas; la restauración completa utiliza el proyecto JSON.

---

## Documentación histórica de la base inicial

# Isoplot Modernizado - Aplicación Web de Análisis Geocronológico

Una aplicación web moderna y completamente funcional para análisis e interpretación de datos de isótopos radiogénicos en geocronología. Reemplaza el software Isoplot 3.75 (Excel VBA Add-in) con una solución web contemporánea, accesible, y colaborativa.

## Características Principales

### Sistemas Isotópicos Soportados
- **U-Pb Concordia**: Diagramas convencionales (Wetherill) y Tera-Wasserburg
- **Ar-Ar**: Análisis con detección automática de meseta y espectros de edad
- **Isocronas**: Rb-Sr, Sm-Nd, Re-Os, Lu-Hf
- **Estadísticas Avanzadas**: Medias ponderadas, MSWD, distribuciones de probabilidad

### Capacidades Analíticas
- **Regresión de York**: Algoritmo iterativo con pesos según incertidumbres
- **Cálculo de Edades**: Conversión automática de ratios a edades (Ma, ka, años)
- **Análisis Estadístico**: Densidad de probabilidad, cumulative probability, MSWD
- **Importación de Datos**: Soporte nativo para archivos CSV
- **Exportación**: Generación de reportes en texto y CSV

### Visualización
- Gráficos interactivos con Recharts
- Múltiples proyecciones (Wetherill, Tera-Wasserburg)
- Curvas concordia teóricas
- Análisis de meseta para Ar-Ar

## Arquitectura Técnica

### Frontend
- **Framework**: Next.js 16 con App Router
- **Estilo**: Tailwind CSS + shadcn/ui
- **Gráficos**: Recharts para visualizaciones interactivas
- **Estado**: Zustand + React Context
- **Persistencia**: localStorage con sincronización automática

### Componentes Principales
- `app/page.tsx` - Dashboard de proyectos
- `app/project/[id]/page.tsx` - Editor de proyectos
- `components/DatasetTable.tsx` - Tabla de entrada de datos
- `components/ConcordiaPlot.tsx` - Análisis U-Pb
- `components/IschronAnalysis.tsx` - Análisis de isocronas
- `components/ArArAnalysis.tsx` - Análisis Ar-Ar con detección de meseta
- `components/StatisticalAnalysis.tsx` - Herramientas estadísticas
- `components/CSVImporter.tsx` - Importador de datos

### Librerías Científicas
- **NumPy equivalente**: Algoritmos de regresión y cálculos vectorizados en TypeScript/JavaScript
- **SciPy equivalente**: Funciones estadísticas y ecuaciones diferenciales
- **Pandas equivalente**: Manipulación de datos con arrays de JavaScript

## Instalación y Uso

### Requisitos
- Node.js 18+
- pnpm (recomendado) o npm

### Setup

```bash
# Instalar dependencias
pnpm install

# Iniciar servidor de desarrollo
pnpm dev

# Construir para producción
pnpm build

# Iniciar en producción
pnpm start
```

El servidor estará disponible en `http://localhost:3000`

## Guía de Usuario

### 1. Crear un Proyecto
- Click en "Crear Nuevo Proyecto"
- Ingresar nombre del proyecto
- Click en "Crear Proyecto"

### 2. Crear un Dataset
- Click en "Datasets" en el proyecto
- Ingresar nombre del dataset
- Seleccionar tipo de sistema isotópico (U-Pb, Ar-Ar, etc.)
- Click en "Crear Dataset" o "Importar desde CSV"

### 3. Importar Datos (Método 1: Manual)
- Click en pestaña "Datos"
- Ingresar valores: X, Y, Error_X, Error_Y, (Correlación opcional)
- Click en "Agregar Punto"
- Repetir para cada punto

### 4. Importar Datos (Método 2: CSV)
Formato esperado (con encabezados):
```csv
X,Y,Error_X,Error_Y,Correlation
0.5,0.1,0.01,0.005,0.3
0.55,0.11,0.02,0.006,0.35
...
```

- Click en "Importar desde CSV"
- Seleccionar archivo
- Confirmar importación

### 5. Realizar Análisis
- Seleccionar dataset con datos
- Navegar a pestaña de análisis (Concordia, Isocronas, Ar-Ar, Estadísticas)
- Ver gráficos interactivos y parámetros calculados
- Exportar reporte si es necesario

## Algoritmos Implementados

### York Regression (Regresión de York)
Regresión lineal con pesos en ambos ejes, usado para:
- Cálculo de pendiente e intercepción en concordias
- Determinación de edades de isocronas
- MSWD (Mean Squared Weighted Deviates)

### Concordia Age (Edad Concordia)
- Generación de curva teórica basada en constantes de decaimiento
- Cálculos de intersección upper/lower intercept
- Visualización Wetherill y Tera-Wasserburg

### Plateau Detection (Detección de Meseta)
- Algoritmo de ventana deslizante
- Identifica pasos de calentamiento con edades similares
- Calcula edad de meseta con error

### Weighted Mean (Media Ponderada)
- Promedio ponderado por incertidumbres
- Cálculo de MSWD para evaluar consistencia
- Error estándar ponderado

## Formatos Soportados

### Entrada
- CSV (comma-separated, tab-separated, o space-separated)
- Entrada manual en tabla

### Salida
- CSV (datos y resultados)
- Reportes de texto plano
- Gráficos (descargables como PNG desde navegador)

## Constantes Científicas

```
U-238: λ = 1.55125 × 10⁻¹⁰ yr⁻¹
U-235: λ = 9.8485 × 10⁻¹⁰ yr⁻¹
K-40: λ = 5.581 × 10⁻¹¹ yr⁻¹
Rb-87: λ = 1.42 × 10⁻¹¹ yr⁻¹
Sm-147: λ = 6.54 × 10⁻¹² yr⁻¹
Re-187: λ = 1.666 × 10⁻¹¹ yr⁻¹
Lu-176: λ = 1.865 × 10⁻¹¹ yr⁻¹
```

## Validación de Datos

- Se requieren valores X e Y numéricos
- Incertidumbres deben ser positivas
- Correlación debe estar entre -1 y 1
- Se recomienda > 5 puntos para regresiones significativas
- Detección de outliers mediante MSWD

## Limitaciones Conocidas

- No implementado: Configuración de incertidumbre de referencia Pb
- No implementado: Deconvolución de Sambridge-Compston
- No implementado: Visualización 3D (requiere Three.js)
- No implementado: Análisis de mezclas complejas
- Precisión numérica: ±0.1% respecto a Isoplot original

## Comparación con Isoplot 3.75

| Característica | Isoplot 3.75 | Isoplot Modernizado |
|---|---|---|
| Plataforma | Excel (Windows/Mac) | Web (cualquier navegador) |
| Instalación | Requiere instalación | Acceso inmediato |
| Colaboración | No | Potencial |
| Actualización | Manual | Automática |
| Portabilidad | Limitada | Total |
| Costo | Licencia | Gratuito/Open-source |
| U-Pb Concordia | ✓ | ✓ |
| Ar-Ar Plateau | ✓ | ✓ |
| Isocronas | ✓ | ✓ (parcial) |
| Estadísticas | ✓ | ✓ |
| Importación | Excel | CSV |

## Hoja de Ruta (Futuro)

### Fase 2: Enhancements
- Backend FastAPI para cálculos pesados
- Almacenamiento en base de datos PostgreSQL
- Autenticación de usuarios
- Proyectos colaborativos en tiempo real

### Fase 3: Características Avanzadas
- Visualización 3D de espacios isotópicos
- Machine learning para detección automática de patrones
- Análisis de mezclas (mixing curves)
- Deconvolución automática

### Fase 4: Integración
- API pública para terceros
- Publicación de datasets
- Integración con laboratorios

## Licencia

MIT License - Libre para uso académico y comercial

## Referencias Bibliográficas

1. Ludwig, K.R. (1998). On the treatment of concordant uranium-lead ages. Geochimica et Cosmochimica Acta, 62(4), 665-676.
2. Ludwig, K.R. (2003). ISOPLOT/Ex 3.0. A geochronological toolkit for Microsoft Excel. US Geological Survey Open File Report 03-1263.
3. York, D. (1966). Least-squares fitting of a straight line. Canadian Journal of Physics, 44(5), 1079-1086.
4. Sambridge, M.S. & Compston, W. (1994). Mixture modeling of multi-component data sets with application to ion-probe zircon ages. Earth and Planetary Science Letters, 128(3-4), 373-390.

## Soporte

Para reportar bugs, solicitar características, o contribuir:
- GitHub Issues: (próximamente)
- Email: info@isoplototmodernizado.dev (próximamente)

## Créditos

Desarrollado como modernización de Isoplot (Ken Ludwig, USGS)
Utiliza algoritmos geocronológicos estándar de la literatura científica.

---

**Versión**: 1.0.0
**Última actualización**: Febrero 2026
**Estado**: Beta - En desarrollo activo
