# Catálogos de asesores

Este directorio contiene un índice principal y un subíndice independiente por asesor.

## Reglas de publicación

- `index.json` es el índice principal que consulta Market Inmobiliario.
- Cada asesor mantiene su propio `index.json` y sus recursos dentro de su carpeta.
- Una búsqueda por nombre de asesor consulta todas las propiedades publicadas de ese asesor.
- Una búsqueda general recorre únicamente los catálogos conectados.
- `conectado: false` oculta las propiedades de ese asesor en las búsquedas, pero no elimina fichas ni imágenes.
- Una propiedad solo se considera publicable cuando su ficha contiene información verificada y su estado es `published`.
- Al copiar una ficha de plantilla y completar sus datos, se agrega al subíndice del asesor. No se publican fichas incompletas.

## Orden de resultados

1. Recopilar y guardar primero la solicitud del comprador.
2. Buscar coincidencias exactas.
3. Mostrar coincidencias similares en un grupo separado.
4. No mostrar propiedades antes de que el comprador haya respondido el formulario de búsqueda.

No agregar datos de precio, ubicación, medidas, disponibilidad ni contacto que no hayan sido confirmados.
