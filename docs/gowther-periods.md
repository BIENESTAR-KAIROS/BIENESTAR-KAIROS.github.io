# Períodos institucionales en Gowther

Implementación local del 4 de noviembre de 2026.

## Pantalla y permisos

En **Mis configuraciones → Períodos de análisis** (`/institute/settings`), la
institución consulta sus intervalos. El administrador general usa el contexto
institucional existente. El bloque funciona aunque todavía no exista una
configuración de secuencia de cuestionarios.

La cuenta con `statistics:periods:write` puede registrar un intervalo; el personal
con `statistics:read` solo consulta. Los permisos vienen de `/v1/session`, mediante
una acción del store de autenticación. Se vuelven a consultar antes de un alta;
Gowther/Escanor autorizan cada petición independientemente de lo que muestre Vue.

El formulario usa una zona IANA explícita (por defecto America/Mexico_City),
interpreta fechas y horas en esa zona y convierte a UTC. Rechaza horas inexistentes
o repetidas por horario estacional. El fin no se incluye: para abarcar un día
completo, seleccionar las 00:00 del siguiente. La vista previa muestra el intervalo
y la zona antes de la confirmación de permanencia. No existe edición ni borrado.

Máximo 120 períodos por institución y 366 días por período. La interfaz comprueba
solapamientos; la restricción autoritativa y atómica vive en Gowther. Una respuesta
ambigua obliga a actualizar la lista antes de volver a enviar. No hay reintentos
POST automáticos. Cambiar de institución/cuenta o desmontar la pantalla cancela
peticiones y descarta sus respuestas, permisos y borrador anteriores.

## Transporte y configuración

Se usa `$statsApi` para ambas generaciones de analítica durante la migración.
**Solo las rutas relativas exactas** `/v1/session`, `/v1/statistics/periods` y
`/v1/statistics/questionnaires/{ObjectId}` se
redirigen al origen configurado de Gowther y reciben el bearer de `store/auth`.
Las rutas de analítica anteriores conservan su origen y comportamiento. No se
reconfigura globalmente `API_LOCAL_STATS_BASE_URL` ni se sustituye la API anterior.

Variables públicas de origen (no contienen credenciales):

```dotenv
# npm run dev: valor por defecto si se omite.
API_LOCAL_GOWTHER_BASE_URL=http://127.0.0.1:8082
# Build de producción: configurar solo al desplegar Gowther por HTTPS.
API_GOWTHER_BASE_URL=
```

Usar el puerto real de `HTTP_ADDR` en el `.env` de Gowther; en esta Mac se configuró
`http://127.0.0.1:8081`. Reiniciar Nuxt cuando se cambie el `.env`. Los orígenes no
admiten usuario, contraseña, query ni path adicional. En desarrollo se permite
HTTP loopback; en build se exige HTTPS. Un origen productivo ausente falla sin
mandar la sesión a otra API como alternativa.

En Gowther:

```dotenv
CORS_ALLOWED_ORIGINS=http://localhost:3001
```

Lista de orígenes exactos separados por comas, sin slash final ni comodines.
`http://127.0.0.1:3001` es otro origen: agregarlo solo si se usa esa dirección.
Gowther permite preflight para las rutas y métodos conocidos, bearer y cabeceras
institucionales. No permite cookies ni la credencial privada entre servicios.
`ESCANOR_SERVICE_TOKEN`/`GOWTHER_SERVICE_TOKEN` y las URI Mongo nunca van al frontend.
La base fuente de Escanor y las conexiones de Gowther deben corresponder al mismo
entorno de desarrollo.

## Verificación

- `npm run lint` y `npm run build`.
- Comprobación del conversor horario: UTC, México, fechas inválidas, horas omitidas
  y repetidas en Tijuana. Sin dependencias nuevas ni runner de tests instalado.
- Navegador integrado con sesión real de desarrollo: listado vacío autorizado,
  formulario administrativo, fechas invertidas, vista previa, confirmación y foco.
- Revisión responsive a 360 y 1440 px, sin desbordamiento horizontal del documento.
- Las pruebas de Go cubren CORS permitido/rechazado y que no sustituya autenticación.

No se envían intervalos ficticios a Atlas para probar la UI: los períodos son
permanentes. El alta y reintento se verifican con almacenamiento sintético en la
suite de Gowther; la revisión del navegador no acredita una escritura real.

## Gráficas de los informes

Los informes reales y demo reutilizan `publication-charts.vue` sobre los agregados
ya publicados: media con marca de mediana, media ±1 desviación estándar poblacional
y cobertura. Incluyen valores textuales y tabla accesible; los SVG son decorativos
para lectores de pantalla. Las preguntas se consultan dentro del detalle existente.
El selector abre en Dispersión, seguido de Cobertura y Media y mediana.
La vista inicial distingue la media y su intervalo de una desviación estándar
del rango observado, cuyos rombos se sitúan según `values.min` y `values.max`
publicados. Los extremos coincidentes comparten una marca. La tabla reúne los
valores de las tres vistas, incluidos ambos extremos.
No se agregan peticiones, datos individuales, filtros ni cambios de publicación.

Los promedios simples y ponderados de dimensiones y del resultado general en
puntos comparten un eje de 0 a 5 cuando los valores observados caben en ese
rango. Las métricas porcentuales usan 0–100 %. La escala es una guía visual
y no presupone rangos teóricos ni modifica los datos. Si la media ±1 desviación
rebasa el eje, se limita solo el trazo, se avisa y se conserva el intervalo
completo en el texto y la tabla. Las preguntas y demás métricas conservan
ejes individuales que incluyen el cero, los extremos observados y el intervalo.
Un cero válido se representa;
una puntuación suprimida no dibuja barras ni intervalos. Los motivos siguen visibles.
El intervalo no es de confianza y no garantiza contener un porcentaje de personas.

La cobertura usa `fraction` para dimensiones/total y `scoreFraction` para preguntas,
con sus denominadores explícitos (participantes y aplicables respectivamente).
La marca del 10% se aplica solo a `requiredMissingFraction`, sobre participantes;
no a ausencias opcionales ni a la cobertura general. Los indicadores no se apilan,
pues no son categorías excluyentes. Cobertura null o protegida permanece oculta,
sin reconstruirse a partir de otras métricas; supresión por calidad puede mostrar
la cobertura permitida por el servidor. La tabla respeta las mismas reglas.

`node scripts/check-publication-charts.mjs` verifica ejes negativos/cero/porcentaje,
supresión defensiva, cobertura, histogramas, conteos exactos y HTML accesible
con datos de prueba en memoria.

## Consulta de informes reales

La ruta existente **Mis estadísticas** (`/institute/stats`) consume ahora Gowther.
Reemplaza en esa ruta la consulta antigua de cuestionarios con filtros libres y
población mixta. Los otros consumidores de la analítica anterior conservan su API;
no hay fallback automático ni se envía el bearer de Gowther a sus endpoints.

1. Registrar un período de la institución en Mis configuraciones.
2. Esperar a su fin; solo los intervalos marcados `closed` por el servidor aparecen
   en el selector de informes. Actualizar opciones vuelve a consultar ese estado.
3. Elegir cuestionario, revisión y período, y pulsar **Consultar informe**. Cargar
   la página o cambiar una selección no calcula ni publica un informe.
4. La primera consulta elegible guarda el informe inmutable. La pantalla explica
   este efecto antes de consultar. Consultas posteriores conservan el mismo informe.

El catálogo procede de `GET /questionnaire` en Escanor, autorizado para la institución
efectiva; incluye cuestionarios publicados schema 2, incluso inactivos. El catálogo
solo ofrece la revisión actual. Para una anterior se indica su número conocido,
sin inventar un listado de revisiones existentes. El servidor decide si hay entregas
compatibles; la ausencia y los grupos pequeños conservan el mismo sobre protegido.
La pantalla no admite fechas libres, combinaciones de períodos, filtros demográficos,
exportación ni población demo. El flujo de simulación sigue siendo otro avance.

La sesión se valida antes de cargar opciones y antes de consultar. La petición lleva
exactamente `definitionRevision`, `from`, `until`; institución y permisos se resuelven
en Escanor/Gowther. El cliente verifica alcance, contrato de publicación y estructura
antes de dibujar. Cambios de cuenta, token, institución, revisión o período invalidan
peticiones anteriores y limpian resultados. No se persisten informes en storage ni se
reintenta automáticamente una consulta.

Se muestran media, mediana, todas las modas (o «Sin moda»), desviación poblacional,
rango, cobertura, razones y advertencias, con el redondeo solo en presentación.
Las preguntas informativas publicadas sin valores numéricos muestran su cobertura.
Un cero válido permanece cero; un valor protegido no se sustituye ni se reconstruye.
Sin total definido no se suman dimensiones para fabricar uno. La cobertura protegida
permanece oculta. Las omisiones describen ausencias, no un porcentaje de sesgo.
Los reintentos distinguen promedio entre todos y entre repetidores, y respetan la
supresión del bloque completo. La fecha de cálculo y las fechas del alcance se
presentan en `America/Mexico_City`, indicada explícitamente.

Los informes nuevos incluyen los nombres de dimensiones y preguntas de la definición
verificada al calcular los resultados. En las demos se recuperan también para las
generaciones anteriores desde su definición congelada. Si una publicación antigua
carece de nombres, el frontend puede consultar `GET /questionnaire/{id}/definition`
cuando coinciden el cuestionario y la revisión. Si falta el nombre, la interfaz
identifica el elemento por su posición en el informe.

Verificación reproducible sin red, `.env` ni base de datos:

```bash
node scripts/check-statistics-publication.mjs
```

Usa Node, TypeScript y Vue ya instalados con el proyecto; no instala un runner ni
dependencias. Comprueba contrato/alcance, supresión, cero, preguntas informativas,
modas, reintentos, render con fixtures, allowlist de rutas, bloqueo de períodos
abiertos y descarte de respuestas tardías al cambiar de institución. Con
`--preview /ruta/absoluta/ejemplo.html` genera una vista estática sintética aislada
para revisar los componentes; no añade rutas de prueba ni datos demo a la aplicación.
Se ejecutaron también lint, build y revisión visual del estado autenticado sin
períodos y del render sintético. La primera publicación con datos de desarrollo
queda pendiente de registrar un período real elegido por la institución; no se
crearon períodos ni publicaciones en Atlas durante este avance.

Referencias visuales: brandbook, secciones 5, 7–12, 15–16 y 19–21, y auditoría
institucional. Se preservan Figtree, violeta institucional, superficies y radios.
El botón nuevo usa violeta profundo con blanco; foco visible, etiquetas, estados
anunciados y columnas apiladas en móvil. La auditoría inicial es histórica; no se
modifica el brandbook por incorporar este bloque local.

## Visor local con cálculos sintéticos

Desde el repositorio del frontend, con `npm install` ya ejecutado y Go disponible:

```bash
node scripts/preview-statistics.mjs
```

Abre `http://127.0.0.1:8766`. Termina con Ctrl+C. Por defecto ejecuta
`go run ./cmd/statistics-preview` en el repositorio hermano `../gowther` y renderiza
las mismas tarjetas de informes. Si está en otra ruta, usa `--gowther-dir RUTA`.
Si el puerto está ocupado, usa `--port 8767`. No requiere levantar Escanor, Nuxt ni
la API de Gowther. Para validar sin servidor: agrega `--check`.

| Caso                        | Qué comprobar                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Resultados completos        | 100 personas ficticias, media/mediana 3, modas 1–5, desviación √2 en las dimensiones; general 3 y desviación 0. |
| Distribución sesgada        | Dimensión A: media 3.8, mediana/moda 5; B: media 2.2, mediana/moda 1.                                           |
| Omisiones obligatorias: 10% | Publica con advertencia y 90 puntuaciones, sin convertir ausencias en cero.                                     |
| Omisiones obligatorias: 20% | Oculta A y el general con explicación; B sigue disponible.                                                      |
| Protección por diferencia   | Protege valores/cobertura de A, el general relacionado y reintentos; B permanece visible.                       |
| Grupo insuficiente          | Nueve personas ficticias: sobre protegido sin conteos ni puntuaciones.                                          |
| Último intento y reintentos | Solo cuentan los últimos puntajes; 20 reintentos, promedio 0.2 entre todos y 1 entre repetidores.               |
| Respuestas sin puntuación   | Respuesta 100%, puntaje 90%, omisión obligatoria 0%; la pregunta informativa solo muestra cobertura.            |

El comando de Go usa `analytics.Execute` y `publication.Protect`, con entregas
normalizadas ficticias y fechas fijas. El contenedor JSON identifica explícitamente
el origen sintético y la ausencia de persistencia. El alcance interno emula la
política real únicamente para ejercitar sus protecciones; no reclasifica demos.
La interfaz muestra el aviso sintético incluso en informes suprimidos.

El visor solo escucha en loopback, no lee `.env`, no usa sesión ni conecta a Atlas.
No agrega una ruta de prueba a la aplicación ni permite publicar estos ejemplos.
No verifica la puntuación de Escanor, MongoDB, autenticación ni persistencia: esos
recorridos requieren pruebas de integración independientes. La configuración y consulta de demos persistidas se administran por separado
en [Configuración demo](gowther-demos.md).

Para intercambiar exclusivamente estas fixtures de prueba, Gowther puede emitir
el bundle con `go run ./cmd/statistics-preview > /tmp/gowther-preview.json` y el visor
acepta `--fixtures /tmp/gowther-preview.json`. No usar exportaciones de alumnos.
Las pruebas comprueban los ocho contratos, los valores esperados, las supresiones,
la selección del último intento y el marcado visual sintético. Se mantienen los
criterios institucionales del brandbook; la fuente usa Figtree si está instalada,
con alternativa sans-serif local para funcionar sin descargar recursos externos.

## Frecuencias en Dispersión

Desde el 15 de diciembre de 2026, las dimensiones y el resultado general admiten
`values.histogram`. Sus once límites delimitan diez intervalos contiguos, cerrados
a la izquierda y abiertos a la derecha salvo el último, que incluye el máximo.
La suma de los diez conteos coincide con las puntuaciones válidas de la fila.
La tabla calcula porcentajes sobre ese mismo total. Una publicación anterior
o protegida puede carecer de histograma. Nunca se estiman frecuencias a partir
de la media, la desviación o los extremos. Los informes demo preparados antes
de este cambio requieren una nueva generación explícita para incluirlo.

Los rombos y la tabla utilizan el par opcional `values.extremeCounts` de
Gowther para mostrar la cantidad exacta de personas con el mínimo y el
máximo antes del redondeo. El porcentaje se calcula sobre `values.count`.
Si el dato falta por antigüedad o protección, las marcas se conservan sin
detalle. Los conteos se validan contra el total y los intervalos disponibles,
respetando el mínimo de publicación incluso en el resto de cada intervalo.

En Dispersión, el punto de la media indica la media, la desviación estándar
poblacional y el intervalo completo. El campo opcional `values.withinStdDevCount`
cuenta las puntuaciones comprendidas entre ambos límites antes del redondeo,
incluidos los límites. El porcentaje se calcula sobre `values.count`. Si el
informe no publica el conteo, se indica que no está disponible. Las barras
parciales y una distribución normal teórica no permiten recuperarlo.

Cuando se publica `values.outsideStdDevCounts`, el detalle del punto de la
media y la tabla incluyen los conteos `below` y `above` junto con el interior.
Los tres se validan contra las puntuaciones válidas, los extremos y las barras.
Cada porcentaje usa el mismo total. El par ausente conserva la vista anterior,
incluso cuando el informe solo permite mostrar la frecuencia central.

Al consultar la media, las barras se colorean solo cuando están publicados
el histograma y los tres conteos del rango. Ambos conjuntos ordenan las
mismas puntuaciones de menor a mayor. La intersección de sus posiciones
acumuladas da las cantidades exactas en cada segmento, incluso si los dos
límites caen en una misma barra. No se interpola con el ancho del intervalo.
La altura de cada segmento corresponde a su cantidad. La tabla por intervalo
identifica los grupos y detalla los conteos de las barras compartidas.
