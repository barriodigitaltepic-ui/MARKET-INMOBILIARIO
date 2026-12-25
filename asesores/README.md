# Catálogos de asesores

Este directorio contiene un índice principal y un subíndice independiente por asesor.

## Conexión entre índices

- `asesores/index.json` es el directorio maestro.
- Cada entrada apunta mediante `catalogo` al subíndice individual del asesor.
- El subíndice individual conserva los datos del asesor y su arreglo `propiedades`.
- Cada ficha de propiedad pertenece a un único subíndice; sus imágenes deben permanecer en la carpeta de ese asesor.
- El catálogo general recorre solo entradas con `conectado: true` y subíndices que no estén desactivados.
- La vista `catalogo.html?asesor=<id>` consulta exclusivamente ese subíndice.
- El directorio público de asesores se genera leyendo los mismos índices; no mantiene tarjetas de asesores independientes ni datos duplicados.

## Publicación de propiedades

- Una propiedad solo se muestra si `publicada: true` o `estado: "published"`.
- Las fichas en borrador nunca se muestran.
- Precio y ubicación aceptan la estructura de objetos de la plantilla oficial.
- Las URL de publicación y perfil se muestran como enlaces externos cuando existen.
- No inventar precios, ubicación, medidas, disponibilidad, condiciones ni datos de contacto.

## Alta de asesores

Seguir `PLANTILLA-ASESOR/README.md`. No agregar un asesor al índice maestro hasta contar con sus datos confirmados y su carpeta individual.

## Suspensión

Cambiar `conectado` a `false` para ocultar al asesor de las búsquedas públicas sin borrar su información, imágenes ni fichas.
