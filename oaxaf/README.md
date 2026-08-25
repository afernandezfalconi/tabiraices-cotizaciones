# OAXAF — Marketplace inmobiliario de Oaxaca

Sitio estático para **OAXAF**: portal de compra, renta y preventa de propiedades
en la costa y los valles de Oaxaca. Multipágina, sin build y sin dependencias:
lo que está en esta carpeta es exactamente lo que se publica.

## Páginas

| Página | Archivo | Qué hace |
|---|---|---|
| Portada | `index.html` | Hero con buscador, categorías, destacadas, zonas y planes |
| Resultados | `propiedades.html` | Filtros por operación, tipo, zona, precio, recámaras y amenidades |
| Ficha | `propiedad.html?id=ox-001` | Galería, ficha técnica, amenidades, asesor y similares |
| Guardados | `favoritos.html` | Propiedades marcadas con el corazón (localStorage) |
| Publicar | `publicar.html` | Planes y formulario que entrega el alta por WhatsApp |
| Asesores | `asesores.html` | Directorio armado desde el catálogo, con la cartera de cada asesor |
| 404 | `404.html` | Página de error que Cloudflare Pages sirve sola |

## Cómo está armado

```
oaxaf/
├── index.html · propiedades.html · propiedad.html · favoritos.html
├── publicar.html · asesores.html · 404.html
├── sitemap.xml · robots.txt
└── assets/
    ├── css/oaxaf.css      # hoja única, escrita a mano
    ├── js/datos.js        # catálogo de propiedades (fuente de datos)
    ├── js/oaxaf.js        # buscador, filtros, favoritos, ficha, formulario
    └── img/               # logotipos e ilustraciones SVG
```

`oaxaf.js` decide qué inicializar según `data-pagina` en el `<body>`, así que un
solo archivo sirve a todas las páginas.

## Buscar y contactar

- **La búsqueda vive en la URL.** Filtros, orden y búsqueda por texto se
  reescriben en la query string: `propiedades.html?ciudad=Huatulco&operacion=venta`
  o `?asesor=Marisol%20Ram%C3%ADrez` abren ya filtrado.
- **Favoritos en `localStorage`**, con el conteo en el encabezado.
- **Simulador de crédito** en las fichas de venta y preventa: amortización
  francesa con enganche, plazo y tasa editables. Es una estimación y la ficha
  lo dice; no incluye seguros ni gastos notariales.

## SEO

- `sitemap.xml` lista las páginas fijas y una entrada por propiedad. **Se
  regenera a mano** cuando cambia el catálogo.
- `robots.txt` apunta al sitemap.
- La portada declara la organización en JSON-LD; cada ficha inyecta su
  `RealEstateListing` con precio, superficie y dirección.

## Paleta

| Uso | Color |
|---|---|
| Azul profundo (marca, encabezados) | `#218DAE` |
| Cian (acentos, estados activos) | `#2BBBD7` |
| Arena (fondos suaves) | `#FCE59A` |
| Amarillo (botones de acción) | `#FFD758` |

Los cuatro viven como variables en `assets/css/oaxaf.css`. Ahí mismo hay tonos
derivados (`--azul-800`, `--azul-900`) porque el azul original no da contraste
suficiente para texto pequeño sobre blanco.

## Tareas pendientes de contenido

- [ ] **Reemplazar el logotipo.** `assets/img/logo-oaxaf.svg` (fondos claros),
      `logo-oaxaf-blanco.svg` (fondos oscuros) e `isotipo-oaxaf.svg` son
      provisionales. Conservar los nombres de archivo y la proporción ~4:1.
- [ ] Cambiar el WhatsApp de demostración: `WHATSAPP` en `assets/js/oaxaf.js`,
      el enlace flotante y el pie de cada HTML (`5219581234567`).
- [ ] Sustituir el catálogo de `assets/js/datos.js` por propiedades reales.
- [ ] Cambiar las ilustraciones de `assets/img/props/` por fotografías.
- [ ] Ajustar el dominio en `<link rel="canonical">` y `og:url` de cada página,
      y en `sitemap.xml` y `robots.txt`.
- [ ] Revisar la tasa de referencia del simulador (`value="11.5"` en
      `montarSimulador`) cuando cambie el mercado.

## Datos: de archivo a API

Hoy `OAXAF.propiedades` se define en `assets/js/datos.js`. Cuando el Worker
exponga `GET /api/propiedades`, basta con llenar ese mismo arreglo desde el
`fetch` antes de cargar `oaxaf.js`: la forma del objeto no cambia y ninguna otra
pieza necesita tocarse.

Lo mismo vale para el formulario de `publicar.html`: hoy arma el mensaje y abre
WhatsApp; el punto donde se agregaría el `POST` está marcado con un comentario en
`iniciarPublicar()`.

## Despliegue

Proyecto de Cloudflare Pages independiente del sitio de TABIRAÍCES:

- **Build command:** vacío (es estático)
- **Build output directory:** `oaxaf`

## Prueba local

```bash
npx --yes http-server oaxaf -p 8788 -c-1
```

Las páginas necesitan servirse por HTTP: `propiedad.html` lee la propiedad de la
query string y los favoritos usan `localStorage`.
