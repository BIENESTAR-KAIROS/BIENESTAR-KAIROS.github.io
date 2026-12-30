# Brandbook de Bienestar KAIROS

Edición 1.0 · 22 de septiembre de 2026 · HEAD `fba7b52`.

Ventana de referencia: 8 de agosto a 22 de septiembre de 2026 (45 días transcurridos). Actividad visual disponible: 18 de agosto a 7 de septiembre. Este documento distingue **observado**, **propuesto** y **heredado**. El PDF incluye las muestras visuales; este archivo conserva el contenido editable. No se cambió el código de la aplicación.

- [PDF visual](../../output/pdf/brandbook-bienestar-kairos.pdf)
- [Auditoría completa del frontend](auditoria-frontend.md)
- [Detalle del sistema de usuario](auditoria-usuario.md)
- [Detalle del sistema institucional](auditoria-institucional.md)

**29 de diciembre de 2026 · Navegación y resultados por perfil.** Implementado en administración general e institucional. «Resultados por perfil» abre `/admin/dashboard` desde el menú y la marca de administración general. Sustituye la redirección histórica a Recomendaciones. El resumen de plataforma y el selector de institución pertenecen a la variante verde petróleo. En el panel institucional, los administradores acceden por `/institute/analytics` en violeta, con su institución fija. Se conservan Inicio y Mis estadísticas.

En administración general, «Todas las instituciones» abre el consolidado. El selector de institución y el de origen permanecen visibles. Al cambiar cualquiera de ellos se limpia el resultado. Diferenciar informes compatibles, instituciones con puntaje y pares que aportan a cada coeficiente. Etiquetar la media ponderada de coeficientes y mostrar la cobertura junto al ranking. El PDF sigue pendiente de incorporar esta actualización.

El selector Oficiales / Demo y la etiqueta del informe identifican el origen con texto. Las preguntas de selección única se ordenan por η² y las numéricas por magnitud de Pearson, conservando el signo. Los cruces descriptivos sin coeficiente se presentan aparte. Mostrar los pares válidos, la escala de las barras y el detalle por respuesta, en columnas o apilados según el ancho. Los resultados protegidos no se representan como cero. El PDF sigue pendiente de actualización.

**Actualización de navegación · 18 de noviembre de 2026.** El administrador de KAIROS gestiona las plantillas en «Cuestionarios globales». Las instituciones agregan referencias desde «Cuestionarios disponibles». En «Mis cuestionarios», la acción «Crear versión propia» abre un borrador editable. En el panel institucional, el catálogo tiene entrada propia en la navegación. El carrito se abre desde un botón flotante en escritorio y junto al logo en la barra superior móvil. El alumnado ve «Cuestionarios disponibles» y elige cuál responder. El PDF conserva la navegación del corte inicial.

**Actualización de navegación · 26 de noviembre de 2026.** «Especialistas» está en los menús de administración general e institucional. En «Conoce especialistas», cada ficha identifica su procedencia con «Recomendación de KAIROS» o «Servicio de tu institución». El PDF conserva la navegación de la auditoría inicial.

**Actualización de navegación y cursos · 14 de diciembre de 2026.** El carrito institucional se muestra en Mis cuestionarios y su catálogo. El editor y el aula comparten un índice lateral desplegable en móvil. Cada recurso tiene acciones contextuales. El avance combina barra, texto y porcentaje de lecciones recorridas. La finalización se indica por separado. Las portadas son opcionales. Seguimiento se organiza por asignación, con Resumen, Asignaciones y Participantes. Se conservan las variantes institucional, de administración y de participante. El PDF aún no incorpora estos cambios.

**Actualización de navegación · 11 de diciembre de 2026.** Administración general publica plantillas en «Cursos globales». En el panel institucional, «Cursos disponibles» permite usar una versión publicada o crear una copia editable. «Mis cursos» reúne borradores, cursos publicados y referencias. En la navegación del participante, «Mis cursos» lleva a sus asignaciones y al aula. El PDF conserva la navegación anterior.

## 1. Brandbook del producto digital

Criterios visuales y editoriales para evolucionar la aplicación.

**Evidencia: EDICIÓN 1.0 / DERIVADA DEL FRONTEND.**

Acompañar a estudiantes.
Dar claridad a los equipos de bienestar.

Paleta · tipografía · componentes · contenido · evolución

Base: código e historial Git local. Corte de 45 días: 8 de agosto a 22 de septiembre de 2026. Última modificación disponible: 7 de septiembre. No es una validación del despliegue.

## 2. Qué cuenta como referencia

El criterio es el cambio visual real dentro del periodo, no la fecha aislada de un archivo.

**Evidencia: ALCANCE Y MÉTODO.**

Auditoría: 95 SFC (56 componentes, 35 páginas, 4 layouts); 10 commits; 49 SFC visuales y 5 wrappers tocados. 73 archivos cambiados en total.

### Observado

Estilo acreditado por diff y uso reciente. Una página antigua puede mostrar un componente nuevo.

### Propuesto

Regla recomendada para futuras modificaciones. Se identifica explícitamente; no está implantada en toda la app.

### Heredado

Estilo fuera del corte, placeholder o excepción dentro de una pantalla nueva. No usarlo como base.

Se revisaron rutas, descendientes, estilos, activos, configuración y cambios de soporte. El inventario completo y la trazabilidad por archivo están en docs/brandbook/auditoria-frontend.md.

## 3. La personalidad del producto

La interfaz reciente habla con cercanía al estudiante y con precisión a la institución.

**Evidencia: SÍNTESIS EDITORIAL / PROPUESTA DE CONTINUIDAD.**

### Cercana y respetuosa

Hablar de tú, usar frases breves y ofrecer un siguiente paso. “¿Cómo te sientes hoy?” representa mejor la voz que una orden impersonal.

### Clara y serena

Una acción principal por bloque, información agrupada y suficiente espacio en blanco. La calma proviene de la jerarquía y la legibilidad.

### Útil para acompañar

En el panel institucional: dato, contexto y acción. Las cifras deben explicar qué representan y distinguir falta de datos de valores reales.

### Honesta sobre sus límites

No transformar textos de tamizaje en diagnósticos ni promesas de privacidad en políticas verificadas. El brandbook define tono, no validación clínica o legal.

Nombre formal observado: “Bienestar KAIROS” en la aplicación. Marca breve observada: “Kairos”, acompañada de “bienestar mental”. Se propone conservar esta distinción en títulos y navegación.

## 4. Marca y activos originales

El rediseño reutiliza el panda y las ilustraciones existentes; no hay un logotipo nuevo en el periodo.

**Evidencia: OBSERVADO + REGLAS PROPUESTAS DE USO.**

### Archivos maestros disponibles

Activos: `public/logo-dark.png` y `public/logo-white.png`. Ambos PNG tienen 2250 × 2250 px y transparencia. Blanco: uso reciente verificado en navegación y AuthShell. Oscuro: variante disponible, sin uso reciente verificado.

### Proporción y protección

Conservar el formato 1:1 y evitar recortes, deformaciones, filtros o recoloración. Respetar el espacio interno del archivo.

Medidas observadas
AuthShell: 110 × 110 px. Navegación lateral: 34 × 34 dentro de un círculo de 48 px. Barra móvil: 40 × 40 px.

Regla propuesta
Reservar alrededor al menos 1/4 del ancho visible del símbolo. Para tamaños pequeños, acompañar el activo con “Kairos” en texto legible.

El logo completo pierde legibilidad a 34 px: el texto lateral compensa parcialmente. Diseñar un isotipo pequeño sería un trabajo posterior; este manual no inventa una versión oficial.

## 5. El sistema tiene dos variantes

Comparten tipografía, geometría y lenguaje. El color distingue el contexto de uso.

**Evidencia: OBSERVADO.**

### Estudiantes y acceso

Verde petróleo como ancla. Turquesa y cian claro como acompañamiento. Fondo frío suave y tarjetas blancas.

### Equipos institucionales

Violeta profundo en navegación. Lavanda en acciones, selección y acentos. Fondo gris violeta y superficies blancas.

Esquemas basados en código. Acción lavanda + blanco: combinación observada con contraste insuficiente para texto pequeño (p. 19); requiere ajuste antes de reutilizar. Administración global no tiene un diseño reciente.

### Administración general · extensión del 7 de octubre de 2026

**Evidencia: IMPLEMENTADO POR INSTRUCCIÓN DEL USUARIO, POSTERIOR A LA AUDITORÍA INICIAL.**

El administrador KAIROS utiliza el layout independiente `layouts/admin.vue` y `components/admin/AdminNavigation.vue`. Su ancla es el verde petróleo oscuro `#04474A`, un tono ya utilizado en el formulario sociodemográfico, más oscuro que el `#065C5D` de estudiantes. Conserva Figtree, canvas `#F4F8F9`, superficies blancas, iconos lineales y foco visible.

Navegación lateral de 272 px en escritorio; por debajo de 960 px, barra superior y menú temporal. El estado del menú es local a esta navegación. La única opción de sección inicial es **Recomendaciones**; el cierre de sesión permanece al pie. El acceso histórico `/admin/dashboard` redirige a `/admin/recommendations`. No se montan las barras de estudiante o institución en este layout.

Esta extensión incorpora una tercera variante de contexto; no altera la evidencia histórica de las dos variantes auditadas. El PDF está pendiente de incorporar la variante de administración general.

Actualización de navegación · 14 de octubre de 2026: administración general incorpora **Instituciones**, **Recomendaciones** y **Registro y acceso**. El listado de instituciones lleva al alta en una página separada y permite abrir el panel de una institución. Durante ese acceso se conserva la variante violeta institucional y se muestra una franja con el nombre de la institución, los permisos de administración institucional y un enlace para volver al administrador general. La cuenta mantiene su identidad global; la selección corresponde al contexto de trabajo. El PDF está pendiente de incorporar este patrón.

Actualización de navegación · 14 de octubre de 2026: **Vista de alumno** del administrador general abre primero un selector de institución. La exploración conserva la variante verde de estudiantes y una franja persistente con el nombre de la institución, el aviso de que no se guardan respuestas ni cambios y enlaces para cambiar institución o volver al administrador general. Los cuestionarios pueden explorarse sin completar la secuencia. Este contexto no modifica la membresía de la cuenta. El PDF está pendiente de incorporar este patrón.

Actualización de navegación · 22 de octubre de 2026: administración general incorpora **Usuarios**, con acceso al directorio, perfiles e historial y asignación del conjunto demo por institución. Conserva la variante verde oscuro de administración y distingue los datos de ejemplo mediante la etiqueta «Demo». El PDF está pendiente de incorporar esta navegación.

Actualización de navegación · 4 de noviembre de 2026: por instrucción del usuario, administración general incorpora **Configuración demo** (`/admin/demos`). Agrupa el selector de institución, la asignación de usuarios de ejemplo y la configuración/consulta de estadísticas sintéticas. **Usuarios** conserva un enlace a esta sección. Se mantiene la variante verde oscuro de administración, sin cambiar el contexto institucional de la cuenta. La etiqueta «Demo · Datos sintéticos» acompaña los resultados. El PDF está pendiente de incorporar esta navegación; la auditoría inicial se conserva como evidencia histórica.

## 6. Paleta de estudiantes

Usar los colores por su función, no por los nombres históricos del tema Vuetify.

**Evidencia: OBSERVADO / VALORES RGB DEL CÓDIGO.**

- **Marca / acción fuerte** `#065C5D`: CTA y navegación.
- **Turquesa** `#07979F`: Borde activo y foco.
- **Cian claro** `#6CC5CB`: Gráficas y acentos.
- **Tinte suave** `#DBF2F4`: Chips e información.
- **Texto principal** `#0E2A36`: Títulos y contenido.

| Función            | Valor             | Aplicación observada                                |
| ------------------ | ----------------- | --------------------------------------------------- |
| Canvas             | #F4F8F9           | Páginas del usuario; auth usa #E7ECEE.              |
| Superficie / borde | #FFFFFF / #EAF1F2 | Tarjetas; auth utiliza controles #F6FCFC.           |
| Texto secundario   | #5C7078           | Convive con #5F767E y #4B5F68; aún sin token único. |

Blanco sobre #07979F o #6CC5CB no alcanza 4.5:1 para texto pequeño. Reservar estos tonos para acentos o usar texto oscuro. Ver tabla de contraste, página 19.

## 7. Paleta institucional y semántica

El violeta identifica el espacio. Los estados operativos conservan un significado separado.

**Evidencia: OBSERVADO.**

- **Ancla** `#3C2F52`: Navegación y base Kairos.
- **Acción** `#8475A0`: Valor actual; revisar contraste con blanco (p. 19).
- **Acento** `#CBADD8`: Detalle y selección.
- **Tinte** `#F0EAF5`: Chips y superficies.
- **Texto de acento** `#5C4A75`: Sobre tinte lavanda.

| Rol       | Colores observados          | Uso                                               |
| --------- | --------------------------- | ------------------------------------------------- |
| Base      | #F5F4F8 / #FFFFFF / #EFEBF5 | Canvas / tarjeta / borde institucional.           |
| Atención  | #C77A1F / #FBF3E8 / #8A5A15 | Dato, fondo y texto. Siempre añadir etiqueta.     |
| Favorable | #3F8F7E / #EDF6F3 / #2C6A5C | Dato, fondo y texto. No diagnostica por sí mismo. |

Los errores no tienen aún un único token: auth usa #C84B5D; el formulario sociodemográfico usa #8A1C1C sobre #FDECEC. Documentar la variante; unificar requiere una decisión posterior.

## 8. Figtree es la tipografía de continuidad

Familia incorporada el 18 de agosto y aplicada en los componentes renovados.

**Evidencia: OBSERVADO.**

400 Regular · 500 Medium
600 SemiBold · 700 Bold
800 ExtraBold

Escala del área de usuario

Jerarquía de usuario: página 28 px/800; saludo 26 px/800; tarjeta 16-20 px/700-800; cuerpo 14-15 px/400-600; metadatos 11-13 px/600-800. H1 de acceso: `clamp(2.25rem, 4vw, 3.8rem)`, peso 800, line-height 1.02. Pregunta: 24 px/800, 20 px en móvil.

Institución: vistas 19-21 px; perfil 24 px; cifras 38 px y hero 56 px (46 móvil). Catamaran, Handlee, Yantramanav y PT Sans Caption son legado. Propuesta: conservar Figtree y títulos semánticos h1/h2/h3.

## 9. Espacio, forma y profundidad

La suavidad se construye con radios amplios, bordes tenues y sombras teñidas.

**Evidencia: OBSERVADO + NORMALIZACIÓN PROPUESTA.**

Radios observados: tarjeta de usuario/acceso 24 px; tarjeta institucional 20-24 px; píldoras, acciones y chips 999 px.

### Ritmo observado

Gaps 8, 12, 16, 20 y 24 px; también 18, 22 y 28. Padding de tarjeta: 20-28 px; formulario quiz: 30 px.

### Página de usuario

Desktop: 24 px arriba, 36 px laterales y 48 px abajo. Móvil habitual: 20 / 18 / 40 px.

### Sombras de usuario / auth

Tarjeta: 0 6px 20px -12px rgba(6,92,93,.35). Auth: 0 18px 40px -12px rgba(6,92,93,.28).

Institución: paneles con borde y sin sombra explícita; padding de vista 24 / 32 / 40 px. Propuesta: escala de 4 px para nuevas medidas; no es aún una regla global.

Excepciones legítimas: tarjeta de quiz institucional 22 px; hero de meditación 28 px; esquina superior derecha del drawer 32 px. Evitar convertir cada excepción en un nuevo token general.

## 10. Composición y adaptación

Conservar la prioridad del contenido cuando disminuye el ancho disponible.

**Evidencia: OBSERVADO / LOS ESQUEMAS NO ESTÁN A ESCALA.**

Orden único

Acción visible

Sin columnas forzadas

Estructura de usuario observada: drawer de 272 px; dashboard `1fr + 344px`; sociodemográfico con columna de 340 px. A 1180 px se apila la columna de apoyo; móvil habitual 720 px y quiz 700 px; navegación con umbral md de 960 px.

Institución: dashboard de 4 a 2 y a 1 columnas (1100 / 600 px). Perfil: 1fr + 330 px, apilado a 1100. Catálogo: 3 a 2 y a 1 (1100 / 700).

Auth: máximo 1180 px, grid 1.15fr / 0.85fr y apilado a 960 px. Usuario: apoyo se apila a 1180; móvil habitual 720 (quiz 700). Propuesta: revisar 360, 768 y 1440 px; aún no hay escala responsive única.

## 11. Navegación que orienta

La ubicación activa se reconoce por forma, contraste y peso tipográfico.

**Evidencia: OBSERVADO.**

### Una estructura estable

Marca arriba y grupos al centro. Ítem alto 46 px y radio 999 px.

Actualización del 26 de noviembre de 2026. El pie del menú lateral del estudiante conserva la salida de sesión. El aviso «¿Necesitas hablar con alguien ahora?» aparece en «Conoce especialistas» únicamente cuando la institución configura su línea de emergencia. El PDF conserva la navegación del corte inicial.

Actualización del 9 de diciembre de 2026. En el piloto de estadísticas opcionales, el botón **Ajustes** de **Mi perfil** abre una pantalla propia para ubicación aproximada y datos estadísticos. El menú lateral remite a Mi perfil en escritorio y móvil. El PDF conserva la navegación del corte inicial.

### Activo visible

Blanco sobre navegación oscura, texto del color del contexto y peso 700. Hover: blanco a 8% de opacidad.

Propuesta: añadir aria-current y foco visible coherente. No depender únicamente del cambio de color.

Nombres de archivo históricos: AppBarUser / AppBarInstitute contienen los drawers; NavBarUser / NavBarInstitue contienen las barras móviles. No deducir la anatomía solo del nombre.

Actualización editorial · 22 de septiembre de 2026: por decisión del usuario, la sección `/user/quiz` se llama “Queremos conocerte” en la navegación de estudiantes (escritorio y móvil) y en las indicaciones que remiten a ella. Coincide con el acceso del dashboard. La auditoría inicial se conserva como evidencia histórica; el PDF está pendiente de incorporar esta actualización.

## 12. Formularios y acciones

Etiqueta visible, ayuda próxima al control y respuesta clara al enviar.

**Evidencia: OBSERVADO + AJUSTES DE ACCESIBILIDAD PROPUESTOS.**

### Medidas de referencia

Auth: alto 50 px, borde 2 px, radio 999 px, texto 15 px. Sociodemográfico: alto 52 px y borde 1.5 px.

### Foco y error

Auth: borde #6CC5CB + halo 4 px a 16%. Error #C84B5D y mensaje bajo el campo. Vincular el mensaje con aria-describedby es propuesta.

### Tres acciones, tres intensidades

Primario relleno; secundario blanco con borde; terciario tipo enlace. En carga: verbo + puntos, bloqueo de doble envío y estado visible.

Alturas existentes: 46 px en quiz, 50 en auth, 54 en envío demográfico. El check-in tiene una variante de 74 px.

No sustituir la etiqueta por placeholder. Propuesta: conservar texto oscuro en hover o mantener el fondo petróleo; el hover turquesa actual pierde contraste con blanco.

## 13. Tarjetas y patrones de contenido

Agrupar por propósito y terminar cada bloque con una acción comprensible.

**Evidencia: OBSERVADO.**

### Tarjeta de recurso

Ilustración, badge de contexto, título “Queremos ayudarte”, descripción “Prácticas y especialistas” y acción al pie.

### Cuestionario base institucional

Superficie violeta profunda, etiqueta “Base de Kairos · solo lectura”, título, descripción, metadatos y acciones al pie.

### Próxima cita

Título y estado visible. Cuando no hay cita programada, mostrar el siguiente paso. Los textos de estas muestras son ilustrativos.

Dos patrones de pestañas conviven: subrayadas para Ayuda; segmentadas en píldora para Recomendaciones. Elegir por contexto y mantener el patrón dentro de cada sección.

Actualización de navegación · 22 de septiembre de 2026: por decisión del usuario, “Recomendaciones” se integra como primera pestaña de “Queremos ayudarte”, seguida de “Prácticas del bienestar”, “Meditaciones guiadas” y “Conoce especialistas”. Conserva íntegro su contenido y sus controles internos “Personalizadas”, “Libros” y “Noticias”. Se elimina su entrada independiente del menú y su tarjeta del dashboard; la ruta anterior lleva a `/user/get-help?tab=recommendations`. En “Para ti hoy” quedan “Queremos conocerte” y “Queremos ayudarte”, distribuidas en dos columnas y una columna a 720 px o menos. La barra de Ayuda admite desplazamiento horizontal en pantallas estrechas y foco visible. La auditoría inicial se conserva; el PDF está pendiente de incorporar esta integración.

Esquemas con textos ilustrativos. El botón lavanda + blanco reproduce una deuda de contraste (p. 19). En el catálogo institucional actual, ver/editar/duplicar están deshabilitados; no se presentan como disponibles.

## 14. Cuestionarios: progreso sin presión

Cada respuesta debe ser reconocible y cada avance debe conservar contexto.

**Evidencia: OBSERVADO.**

Una selección clara, con etiqueta y estado visible.

### Anatomía

Indicador de avance, pregunta, opciones y navegación. Titular 24 px; 20 px en móvil.

### Estados

Opción mínimo 56 px, radio 18 y borde 2 px. Selección: #F0FAFA y borde turquesa. Foco de grupo con halo.

Variantes: radio, checkbox, escala, select, número y texto libre. El sociodemográfico se apila y usa acordeones en móvil.

Propuesta: conservar h1/h2 reales, navegación por teclado y foco en todos los tipos de pregunta. finish-quiz.vue está fuera de la ventana: el cierre heredado no define el estilo futuro.

## 15. Datos que llevan a una acción

La interfaz institucional combina lectura rápida, contexto y detalle progresivo.

**Evidencia: OBSERVADO / DATOS ILUSTRATIVOS.**

### Número + contexto

Mostrar periodo, unidad, cobertura y población base. El denominador importa tanto como el total.

### Forma según ancho

Dimensiones en barras; distribución apilada en móvil; mapa con alternativa de lista por código postal.

Estado explícito: atención, promedio o favorable deben aparecer como etiqueta. Cero, sin respuesta, sin cobertura y protegido no son equivalentes.

Los umbrales de cobertura, anonimato y puntuación pertenecen a reglas operativas del producto. No son tokens de marca ni criterios clínicos validados por esta auditoría.

Extensión de gráficas · 4 de noviembre de 2026: los informes publicados y demo
comparten barras de media con marca discontinua de mediana, intervalos de dispersión
y barras separadas de cobertura/omisiones obligatorias. Conservan verde oscuro en
administración y violeta en institución. Cada fila declara su eje independiente
cuando no hay rangos teóricos verificables; no equiparar escalas por color o longitud.
Los valores y denominadores acompañan la gráfica, con tabla accesible y motivos de
supresión visibles. No depender de hover o color, no dibujar protegidos como cero ni
presentar dispersión como incertidumbre o diagnóstico. Esta extensión es un patrón
implementado posterior a la auditoría inicial; el PDF está pendiente de incorporarla.

**Actualización del 15 de diciembre de 2026 · Escala compartida en informes demo y publicados.**
Por indicación del usuario, los promedios de dimensiones y del resultado general
en puntos que caben entre 0 y 5 comparten ese eje, con marcas en cada entero,
tanto en media y mediana como en dispersión. Los porcentajes usan 0–100 %.
Estas escalas visuales conservan los valores originales. Las preguntas, sumas,
otras unidades y puntuaciones fuera de esos rangos conservan ejes propios.
Cuando un intervalo rebasa el eje, se indica y se muestran sus dos extremos
completos en texto y en la tabla. El PDF aún no incorpora este cambio.

**Actualización del 15 de diciembre de 2026 · Dispersión y extremos observados.**
Los informes demo y publicados abren en Dispersión. El selector continúa con
Cobertura y termina con Media y mediana. La media se marca con un punto y la
desviación estándar poblacional con una línea gruesa. En la misma escala, una
línea fina con rombos une el mínimo y el máximo publicados. Cuando coinciden
se dibuja un solo rombo. Se muestran los valores en texto y en la tabla.
Los extremos no indican frecuencias ni clasifican a nadie como caso atípico.
El PDF sigue pendiente de actualización.

**15 de diciembre de 2026 · Histogramas en Dispersión.**
En informes institucionales y demo, cada dimensión y resultado general con
frecuencias publicadas presenta diez barras sobre la dispersión. Los conteos
son visibles sin interacción. Las barras comparten escala vertical dentro del
panel y conservan la paleta del contexto. Un conteo positivo conserva al menos
un píxel. Los intervalos de puntos y porcentaje coinciden con su eje compartido.
Hay una tabla desplegable por métrica con intervalos, personas y porcentajes,
accesible con teclado. Si faltan frecuencias, se indica su ausencia sin dibujar
barras de cero. El PDF sigue pendiente de actualización.

**16 de diciembre de 2026 · Consulta de intervalos del histograma.**
En Dispersión, el detalle de la columna activa muestra el intervalo, la
cantidad de personas y el porcentaje de puntuaciones válidas de la fila.
Toda la columna admite cursor, toque y foco, incluso con frecuencia cero.
El teclado recorre las barras con flechas, Inicio y Fin. Escape o un toque
fuera cierran el detalle. Se mantienen los conteos visibles y la tabla.
El PDF sigue pendiente de actualización.

**16 de diciembre de 2026 · Detalle de los extremos en Dispersión.**
Cuando el informe incluye los conteos exactos, cada rombo admite cursor,
toque y foco visible. El detalle muestra el extremo, la puntuación, las
personas y su porcentaje sobre las puntuaciones válidas. Las flechas cambian
de extremo. Escape o un toque fuera cierran el detalle. Si los extremos
coinciden se usa una sola marca. La tabla conserva los conteos. Si faltan,
los rombos siguen siendo informativos, sin interacción ni estimaciones.
El PDF sigue pendiente de actualización.

**16 de diciembre de 2026 · Punto de la media en Dispersión.**
En los informes institucionales y demo el punto admite cursor, toque y foco
visible. Muestra la media, la desviación estándar poblacional, el intervalo
completo y, cuando se publica, la cantidad y el porcentaje de personas dentro
del intervalo. El detalle se cierra con Escape o al tocar fuera. El punto y
los rombos siguen siendo accesibles por separado cuando se alinean.
La tabla de las gráficas incluye el conteo y el porcentaje disponibles.
El PDF sigue pendiente de actualización.

**16 de diciembre de 2026 · Desglose en el punto de la media.**
Cuando el informe publica los dos conteos exteriores, el detalle y la tabla
presentan los tres grupos en orden de puntuación. Cada grupo muestra personas
y porcentaje sobre el total válido. En pantallas amplias se comparan de
izquierda a derecha. En móvil se leen en filas, de arriba abajo. Los límites
pertenecen al grupo central. Si el desglose falta, se conserva el detalle
anterior sin estimaciones. El PDF sigue pendiente de actualización.

**16 de diciembre de 2026 · Histograma al consultar la media.**
En Dispersión, al activar el punto con cursor, toque o teclado se resalta
solo el histograma de esa fila. Por debajo se usa ámbar con rayas, dentro
violeta liso y por encima turquesa con puntos. Las mismas muestras acompañan
las etiquetas del detalle. Los colores indican posición, sin juicio clínico.
Cada barra conserva su total y apila los grupos en proporción a sus conteos.
La tabla y los nombres accesibles comunican el desglose en texto. Al cerrar
el detalle o si el informe carece del desglose, se mantiene la paleta del
contexto. El PDF sigue pendiente de actualización.

**16 de diciembre de 2026 · Eje único en Dispersión.**
En informes demo e institucionales, el primer y el último límite del histograma
definen el eje de la fila, también en las sumas. Las barras, el punto de la
media y los rombos comparten las mismas marcas. Si la media más o menos una
desviación rebasa el eje, la línea, el detalle accesible y la tabla muestran
solo el tramo dentro de la escala. La fila y la tabla indican el ajuste.
Esto sustituye la indicación anterior de mostrar el intervalo completo.
Se conservan las puntuaciones negativas cuando la escala las incluye, así
como la desviación y los conteos publicados. Sin histograma, se usan las
escalas compartidas o el eje propio de la fila. El PDF sigue pendiente de
actualización.

**23 de diciembre de 2026 · Informes configurables en demos y publicaciones.**
La vista adicional se muestra antes del análisis habitual. En matrices de
riesgo se distingue el rango descriptivo del promedio de sumas y la
distribución de personas sobre resultados válidos. Las categorías se abren
para consultar dominios y cada fila declara sus cortes al activar Ver rangos.
En móvil la escala se apila. Los cinco niveles usan azul, verde, ocre,
naranja y granate con texto y marcador de posición. El tamizaje usa tres
grupos descriptivos y conserva los avisos de protección. Se mantienen los
acentos de cada contexto. El PDF queda pendiente de actualización.

## 16. Diseñar también lo que falta

Los estados son parte del componente, no pantallas improvisadas al final.

**Evidencia: OBSERVADO / CRITERIO PROPUESTO DE CONSISTENCIA.**

### Cargando

Observado: mensaje de carga. Propuesta: reservar altura o añadir skeleton para evitar saltos.

### Vacío

Explicar qué falta y ofrecer una acción que el usuario pueda realizar.

### Error

Decir qué no pudo completarse y ofrecer reintento cuando exista.

### Sin cobertura

Explicar que aún no hay base suficiente para la lectura. Sugerir ampliar periodo.

### Protegido

Conservar el aviso de privacidad de la muestra; no sustituir un valor oculto por cero.

### Acción no disponible

Deshabilitado reconocible y causa comprensible. Evitar promesas de desarrollo en la UI.

El catálogo de cuestionarios y el módulo de estadísticas aportan estados recientes. Propuesta: extender el mismo criterio a todo el producto y anunciar cambios relevantes con regiones de estado accesibles.

## 17. Iconos e ilustraciones

Iconos funcionales para orientarse; ilustraciones existentes para dar cercanía.

**Evidencia: OBSERVADO + CRITERIO DE CONTINUIDAD.**

SVG outline, currentColor, extremos redondos, viewBox 24. En navegación: 20 px y trazo 2.5.

Activos reutilizados: /image-dashboard-16.png cuestionarios; /image-dashboard-19.png ayuda; /image-dashboard-20.png recomendaciones; /image-specialist-22.png especialista; /calendar.png citas.

Propuesta: reutilizar la familia local antes de añadir una distinta. No mezclar iconos 3D, rellenos pesados o fotografías genéricas como identidad principal. Mantener contain y texto alternativo según función.

## 18. Una voz cálida y concreta

Mantener el mismo tono en títulos, acciones, mensajes y datos.

**Evidencia: OBSERVADO + EJEMPLOS EDITORIALES PROPUESTOS.**

| Situación             | Referencia que conviene seguir               | Evitar en nuevas pantallas                         |
| --------------------- | -------------------------------------------- | -------------------------------------------------- |
| Bienvenida            | “¡Qué gusto verte!” / “Buen día, [nombre]”   | Saludos burocráticos o euforia excesiva.           |
| Acción                | “Iniciar sesión”, “Anterior”, “Finalizar”    | “Aceptar” cuando no explica el efecto.             |
| Error                 | “No pudimos iniciar sesión con esos datos.”  | Culpar al usuario o mostrar excepciones técnicas.  |
| Vacío (propuesta)     | “Todavía no hay respuestas en este periodo.” | “No data” o presentar un cero ambiguo.             |
| Datos institucionales | Periodo + total + base + interpretación      | Un porcentaje sin denominador o contexto.          |
| Confianza (propuesta) | Describir funciones y límites comprobados.   | Prometer anonimato absoluto o emitir diagnósticos. |

Usar español claro y consistente; mayúsculas solo en etiquetas breves. Corregir microcopy técnico heredado (“llega en el siguiente paso”, “Sustituye al radar”) al diseñar futuras versiones.

### Vocabulario institucional · 23 de noviembre de 2026

En el alta y la edición del perfil, las escuelas usan «campus», «facultad», «carrera» y «alumno». Las empresas usan «sede», «área», «puesto» y «empleado». En contextos compartidos sin institución seleccionada se usa «persona» o «usuario». Las instituciones anteriores al selector de tipo conservan el vocabulario escolar. El PDF está pendiente de incorporar esta regla.

**Ampliación del 30 de noviembre de 2026.** Aplicar el vocabulario de la institución también a navegación, filtros, estadísticas, demostraciones, recomendaciones y mensajes de estado. Usar vocabulario neutral en el acceso público, mientras se carga la institución y en vistas que abarcan varias instituciones. En administración, tomar como referencia la institución del registro o informe que se consulta. Los nombres de preguntas y las respuestas históricas conservan su significado original. Esta ampliación también está pendiente en el PDF.

**2 de diciembre de 2026.** En recomendaciones por dimensión, la categoría visible conserva el nombre definido en el cuestionario. Las recomendaciones por puntaje total se muestran sin etiqueta de categoría. Esta regla está pendiente de incorporar al PDF.

## 19. Contraste y acceso: deuda visible

Conservar una apariencia reciente no exige reproducir sus problemas de legibilidad.

**Evidencia: CÁLCULO sRGB + REGLAS PROPUESTAS.**

| Texto / fondo     | Contraste | Evaluación sobre colores planos |
| ----------------- | --------- | ------------------------------- |
| #FFFFFF / #065C5D | 7.787:1   | Apto para texto normal          |
| #FFFFFF / #8475A0 | 4.172:1   | No apto para texto normal       |
| #FFFFFF / #07979F | 3.538:1   | No apto para texto normal       |
| #FFFFFF / #6CC5CB | 2.003:1   | No apto para texto normal       |
| #5F767E / #F4F8F9 | 4.485:1   | Por debajo de 4.5:1             |
| #C84B5D / #FFFFFF | 4.545:1   | Apto para texto normal          |

Texto: objetivo WCAG AA 4.5:1; texto grande 3:1. Las ratios se evalúan sin redondear. No constituye una certificación de accesibilidad.

Interacción propuesta: foco visible, etiquetas asociadas, teclado completo y zoom habilitado. Diseñar acciones principales de al menos 44 px por comodidad.

WCAG 2.2: SC 1.4.3 contraste, SC 2.4.7 foco visible y SC 2.5.8 objetivo mínimo 24 × 24 CSS px con excepciones. El valor 44 px de este manual es una recomendación de diseño, no el mínimo AA.

Fuentes: [Contraste WCAG](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [Foco visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html), [Tamaño mínimo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

## 20. Qué dejar atrás y qué conservar

La procedencia protege al equipo de copiar patrones desactualizados.

**Evidencia: MIGRACIÓN PROPUESTA / SIN CAMBIOS EN LA APP.**

### Conservar

Figtree, contexto teal/violeta, superficies blancas, radios suaves, jerarquía clara, iconos outline y activos reutilizados en pantallas nuevas.

### Excluir del canon

Reset-password, verificación, campus-info, finish-quiz, alta de cuestionarios, historial clínico y calendario institucional heredado.

### Primero: cerrar discontinuidades

Alinear acceso y cierre de cuestionarios con sus pantallas nuevas. Revisar el calendario antiguo incrustado en user-detail.

Después: migrar formularios institucionales y clínicos con componentes del mismo contexto. Admin y rutas placeholder requieren diseño específico.

### En cada cambio: corregir sin propagar

Contraste de hover, foco, placeholders y títulos semánticos. El viewport actual limita zoom con maximum-scale=1.

Consolidación: extraer tokens y componentes compartidos después de elegir la variante. El tema Vuetify anterior no debe decidir el nuevo CTA por sí solo.

Los fondos ilustrados globales, fuentes anteriores y componentes de gráficas abandonados son legado. Su presencia en el repositorio no les da prioridad sobre la composición nueva.

## 21. Cómo usar este manual en un cambio

Una receta verificable para diseño, implementación y revisión.

**Evidencia: CONVENCIÓN PROPUESTA / AÚN NO IMPLEMENTADA.**

| Alias propuesto                   | Estudiante          | Institución         |
| --------------------------------- | ------------------- | ------------------- |
| --kairos-action / --kairos-nav    | #065C5D / #065C5D   | #8475A0 / #3C2F52   |
| --kairos-canvas / --kairos-border | #F4F8F9 / #EAF1F2   | #F5F4F8 / #EFEBF5   |
| --kairos-surface / --kairos-text  | #FFFFFF / #0E2A36   | #FFFFFF / #0E2A36   |
| --kairos-font                     | Figtree, sans-serif | Figtree, sans-serif |

### 1. Elegir referencia

Tomar un componente de la ventana que resuelva el mismo problema. Usar el inventario para detectar descendientes antiguos.

2. Diseñar estados: normal, hover, foco, seleccionado, carga, vacío, error y deshabilitado según la interacción.

### 3. Verificar y registrar

Revisar responsive, contraste, teclado, zoom, datos largos y texto. Actualizar el manual cuando cambie una regla compartida.

4. Implementar: seguir las carpetas existentes, contratos tipados y autorización de rutas. Ejecutar npm run lint al cambiar código.

Alias documentales, aún no implementados. #8475A0 es el valor observado: su combinación con blanco exige ajuste de contraste (p. 19) antes de nuevos usos. Mantener excepciones junto al componente.

## 22. Trazabilidad y mantenimiento

Cada familia visual del brandbook tiene una referencia concreta en el historial.

**Evidencia: FUENTES DEL REPOSITORIO / EDICIÓN 1.0.**

| Fecha / commit   | Familia          | Archivos de referencia                                                  |
| ---------------- | ---------------- | ----------------------------------------------------------------------- |
| 18 ago · ff1dee2 | Acceso           | global/AuthShell.vue; login/LoginForm.vue; register/register.vue        |
| 19 ago · 563a7b3 | Usuario          | global/AppBarUser.vue; user/dashboard/dashboard.vue                     |
| 21 ago · 19524c4 | Recursos         | user/get-help/get-help.vue; user/recomendations/recomendations.vue      |
| 21 ago · 2955dc1 | Cuenta           | user/profile/profile.vue; user/history/history.vue                      |
| 25 ago · ea6c815 | Datos personales | user/quiz/demographic-survey.vue                                        |
| 25 ago · fe5cbbc | Cuestionarios    | user/quiz/question.vue; user/quiz/quiz-navigation.vue                   |
| 03 sep · cefbe8a | Institución      | global/AppBarInstitute.vue; institute/dashboard/dashboard-institute.vue |
| 03 sep · 864befa | Usuarios         | institute/my-users/my-users-dashboard.vue; user-detail.vue              |
| 04 sep · 5a9ac8b | Estadísticas     | institute/my-stats/my-stats.client.vue y subcomponentes                 |
| 07 sep · fba7b52 | Catálogo         | institute/my-quizzes/my-quizzes.vue; quiz-card.vue                      |

Rutas de esta tabla relativas a components/. La auditoría editable incluye los 95 SFC, fechas, líneas y excepciones. Esquemas redibujados a partir de CSS; no se validaron pantallas autenticadas en ejecución.
