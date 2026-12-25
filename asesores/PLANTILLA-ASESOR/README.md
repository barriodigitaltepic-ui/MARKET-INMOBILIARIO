# Plantilla para dar de alta un asesor

Para conectar un asesor nuevo:

1. Crear una carpeta única: `asesores/<slug-del-asesor>/`.
2. Crear dentro `index.json` con los datos confirmados del asesor, su teléfono de contacto, perfil público, foto, especialidades y el arreglo `propiedades: []`.
3. Crear `propiedades/` y `imagenes/` dentro de su carpeta.
4. Copiar `propiedades/plantilla-propiedad.json` dentro de `propiedades/` para cada inmueble, completar solo datos verificados y cambiar el estado a `published` y `publicada: true` al autorizar su publicación.
5. Agregar al índice general `asesores/index.json` una entrada con `id`, `nombre`, `catalogo: "asesores/<slug-del-asesor>/index.json"` y `conectado: true`.

No se debe conectar un perfil hasta que su identidad y datos hayan sido confirmados. Para suspender su presencia pública, cambiar `conectado` a `false` en el índice general o en el subíndice. No borrar su carpeta ni sus fichas.

## Estructura esperada

```
asesores/
  index.json
  <slug-del-asesor>/
    index.json
    propiedades/
      README.md
      plantilla-propiedad.json
      <id-propiedad>.json
    imagenes/
      README.md
      <archivos-de-fotografia>
```

## Formato mínimo del subíndice

```json
{
  "version": 1,
  "asesor": {
    "id": "slug-del-asesor",
    "nombre": "Nombre confirmado",
    "telefono": "10 dígitos",
    "perfil": "https://...",
    "foto": "asesores/<slug-del-asesor>/imagenes/perfil.jpg",
    "ubicacion": "Zona de trabajo",
    "especialidades": [],
    "descripcion": ""
  },
  "conectado": true,
  "propiedades": []
}
```

El catálogo general recorre cada entrada conectada y su subíndice. La vista "Mis propiedades" limita la consulta al identificador del asesor. Los perfiles y propiedades no se mezclan entre carpetas.
