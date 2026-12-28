# TORA · Implementación de identidad visual

Actuá como diseñador de producto móvil y desarrollador del proyecto. Implementá el cambio de marca visible de WARSET PR a TORA en la aplicación completa. Trabajá directamente en el código. Antes de editar, revisá el estado del repositorio, sus instrucciones, framework, rutas, componentes compartidos, sistema de temas, idiomas, pruebas y configuración de íconos. Respetá los cambios locales del usuario. Identificá las pantallas reales y aplicá estas pautas a las que existan.

## Material disponible

Localizá el directorio assets/brand que acompaña este archivo, incluso si está dentro de una carpeta de entrega. Mirá reference/tora-brandboard.png como referencia conceptual de composición. Para la implementación mandan los archivos individuales y colors.json. No uses la lámina como pantalla ni extraigas imágenes de ella. Integrá en el directorio de recursos del proyecto únicamente las variantes necesarias, sin duplicar carpetas ni incluir esta guía y la referencia en la compilación.

Todos los nombres gráficos de esta guía tienen variantes .svg y .png. Preferí SVG cuando el framework lo admita de forma nativa o ya esté configurado. En caso contrario usá los PNG. Elegí un formato por uso. No agregues una dependencia solo para cargar un logo. Conservá la proporción con ajuste contain, sin recortes, sombras ni deformaciones.

- logos/tora-logo es la firma horizontal negra sobre fondo transparente. Usala centrada sobre accentBright en la bienvenida. En encabezados oscuros preferí logos/tora-logo-cream. Existe también la variante -orange para detalles grandes con contraste suficiente.
- logos/tora-icon es el tigre solo. logos/tora-wordmark son las letras apiladas originales. Ambos ofrecen los mismos sufijos -cream y -orange. No reconstruyas las letras con una fuente. En espacios pequeños priorizá el tigre solo.
- app/tora-app-icon.png es el ícono opaco de 1024 × 1024. Usá la configuración propia de la plataforma para generar tamaños derivados. Si requiere capas adaptativas, usá el tigre negro transparente sobre accentBright, verificando la zona segura. No hornees esquinas redondeadas.
- mascots/tora-ready para la preparación de la sesión. mascots/tora-rest junto al contador de descanso. mascots/tora-pr para un récord personal confirmado. mascots/tora-complete para el resumen final. mascots/tora-empty para listas vacías con una acción útil. mascots/tora-sleep para un día de descanso previsto por la rutina. No confundas la pausa entre series con el día libre. Como máximo una mascota por vista.
- patterns/tora-pattern es una baldosa repetible. Probala en bienvenida o login al 4–6 % de opacidad, lejos de cifras y campos de entrada. patterns/tora-stamp es el sello 虎 para un detalle puntual del perfil. Omití ambos cuando compitan con el contenido.

## Sistema visual

Buscá el carácter de una marca deportiva japonesa de gráfica retro. Usá formas contundentes, espacios limpios y texto breve. Evitá los brillos, neones, texturas pesadas, caracteres japoneses de relleno, emojis y decoración constante.

Centralizá los 15 valores de colors.json en el tema existente. Aplicá background al fondo, surface y surface2 a superficies de distinta jerarquía, line a separadores y text, textDim y muted al contenido. Usá accentBright con texto background para acciones principales, accent para énfasis y accentDark para interacción con contraste verificado. Reservá gold y goldSoft para récords y logros. Conservá la semántica de win, draw y loss con etiquetas o símbolos adicionales. Revisá contraste en cada estado, incluido el foco.

Proponé Archivo Black para títulos breves e Inter para texto, controles y cifras tabulares. Las fuentes no vienen en este kit. Aprovechá el mecanismo tipográfico existente y equivalentes locales si no están disponibles. Evitá bloquear la carga. Usá espaciado en múltiplos de 4 y 8, radios de 8 a 14 para controles y áreas táctiles cómodas de al menos 44–48 unidades según plataforma. Conservá el escalado del sistema, lectores de pantalla y movimiento reducido. Marcá las ilustraciones redundantes como decorativas.

## Recorrido

1. En bienvenida y acceso, mostrá la marca sin alargar el arranque. En inicio priorizá continuar la sesión en curso o comenzar la próxima rutina.
2. En rutinas y ejercicios distinguí títulos, grupos y series por tamaño y espacio. Usá la iconografía ya instalada.
3. En entrenamiento activo, mantené a la vista peso, repeticiones y marcas previas disponibles. Priorizá la carga con una mano, el teclado numérico y el botón para registrar la serie. Revisá que el teclado no tape la acción. Diferenciá series pendientes y completas. No agregues pasos ni cambies la lógica de entrada.
4. En descanso, el contador tiene prioridad. Conservá los controles y el comportamiento del temporizador al pasar a segundo plano.
5. Si la lógica existente confirma un PR, mostrá el tigre coronado en dorado, el valor real con unidad y la mejora si está disponible. Permití continuar enseguida. Al finalizar, destacá el resumen real y el tigre de victoria. Nunca cargues las cifras de ejemplo de la lámina.
6. En historial y estadísticas, usá naranja para progreso y dorado para récords. Mantené escalas, unidades, leyendas y filtros. Revisá también perfil, ajustes, navegación, modales, errores, carga y estados vacíos.
7. Respetá la localización existente. En español argentino usá frases breves como «Guardá la serie», «Nuevo récord» o «Recuperá fuerzas». Limitá las transiciones habituales a 150–300 ms y evitá bloquear interacciones.

## Alcance y verificación

Conservá arquitectura, rutas, autenticación, sesiones en curso, historial, cálculos, unidades, reglas de PR, integraciones y persistencia. Actualizá el nombre visible sin reemplazos masivos que afecten identificadores de paquete, claves, esquemas, enlaces o datos. No inventes funciones para usar ilustraciones. No publiques ni despliegues la aplicación.

Ejecutá las comprobaciones disponibles de formato, tipos, pruebas y compilación. Si el entorno lo permite, revisá en pantalla pequeña y grande la secuencia inicio → ejercicio → guardar serie → descanso → finalizar → historial, incluyendo PR y estados vacíos con datos de prueba aislados. Verificá que al reabrir se mantenga la información. Corregí fallos introducidos, importaciones inválidas, recortes y desbordes. Entregá un resumen breve de cambios, archivos relevantes, resultados de pruebas y cualquier comprobación pendiente. Adjuntá capturas si el entorno lo permite.
