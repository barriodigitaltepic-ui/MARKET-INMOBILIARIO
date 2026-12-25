# Fichas de propiedades

Cada archivo JSON de esta carpeta representa una propiedad vinculada exclusivamente a este asesor.

## Reglas

- Copia `plantilla-propiedad.json` para cada inmueble.
- Usa un identificador estable y único.
- Conserva `estado: "draft"` y `publicada: false` mientras la ficha esté incompleta o pendiente de autorización.
- Para publicar, completa y verifica todos los datos y cambia a `estado: "published"` y `publicada: true`.
- Agrega el objeto de la ficha al arreglo `propiedades` del `../index.json`.
- Las imágenes deben guardarse dentro de la carpeta `../imagenes/` de este asesor y sus rutas deben quedar en el arreglo `imagenes`.
- No reutilices fichas, imágenes ni datos de otro asesor.
- El catálogo general y la vista individual leen el subíndice; no basta con subir el archivo JSON sin agregarlo al arreglo `propiedades`.

El buscador admite ubicación y precio como objetos, tal como aparecen en la plantilla oficial.
