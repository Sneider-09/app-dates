# Sistema de diseño de Elytra

Elytra es el nombre oficial de la aplicación. Combina fondos crema, superficies claras, morado para identidad y selección, y miel para destacar acciones de pareja. La serif da personalidad al nombre y a los títulos grandes. La tipografía del sistema se usa para la lectura, los formularios y la navegación. Las abejas, órbitas y hexágonos se mantienen como recursos ilustrativos. **Panal** es la sección del vínculo de pareja.

## Identidad gráfica

Los SVG maestros están en [assets/branding](assets/branding). Las tres variantes tienen un lienzo de 256 × 256, un `viewBox="0 0 256 256"` y fondo transparente. Comparten un trazado con relleno par-impar que deja las perforaciones transparentes. El lienzo es cuadrado y el símbolo visible mide 200 × 173,5 unidades, aproximadamente 1,15:1. Los márgenes internos son 28 unidades a cada lado, 38,5 arriba y 44 abajo.

| Variante | Fondo recomendado | Contraste |
|---|---|---|
| [Violeta](assets/branding/elytra-violeta.svg), `#4C007D` | Crema `canvas` o superficie clara `surface`. Coincide con el token `brand`. | 12,27:1 sobre crema y 12,89:1 sobre superficie. |
| [Blanco](assets/branding/elytra-blanco.svg), `#FFFFFF` | Violeta `brand` o un fondo oscuro uniforme con contraste comprobado. | 13,10:1 sobre `brand`. |
| [Negro](assets/branding/elytra-negro.svg), `#000000` | Aplicaciones monocromáticas sobre fondos claros. | 19,68:1 sobre crema y 20,67:1 sobre superficie. |

Mantener el lienzo cuadrado, los huecos transparentes y las proporciones originales. Reservar como mínimo las 28 unidades de margen libre del maestro, escaladas con el símbolo, entre el trazado visible y otros elementos. Evitar recortes, rotaciones, recoloraciones y fondos que dificulten distinguir los huecos. En la app, el símbolo violeta acompaña al texto «Elytra». El símbolo se oculta a las tecnologías de asistencia para que el nombre se lea una sola vez.

### Recursos propuestos para aprobación

| Recurso | Propuesta |
|---|---|
| Icono principal de iOS y Android | PNG de 1024 × 1024, símbolo blanco centrado sobre violeta opaco, ancho visible del 68 % y esquinas cuadradas para permitir la máscara del sistema. |
| Icono adaptativo de Android | PNG de primer plano de 1024 × 1024 transparente con símbolo blanco al 56 % de ancho visible y fondo `#4C007D`. Añadir una capa monocromática con la misma geometría y comprobar las máscaras del lanzador. |
| Favicon web | PNG fuente de 64 × 64 con símbolo blanco sobre violeta al 75 % de ancho visible. Revisar legibilidad de la salida a 16 y 32 píxeles. |

Los iconos y el favicon quedan pendientes de aprobación. La pantalla de arranque se configura de forma independiente. [Iconos y pantalla de arranque de Expo](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/) · [Favicon en Expo](https://docs.expo.dev/guides/progressive-web-apps/)

## Experiencia de arranque

El arranque muestra el símbolo blanco centrado sobre el violeta `#4C007D`. Expo usa un [PNG transparente de 1024 × 1024](assets/branding/elytra-splash.png) rasterizado del maestro blanco, con su lienzo y márgenes originales. La configuración nativa y el primer fotograma de React comparten un ancho de 160 unidades lógicas. La geometría se conserva y los huecos usan relleno par-impar.

| Tiempo desde el primer fotograma | Secuencia |
|---|---|
| 0–210 ms | Las dos mitades parten de la posición nativa y se separan 12 unidades por lado. La composición baja a escala 0,94 y opacidad 0,62. |
| 210–850 ms | Las mitades vuelven a su posición original mientras la composición recupera tamaño y opacidad. |
| 540–940 ms | Aparece el nombre «Elytra» con un desplazamiento ascendente de 8 unidades y un fundido. |
| 940–1410 ms | La identidad queda estable. |
| 1410–1660 ms | La capa violeta se desvanece sobre la pantalla que ya está renderizada. |

Las transiciones usan la Bézier de salida `(0.23, 1, 0.32, 1)` y valores compartidos de Reanimated. Con movimiento reducido se muestra el símbolo estático hasta el traspaso y se retira sin esperar los 1660 ms. El arranque se ejecuta una vez por montaje de la aplicación. La recuperación de sesión y la carga del perfil avanzan en paralelo. Al terminar, una sesión pendiente muestra el indicador de carga y, si se demora, aparece la opción de reintentar. Un error de perfil conserva sus acciones de recuperación.

El traspaso se comprueba en una compilación nativa de vista previa o producción. Expo Go permite revisar la secuencia de React y las rutas de autenticación, pero muestra su propia pantalla antes de montar la app. [SplashScreen de Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/sdk/splash-screen/)

### Identificadores técnicos

El slug de Expo y el nombre de npm siguen siendo `app-dates`. Cambiar el slug exige revisar la asociación con el proyecto de Expo o EAS y las referencias de publicación o automatización. Renombrar el paquete npm exigiría sincronizar `package.json` y el lockfile y revisar los consumidores que lo usen por nombre. Android e iOS mantienen `com.panal.appdates`, del que depende la identidad de cada app instalada. La configuración del repositorio carece de un `extra.eas.projectId` declarado. El nombre comercial se define en `expo.name`. [Configuración de Expo](https://docs.expo.dev/workflow/configuration/)

## Tokens de diseño

Los valores compartidos se definen en [src/design.js](src/design.js). Las medidas corresponden a unidades lógicas de React Native.

| Grupo | Tokens y valores | Uso en Elytra |
|---|---|---|
| Superficies | `canvas` #fbf7f1, `surface` #fffdf9, `divider` #e7d8e8, `scrim` #20102a92 | Fondo general, tarjetas, separadores y fondo del modal. |
| Texto | `text` #2b1734, `textMuted` #6b5874, `onBrandMuted` #f5e7fc | Texto principal, secundario y secundario sobre morado. |
| Marca | `brand` #4c007d, `brandSubtle` #efe2f5, `accent` #f6c65d, `accentSubtle` #fce9bc, `accentText` #69430a | CTA principal, controles suaves, CTA miel, etiquetas de estado y texto sobre miel suave. |
| Estados | `danger` #9e2841, `dangerSubtle` #fae6e8, `success` #176450, `info` #315685 | Validación, acciones destructivas y avisos. |
| Límites interactivos | `controlBorder` #96859d, `border.thin` 1 | Contorno de campos. El separador de superficies usa `divider`. |
| Familia tipográfica | `displayFont` Georgia en iOS, serif del sistema en Android, Georgia con respaldo serif en web | Marca, títulos de página, hero y portada. |
| Cuerpo y pesos | `fontSize` 11, 12, 14, 15, 16, 17. `weight` 500, 600, 700, 800, 900. `lineHeight` 20 y 22 | Antetítulos, etiquetas, cuerpo, campos y títulos de elementos. |
| Jerarquía tipográfica | `type.body` 15/22, `type.section` 20/800, `type.pageTitle` 42/47/700, `type.heroTitle` 32/37/700, `type.dialogTitle` 24/900 | Títulos y texto según el nivel de la interfaz. La portada conserva 43/46 en versión compacta y 62/66 en versión amplia. |
| Espaciado | `space` 4, 6, 8, 9, 10, 12, 13, 15, 16, 20, 24, 32 | Valores recurrentes del proyecto. Agrupan iconos y etiquetas, campos, contenido de tarjetas y márgenes entre secciones. |
| Radios | `radius` control 12, botón 13, mosaico 15, avatar 16, tarjeta 20 y diálogo 24 | Siluetas de controles, selección, avatares y superficies. |
| Dimensiones | `size` interacción 44 iOS / 48 Android y web, botón 48, campo 49, superficie del icono 44, avatar 52, contenido 780 | Mínimos táctiles, siluetas visuales y ancho máximo del contenido del panel. |
| Elevación | `elevation.floating` elevación 6, sombra tinta al 18 %, radio 12, desplazamiento vertical 5 | Avisos flotantes. Las tarjetas se delimitan mediante el borde. |

## Componentes y composición

- **Títulos y subtítulos.** `Title` combina antetítulo, encabezado de pantalla y descripción. Los encabezados de sección comparten `ui.section` y las descripciones usan `ui.body`. La portada y el onboarding comparten su título serif y conservan la jerarquía de entrada.
- **Tarjetas y estados.** `cardSurface` comparte fondo, borde y radio entre tarjetas de datos, carga, error y vacío. Las tarjetas de datos y los estados mantienen el espaciado propio de su contenido. Una carga prolongada usa el mensaje contextual y el botón de reintento existentes.
- **Botones y campos.** `Button` ofrece `primary` morado, `honey` para acciones destacadas, `soft` lavanda, `ghost` de texto y `danger` para acciones destructivas. `Field` y `DateField` usan el mismo contorno de campo y la misma señal de validación. `IconButton` separa el área táctil de la superficie visual.
- **Diálogos y avisos.** `Sheet` mantiene el ancho máximo de 540, el encabezado con cierre y el contenido desplazable. Los errores de guardado permanecen dentro del formulario. El aviso flotante respeta el área segura y la altura medida de la barra inferior.
- **Selección y navegación.** Categorías y filtros aplican `filledSelection` con texto claro. La barra inferior mantiene sus cuatro destinos, iconos y etiquetas. La pestaña activa usa relleno lavanda, contorno morado y etiqueta de mayor peso. Los estados de selección se exponen a tecnologías de asistencia.

## Movimiento y retroalimentación

Las fotos de una reseña se abren dentro de Elytra. Cuando hay varias, la miniatura y el visor muestran hasta tres capas. El visor conserva la proporción de la foto activa y ofrece controles anterior y siguiente con su posición en la colección.

Los tokens `motion` de [src/design.js](src/design.js) reúnen duraciones, escalas, distancias, resorte y movimiento reducido. La curva compartida es Bézier de salida `(0.23, 1, 0.32, 1)`. La opacidad de pulsación es 0,86 y la de un botón deshabilitado explícitamente es 0,67.

| Interacción | Propiedad y duración | Comportamiento |
|---|---|---|
| Botones principal y miel, tarjetas de cita | Escala 0,95 en botones y 0,97 en tarjetas. Compresión de 90 ms, vuelta de 170 ms y opacidad inmediata. | Se interpola la superficie interior y se conserva el área táctil. Las tarjetas de lista permanecen estables cuando cambian los datos. |
| Categorías y filtros | Borde interior de escala 0,94 a 1 y opacidad en 180 ms. | La selección y sus resultados se aplican inmediatamente. Las pestañas cambian de inmediato. |
| Corazones editables | Escala hasta 1,18 en 90 ms y retorno con resorte de 300 ms y amortiguación 0,86. | Solo responde el corazón pulsado. La calificación se aplica inmediatamente. |
| Diálogo | Entrada por opacidad y escala 0,96 → 1 en 240 ms. Cierre inmediato. | Se conserva el ciclo de teclado, modal y foco. |
| Aviso | Opacidad y desplazamiento vertical de 12 dp en nativo. Entrada de 230 ms y salida de 160 ms. | En web la salida usa el recorrido de 25 px del preset. Los avisos consecutivos reutilizan la vista visible. |
| Detalle de cita | Opacidad y desplazamiento de 14 dp. Entrada en 250 ms y salida en 220 ms. | El origen permanece montado. Al regresar, recupera interacción y foco desde el inicio de la salida. |

Las vistas desplazables ocupan el espacio disponible entre las barras y permiten que el contenido crezca según los datos y el tamaño de letra. Los estados vacíos explican qué falta y qué acción permite avanzar. Los diálogos ajustan su área desplazable al espacio disponible con el teclado.

La preferencia del sistema se observa desde un único proveedor. Con movimiento reducido, los cambios son inmediatos y conservan las señales de selección y opacidad. Las animaciones interpolan opacidad, escala y desplazamiento sin cambiar dimensiones. Una pulsación siguiente puede interrumpir el retorno y la salida del detalle respeta una apertura posterior.

## Accesibilidad y convenciones

- Conservar los mínimos táctiles, la separación entre acciones, la restauración de foco y las asociaciones entre campos y errores. La confirmación de un estado vacío sigue dependiendo de los datos recibidos.
- El borde de campo mezcla 65 % de `textMuted` y 35 % de `divider`. Tiene **3,37:1** sobre la superficie y **3,21:1** sobre el fondo crema. El texto de los botones morado, miel, suave y destructivo alcanza **12,89:1**, **10,32:1**, **10,52:1** y **6,19:1**, respectivamente, en reposo. Al añadir variantes, revisar texto normal con el umbral de 4,5:1 y señales visuales necesarias con 3:1. [Contraste de texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Contraste no textual](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- Usar alturas mínimas y permitir saltos de línea para que texto y acciones crezcan al ampliar la fuente. El formulario conserva el desplazamiento con teclado. La portada pasa a dos columnas a partir de 780 si el ancho dividido por la escala tipográfica llega a 560.
- La opacidad al presionar un botón habilitado es 0,86. El cálculo sobre fondo crema y superficie clara conserva al menos 4,5:1 en todas las variantes. El botón miel también se comprobó sobre el hero morado.
- Reutilizar los estilos compartidos por función. Las proporciones de ilustraciones, sus colores locales, el ancho del diálogo y los ajustes exclusivos de una pantalla se definen junto a esa vista.
- Evitar variantes que difieran solo por unos píxeles, adornos que parezcan interactivos, divisores tenues usados como único límite de un campo y estados seleccionados señalados únicamente por cambios sutiles de color.
