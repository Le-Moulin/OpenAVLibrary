# API HTTP

Usa la API pública en JSON para buscar equipos, consultar combinaciones documentadas y calcular proyecciones. Las consultas de lectura se realizan por HTTPS sin clave de API. [OpenAPI 3.1](./openapi.json)

## Primera consulta {#first-request}

Envía un encabezado User-Agent descriptivo. Esta búsqueda devuelve el proyector con ID `epson-eb-pu2213b`.

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  'https://oavl.moulin-club.workers.dev/v1/equipment?kind=projector&q=PU2213B&limit=5'
```

## Rutas y paginación {#routes}

| Ruta GET | Consulta y respuesta |
| --- | --- |
| `/v1` | Versión de los datos, número de fichas por familia, endpoints y límites de tráfico. |
| `/v1/equipment` | `q`, `kind`, `brand`, `accessoryType`, `limit` y `offset` opcionales. Devuelve una página de fichas resumidas. |
| `/v1/equipment/{id}` | Ficha completa en `equipment`, con su `uri`. |
| `/v1/equipment/{id}/compatibility` | `limit` y `offset` opcionales. Cada coincidencia incluye `equipment`, `relationship` y `source`. |
| `/v1/projection` | Requiere `projectorId`, `distance`, `width` y, para objetivos intercambiables, `lensId`. |

Todas las palabras de `q` deben aparecer en la ficha normalizada. Se ignoran las mayúsculas, tildes y signos de puntuación. `brand` debe coincidir con el nombre normalizado completo. Los nombres de los parámetros distinguen mayúsculas de minúsculas. Los tipos de equipo son `projector`, `lens`, `led`, `truss`, `base` y `accessory`. Los tipos de accesorio son `frame` y `enclosure`.

Los resultados paginados contienen `items`, `total`, `limit` y `offset`. Cuando aparezca `nextOffset`, úsalo como `offset` con los mismos filtros. El valor predeterminado de `limit` es 20 y el máximo es 50. Una página de compatibilidad vacía indica que la versión carece de coincidencias documentadas para esa ficha.

## Parámetros y resultados de proyección {#projection}

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  'https://oavl.moulin-club.workers.dev/v1/projection?projectorId=epson-eb-pu2213b&lensId=epson-elplu03s&distance=7.7&width=15.4'
```

`distance` es la distancia óptica a lo largo del eje nominal y `width` es el ancho de la imagen mostrada, ambos en metros. Los valores de desplazamiento `x` e `y` valen cero por omisión y son fracciones del ancho y el alto totales de la imagen, con signo positivo hacia la derecha y hacia arriba. `orientation` toma por omisión `landscape`. En `portrait`, el intervalo de desplazamiento gira con la imagen. `efficiency` multiplica el flujo publicado aplicable por un factor entre 0 y 1, con valor predeterminado de 1.

El ejemplo da una altura de imagen de 9,625 m, `fit` tanto en `optics.zoom` como en `optics.shift.status`, y unos 76 lx a partir de los 11 300 lm documentados. Comprueba el zoom y el desplazamiento por separado. `unknown` indica que faltan restricciones. `optics.lux` puede faltar cuando solo se dispone de un flujo de referencia del cuerpo. La iluminancia media estimada supone que se usa toda la imagen y deja fuera la reflectancia y la uniformidad de la pantalla. [Calculadora de proyección](./index.html#calculator)

`optics.pixelModes` enumera los modos de salida. `resolution` respeta la orientación elegida. `pixels` indica el total, `ppm` la densidad horizontal en píxeles por metro y `mm` los milímetros por píxel. El nombre opcional del formato usa las dimensiones horizontales. Las estimaciones ópticas y de luz usan el modo principal. [Comparar modos de salida y señales de entrada](#calculator/pixels)

## Respuestas y límites {#responses}

| Estado | Significado |
| --- | --- |
| `200` / `304` | Consulta correcta con JSON o representación sin cambios. Con `304`, reutiliza el cuerpo almacenado en caché. |
| `400` | Parámetro de consulta no válido, repetido o desconocido, o petición de proyección con modelo o combinación no válidos. |
| `404` | Ruta o identificador de equipo desconocido en una ruta de equipos. |
| `405` / `414` | Método no admitido o URL de más de 2048 caracteres. |
| `429` / `503` | Límite de tráfico o fallo temporal. |

Los errores HTTP devuelven `{"error":"…"}`. Las consultas correctas al catálogo incluyen `X-OAVL-Version` y un `ETag`. Respeta `Cache-Control` y usa `If-None-Match` al actualizar. El servicio alojado permite unas 60 lecturas por minuto por IP y ubicación de Cloudflare, con un máximo conjunto de 240 solicitudes por minuto en cada ubicación para todos los canales. Ante un `429`, respeta `Retry-After` y espacia los reintentos con una variación aleatoria.

Para uso masivo o reproducible, importa una versión fija de los datos. Los endpoints de contribuciones y precios tienen un contrato independiente. [Versiones de datos](#data) · [MCP](#mcp) · [Alojamiento y moderación](#hosting)
