# OAXAF

Marketplace inmobiliario de Oaxaca. Sitio estático dentro del repo de
TABIRAÍCES, pero **independiente**: no comparte CSS, JS ni despliegue con
`web/`.

## Stack

HTML multipágina + CSS escrito a mano + JavaScript vanilla. Sin build, sin
Tailwind, sin dependencias. Cloudflare Pages con `oaxaf` como directorio de
salida.

## Estructura

- `index.html` — Portada con buscador
- `propiedades.html` — Resultados y filtros
- `propiedad.html` — Ficha individual (`?id=ox-001`)
- `favoritos.html` — Guardados del visitante
- `publicar.html` — Planes y alta de propiedad
- `asesores.html` — Directorio de asesores
- `404.html` — Página de error
- `sitemap.xml` · `robots.txt` — SEO, se regeneran a mano
- `assets/css/oaxaf.css` — Hoja única con los tokens de la paleta
- `assets/js/datos.js` — Catálogo de propiedades
- `assets/js/oaxaf.js` — Toda la lógica del sitio

## Reglas

1. **Una sola hoja de estilos.** Los colores salen de las variables de
   `:root`; no se escriben hex sueltos en el HTML.
2. **Validar JS con `node --check`** antes de subir.
3. **Mobile-first.** Cada página se revisa a 390 px antes de darla por buena.
4. **El número de WhatsApp va en `oaxaf.js`** como constante `WHATSAPP`.
5. **Los datos viven en `datos.js`.** Ninguna propiedad se escribe a mano en
   el HTML: si aparece en pantalla, salió del catálogo.
6. **`oaxaf.js` se ramifica por `data-pagina`** del `<body>`; funciones nuevas
   se enganchan ahí, no con archivos por página.
7. **Al agregar o quitar propiedades, regenerar `sitemap.xml`.**
8. **Nada de cifras que mezclen venta y renta** en un mismo dato: un "desde
   $11,000" junto a casas de millones confunde más de lo que informa.

## Paleta

| Variable | Color | Uso |
|---|---|---|
| `--azul` | `#218DAE` | Marca |
| `--cian` | `#2BBBD7` | Acentos y estados activos |
| `--arena` | `#FCE59A` | Fondos suaves |
| `--amarillo` | `#FFD758` | Botones de acción |
| `--azul-800/900` | `#0F4A5F` / `#0B3C4E` | Texto y superficies oscuras |

## Datos del negocio

| Dato | Valor |
|---|---|
| Nombre | OAXAF |
| Cobertura | Puerto Escondido, Huatulco, Mazunte, Zipolite, Puerto Ángel, Oaxaca de Juárez, Etla |
| WhatsApp | +52 958 123 4567 *(provisional)* |
| Correo | hola@oaxaf.mx *(provisional)* |

## Pendiente

El logotipo actual es provisional y se reemplaza cambiando los tres SVG de
`assets/img/` sin tocar el HTML.
