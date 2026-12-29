# Guía de desarrollo MCP

Conecta un cliente MCP al catálogo público para buscar equipos, consultar combinaciones documentadas y calcular la geometría de proyección. Las herramientas exponen los datos técnicos publicados como recursos de solo lectura. [API HTTP](#api)

## MCP alojado {#hosted}

Añade `https://api.openavlibrary.org/mcp` como servidor remoto con transporte Streamable HTTP. El endpoint acepta un mensaje JSON-RPC por POST, devuelve JSON y funciona sin clave. Para peticiones desde el navegador, acepta el origen del Worker y el del sitio oficial. Con otros orígenes, usa un cliente MCP nativo o el servidor local.

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' \
  'https://api.openavlibrary.org/mcp'
```

El endpoint alojado no conserva estado y admite las revisiones `2025-11-25` y `2025-06-18`. Las notificaciones aceptadas reciben `202` con cuerpo vacío. Las peticiones se limitan a 16 KiB y a unos 30 mensajes por minuto por IP y ubicación de Cloudflare, con un límite conjunto por ubicación para todos los canales. Ante un `429`, respeta `Retry-After`.

## MCP local por stdio {#local}

Clona o descomprime el repositorio y usa Node.js 22 o posterior. Ejecuta `node mcp/stdio.mjs` desde la copia de trabajo o configura el cliente con la ruta absoluta al script. Puedes hacerlo sin instalar paquetes. Si el cliente usa un PATH restringido, indica la ruta absoluta al ejecutable de Node en `command`.

```json
{
  "mcpServers": {
    "open-av-library": {
      "command": "node",
      "args": ["/absolute/path/to/OpenAVLibrary/mcp/stdio.mjs"]
    }
  }
}
```

El servidor carga `hardware.json`, `optics.json` y, si existe, `accessories.json` desde `site/data/`, relativo al script. Funciona sin conexión. Reinícialo después de actualizar los datos. Un cliente manual escribe un mensaje JSON-RPC por línea, lee las respuestas de stdout y, tras recibir la respuesta a `initialize`, envía `notifications/initialized`. Los diagnósticos se escriben en stderr.

## Herramientas y resultados {#tools}

| Herramienta | Argumentos |
| --- | --- |
| `search_catalog` | `query`, `kind`, `brand`, `accessoryType`, `limit` y `offset` opcionales. Devuelve páginas de resúmenes con identificadores estables. |
| `get_equipment` | `id`. Devuelve la ficha completa con fecha y su URI. |
| `get_compatibility` | `id`, `limit` y `offset` opcionales. Devuelve las combinaciones documentadas y sus fuentes. |
| `calculate_projection` | `projectorId`, `distance`, `width`, y `lensId`, `x`, `y`, `efficiency` y `orientation` opcionales. Indica `lensId` para ópticas intercambiables. |
| `find_projection_setups` | Buscar combinaciones para la pantalla `width, distance · minLux, minPixels, x, y, orientation, efficiency, includeUnknown, brand, projectorId, lensId, limit (1–20), offset → searchUrl` |
| `compare_projection_setups` | Comparar de 2 a 4 combinaciones `width, distance, choices[{projectorId, lensId?}] · x, y, orientation, efficiency → comparisonUrl` |
| `prepare_equipment_proposal` | Crear un borrador para revisar sin enviarlo. Solo datos públicos. `sourceUrl, notes, (id / manufacturer + model + category), lang? → reviewUrl` |
| `prepare_panel_photo` | Preparar el recorte local sin enviar imágenes. `id, view · widthMm + heightMm, corners → studioUrl` |
| `calculate_led_wall` | Dimensiones, píxeles, peso y potencia de los paneles. `id, columns, rows` |
| `prepare_equipment_list` | Cantidades y precios unitarios opcionales aportados por el usuario. `lines[{id, quantity, unitPrice?}], currency` |
| `check_signal_route` | Comprobar la función de las tomas. Verificar el formato de señal por separado. `fromId, toId, fromPort, toPort` |

Todas las palabras normalizadas deben coincidir. `brand` debe coincidir con el nombre normalizado completo del fabricante. Las páginas tienen 20 elementos por omisión y un máximo de 100. Para continuar, repite los argumentos con `offset` igual a `nextOffset`. Usa el identificador exacto que devuelve la búsqueda.

Las llamadas correctas devuelven `structuredContent` y una copia de ese JSON como texto. Para proyección, usa metros para la distancia óptica y el ancho mostrado, fracciones de la imagen completa para el desplazamiento y valores de 0 a 1 para la eficiencia. Como en la API, consulta por separado el estado del zoom y el del desplazamiento. [Ejemplo de proyección y unidades](#api/projection)

## Recursos y errores {#resources}

Usa `resources/list` y `resources/templates/list` para descubrir recursos, y `resources/read` para leer JSON. Las URI de colecciones son `openav://catalog/index`, `openav://catalog/hardware`, `openav://catalog/optics` y `openav://catalog/accessories`. Una ficha individual usa `openav://catalog/equipment/{id}`. Para obtener la lista completa de equipos, usa stdio local o la [descarga estática](./data/hardware.json).

Comprueba primero `error` de JSON-RPC y después `isError` en el resultado de la herramienta para detectar argumentos incorrectos, equipos o combinaciones desconocidos. Algunos ejemplos son `-32602` para parámetros RPC incorrectos o herramientas desconocidas, `-32002` para recursos no disponibles o una conexión local sin inicializar y `-32700` para JSON mal formado. El transporte remoto puede devolver HTTP `403` por origen rechazado, `405` por un método distinto de POST u OPTIONS, `406` por un encabezado Accept incompatible, `413` por un cuerpo demasiado grande y `415` por un tipo de contenido distinto de JSON.

Ejecuta `node --test tools/mcp.test.mjs` desde el repositorio para comprobar el catálogo local y el protocolo. Para incorporar el controlador en otra aplicación, consulta la [documentación MCP del repositorio](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/mcp.md).

## Resultado de proyección interactivo {#widget}

En clientes compatibles con MCP Apps, incluidas algunas sesiones de ChatGPT, `calculate_projection` puede mostrar una tarjeta. Cambia entre metros y pies o despliega los límites ópticos. Comprueba el zoom y el desplazamiento por separado. Consulta los valores sin verificar con el fabricante.

Abre `calculatorUrl` para modificar los mismos ajustes en la calculadora pública. El desplazamiento es positivo hacia la derecha y hacia arriba, incluso en vertical. El parámetro opcional `mode` usa la resolución del equipo antes del giro, por ejemplo `2560x1600`. Solo cambia la densidad de píxeles. Si una dimensión en metros o un porcentaje en valor absoluto alcanza 100000, `calculatorLinkWarning` explica por qué la calculadora no puede recuperar ese valor.

Usa `libraryUrl` para abrir las fichas del equipo. Los clientes sin tarjeta reciben los mismos enlaces en el JSON y el texto. Los enlaces utilizan el catálogo público actual.
