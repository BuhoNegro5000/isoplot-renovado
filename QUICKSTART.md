> Documento histórico de la base inicial. La arquitectura y el alcance vigentes se describen en [FOUNDATION.md](docs/FOUNDATION.md). No usar las afirmaciones anteriores como validación científica.

# Guía Rápida - Isoplot Modernizado

## Inicio Rápido en 5 Minutos

### 1. Acceso a la Aplicación
Abre el navegador y ve a `http://localhost:3000`

### 2. Crear tu Primer Proyecto
```
1. Click en "Crear Nuevo Proyecto"
2. Escribe: "Mi primer análisis"
3. Click en "Crear Proyecto"
```

### 3. Crear un Dataset
```
1. Click en "Abrir" en tu proyecto
2. En la pestaña "Datasets"
3. Nombre: "Muestra U-Pb"
4. Tipo: U-Pb (Concordia)
5. Click "Crear Dataset"
```

### 4. Agregar Datos (Método Rápido)
En la pestaña "Datos":
```
Valor X:      0.04521
Valor Y:      0.00683
Error X:      0.00045
Error Y:      0.00008
Click "Agregar Punto"
```

Repite 5-10 veces con valores diferentes.

### 5. Ver Análisis
- Click en pestaña "Concordia"
- Verás la curva de concordia teórica
- Tus puntos plotteados
- Línea de regresión de York
- Estadísticas: MSWD, R²

## Importar Datos desde CSV

### Formato del Archivo
```csv
207Pb/235U,206Pb/238U,Error_207Pb/235U,Error_206Pb/238U,Correlation
0.04521,0.00683,0.00045,0.00008,0.25
0.04598,0.00695,0.00052,0.00009,0.28
```

### Pasos
1. Prepara tu CSV con columnas: X, Y, Error_X, Error_Y, (Correlation)
2. En "Datasets" click "Importar desde CSV"
3. Selecciona tu archivo
4. Confirma importación

## Archivos de Ejemplo

Descarga ejemplos en `public/`:
- `sample-upb-data.csv` - Datos U-Pb Concordia
- `sample-arar-data.csv` - Datos Ar-Ar con espectro

## Tipos de Análisis Disponibles

### 1. U-Pb Concordia (Wetherill)
- Visualización de relaciones 207Pb/235U vs 206Pb/238U
- Curva concordia teórica
- Regresión lineal de York
- Estadísticas MSWD y R²

**Pasos para usar:**
1. Dataset tipo "U-Pb"
2. Ingresar 207Pb/235U como X
3. Ingresar 206Pb/238U como Y
4. Click pestaña "Concordia"

### 2. Ar-Ar (Espectro de Edad)
- Detección automática de meseta
- Gráfico: Edad vs. Paso de calentamiento
- Liberación acumulativa de Ar-39
- Edad de meseta calculada

**Pasos para usar:**
1. Dataset tipo "Ar-Ar"
2. Ingresar paso de calentamiento como X
3. Ingresar 40Ar/39Ar como Y
4. Click pestaña "Ar-Ar"

### 3. Isocronas (Rb-Sr, Sm-Nd, etc.)
- Regresión de isocronas
- Cálculo de edad desde pendiente
- Visualización de relaciones isotópicas

**Pasos para usar:**
1. Dataset tipo "Rb-Sr", "Sm-Nd", etc.
2. Ingresar ratios parentales/radiogénicos
3. Click pestaña "Isocronas"

### 4. Estadísticas
- Media ponderada
- Distribución de probabilidad
- Función de distribución acumulada
- MSWD

**Pasos para usar:**
1. Cualquier dataset con datos
2. Click pestaña "Estadísticas"

## Entendiendo los Resultados

### MSWD (Mean Squared Weighted Deviates)
- Mide dispersión alrededor de la línea de regresión
- MSWD ≈ 1: Buen ajuste
- MSWD > 2: Posible dispersión excesiva
- MSWD < 0.5: Posible sobreestimación de errores

### R² (Coeficiente de Correlación)
- Rango: 0 a 1
- R² = 1: Correlación perfecta
- R² > 0.9: Excelente ajuste
- R² < 0.7: Ajuste pobre

### Error Estándar
- Incertidumbre en la media ponderada
- Incluye pesos de incertidumbres individuales
- Menor error = mayor confianza

## Exportar Resultados

### Exportar Datos como CSV
Click botón "Exportar" en pestaña de análisis
→ Descarga `dataset_name_concordia.csv`

### Copiar Reporte
1. Click "Copiar" en componente de reporte
2. Pega en documento de texto o email

### Descargar Reporte
Click "Descargar" en componente de reporte
→ Archivo `.txt` con todos los detalles

## Preguntas Frecuentes

**P: ¿Cuántos puntos necesito?**
R: Mínimo 2-3 para visualización. Recomendado >5 para regresiones significativas.

**P: ¿Qué unidades usan los datos?**
R: Las unidades son las que ingreses. Las edades se calculan en años.

**P: ¿Puedo importar desde Excel?**
R: Sí, exporta tu data como CSV desde Excel y luego importa.

**P: ¿Dónde se guardan mis datos?**
R: En el navegador (localStorage). Persisten entre sesiones.

**P: ¿Cómo respaldar mis proyectos?**
R: Exporta todos tus datasets como CSV. En futuras versiones habrá backup automático.

**P: ¿Por qué veo "No válido"?**
R: Verifica que todos los valores sean números. Incertidumbres deben ser > 0.

## Atajos de Teclado

- `Ctrl+S` (Windows) / `Cmd+S` (Mac): Exportar data actual
- `Ctrl+C` / `Cmd+C`: Copiar valores seleccionados
- `Ctrl+V` / `Cmd+V`: Pegar valores

## Consejos Prácticos

1. **Validar datos de entrada**: Verifica que tus incertidumbres sean realistas
2. **Usar nombres descriptivos**: Ej. "ZrMtZ123_Session1" vs "Dataset1"
3. **Mantener varios proyectos**: Separa diferentes muestras/análisis
4. **Revisar MSWD**: Si > 3, revisa posibles errores o heterogeneidad
5. **Documentar**: Agrega descripción en notas del proyecto

## Resolución de Problemas

**Problema: Los datos no aparecen**
- Verifica que ingresaste números válidos
- Incertidumbres deben ser > 0
- Recarga la página

**Problema: Gráfico vacío**
- Agrega al menos 2 puntos de datos
- Verifica que X e Y sean diferentes entre puntos

**Problema: MSWD muy alto**
- Revisa posibles outliers
- Verifica validez de incertidumbres
- Considera análisis de mezclas

**Problema: Edad negativa**
- Verifica que ratios sean > 0
- Revisa que incertidumbres no sean excesivas
- Consulta referencias bibliográficas

## Próximos Pasos

1. **Explorar análisis**: Prueba cada tipo de análisis
2. **Importar datos reales**: Usa tus propios datos
3. **Compartir resultados**: Exporta y distribuye reportes
4. **Validar contra Isoplot**: Compara con resultados previos

## Soporte Técnico

- **Documentación completa**: Ver README.md
- **Ejemplos**: Carpeta `public/sample-*.csv`
- **Contacto**: (próximamente disponible)

---

**Tips Pro:**
- Haz backup de tus proyectos regularmente exportando CSV
- Usa comentarios descriptivos en nombres de datasets
- Mantén un registro de cambios y análisis realizados
- Documenta los sistemas y muestras analizadas

¡Bienvenido a Isoplot Modernizado! 🚀
