# Casa Turire: sitio web

Sitio estático en Astro, en inglés (`/`) y español (`/es/`).

```
npm install
npm run dev        # http://localhost:4360
npm run build      # deja el sitio en dist/
npm run preview    # revisa dist/ en http://localhost:4362
npm run imagenes   # rehace public/ desde ../investigacion y arte/
```

`npm run imagenes` acepta una parte: `fotos`, `escenas`, `cuadros`, `marca` o `menus`. Las fotos que ya existen no se rehacen: para cambiar una, borre sus archivos en `public/fotos/`.

## Dónde se cambia cada cosa

| Para cambiar | Archivo |
| --- | --- |
| Teléfonos, correos, WhatsApp, redes, rutas | `src/datos/hotel.ts` |
| Habitaciones | `src/datos/habitaciones.ts` |
| Tours, precios y lugares cercanos | `src/datos/experiencias.ts` |
| Descripciones de fotos y grupos de la galería | `src/datos/fotos.ts` |
| Botones y textos comunes | `src/datos/textos.ts` |
| Textos de una página | `src/vistas/` (los dos idiomas en el mismo archivo) |
| Colores, letras y espacios | `src/estilos/base.css` |
| Menús en PDF | `public/menus/` |

## Reservas

`reservar()` en `src/datos/hotel.ts` arma el enlace del motor del hotel con idioma, fechas, personas y edades. La disponibilidad, los precios y el pago siguen en ese sistema. Sin JavaScript, el botón abre el mismo enlace que usa el sitio actual.

El formulario de contacto no guarda datos: prepara un correo o un mensaje de WhatsApp que la persona envía.

## El recorrido de la portada

- `src/guiones/recorrido.ts`: orden y tiempos de las escenas.
- `src/guiones/lienzo.ts`: fotos con profundidad, transiciones y línea dorada (WebGL2).
- `public/cuadros/`: 312 cuadros de la maqueta, en horizontal y vertical. Se hacen con Blender desde `arte/maqueta/`.
- Con movimiento reducido, ahorro de datos o sin WebGL2, las escenas aparecen como fotos apiladas.

## Antes de publicar

1. Confirmar las diferencias de `../investigacion/INVENTARIO.md`.
2. Poner `publicada: true` en `src/datos/hotel.ts`: quita el `noindex` y abre `robots.txt`.
3. Quitar `X-Robots-Tag` de `vercel.json`.
4. Compilar y subir `dist/`. Las 17 direcciones del sitio anterior ya redirigen; si el servidor permite redirecciones 301, conviene agregarlas ahí también.
5. Hacer una reserva de prueba con el hotel.

## Demostración para el hotel

El repositorio está conectado a Vercel (proyecto `casa-turire-demo`): cada cambio que se sube a `main` se compila y se publica solo. La dirección de las vistas previas sale de Vercel al compilar. Los ajustes están en `vercel.json`.

Mientras sea demostración, `noindex` va en las páginas, en `robots.txt` y en `vercel.json`.

No están en el repositorio, por peso o por ser originales del hotel: `arte/cuadros/` (cuadros de Blender sin comprimir) y `../investigacion/`. Hacen falta solo para `npm run imagenes`; el sitio compila sin ellos.
