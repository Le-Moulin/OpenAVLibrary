# Datos y contrato de publicación

Usa los archivos JSON en UTF-8 publicados para un catálogo sin conexión, una importación masiva o cálculos reproducibles. Los datos técnicos se ofrecen bajo CC0-1.0. Conserva los identificadores estables y guarda aparte los datos de tus proyectos. [Manifiesto de la versión](./data/manifest.json) · [Versiones etiquetadas](https://github.com/Le-Moulin/OpenAVLibrary/releases)

## Elegir una integración {#integrate}

Para búsquedas puntuales, prueba la [API pública](#api/first-request) sin clave. Para un complemento, incluye una versión de los [archivos JSON](#data/files) que necesitas. Para calcular localmente, usa los [módulos JavaScript](#data/verify). Para asistentes, elige [MCP](#mcp).

Los productos libres y propietarios pueden usar los datos técnicos bajo CC0. Al redistribuir código Apache-2.0, incluye la licencia, conserva los avisos aplicables e identifica los archivos modificados. Los medios de terceros y los precios quedan fuera. La API pública no garantiza disponibilidad. [NOTICE](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/NOTICE) · [Apache-2.0](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/LICENSE)

## Probar una importación local {#offline}

Guarda [import_catalog.py](https://github.com/Le-Moulin/OpenAVLibrary/blob/f59e06dc6763ab7a76d39a19bfa3b29c89437063/examples/import_catalog.py) en el directorio actual del terminal. El ejemplo usa Python 3.11 o posterior sin dependencias. Verifica el archivo y lee solo el manifiesto y el catálogo principal. El resultado esperado es la versión 0.8.1 con 1233 fichas.

~~~sh
curl -fL https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v0.8.1/OpenAVLibrary-0.8.1-data.zip -o data.zip
python3 import_catalog.py data.zip 00e827627f948280ab8faaec38b7fdea8f30a5dc70e3d4312daf77525f75acb6
~~~

## Actualizar un proyecto existente {#upgrade}

Guarda el ID sin cambios y la versión junto con el proyecto. Separa las medidas locales. Revisa las bajas y modificaciones antes de migrar. Ignora campos opcionales desconocidos y rechaza formatos desconocidos. Guarda el ZIP anterior para volver atrás. Añade --previous ANTERIOR.zip SHA256 al comando Python para comparar el catálogo principal. Verifica las extensiones por separado.

## Trabajar durante una interrupción {#mirrors}

Distribuye una versión verificada con la aplicación. El ejemplo Python consulta primero la caché local, después Cloudflare y GitHub Releases. Ambas fuentes deben coincidir con la misma huella. No cambies de versión en caso de fallo. Los servicios públicos no garantizan la disponibilidad.

[Python](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/examples/fetch_catalog.py) · [Cloudflare ZIP](https://data.openavlibrary.org/releases/0.8.1/data.zip) · [GitHub ZIP](https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v0.8.1/OpenAVLibrary-0.8.1-data.zip) · [SHA-256](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/upstream/releases.json)

## Archivos de la versión {#files}

| Archivo | Contenido |
| --- | --- |
| [manifest.json](./data/manifest.json) | Formato `oavl-1`, versión, licencia, cantidad de registros principales y sumas SHA-256. |
| [hardware.json](./data/hardware.json) | Lista de proyectores, objetivos, paneles LED, trusses y bases. |
| [accessories.json](./data/accessories.json) | Lista de extensión para bastidores y carcasas. `compatibleProjectors` hace referencia a identificadores de equipos. |
| [projector-inventory.json](./data/projector-inventory.json) | Referencias del fabricante sin datos de cálculo. La búsqueda las marca con `inventoryOnly`. |
| [pjlink.json](./data/pjlink.json) | Funciones PJLink por modelo con condiciones y páginas de los manuales. |
| [systems.json](./data/systems.json) | Dimensiones, espacio en rack, tomas y fuentes. |
| [optics.json](./data/optics.json) | Gráficos de distancia de los fabricantes por identificador de objetivo o de proyector con óptica fija, con fuentes y cuerpos aplicables. |
| [archives.json](./data/archives.json) | URL archivadas de las fuentes y fechas separadas de captura y verificación. |
| [wording.json](./data/wording.json) | Traducciones de las notas y etiquetas del catálogo. |

Guarda una copia del manifiesto con los archivos importados. Para reproducir la versión exacta, fija el commit de Git y verifica los bytes antes de interpretar el JSON. Usa `sha256[filename]` para los archivos base y `extensions[filename].sha256` para las extensiones. `records` cuenta los equipos de la lista principal. Cada extensión tiene su propio recuento. Mantén separadas las entradas de equipos y accesorios para las aplicaciones que esperan el esquema base.

## Campos y unidades {#fields}

| Campos | Interpretación |
| --- | --- |
| `id`, `kind`, `brand`, `model` | Identificador estable, familia, fabricante y variante comercial. La denominación de un modelo puede abarcar varias versiones. |
| `url`, `checked`, `geometrySource`, `cadUrl` | Referencia pública, fecha de comprobación en formato ISO y enlaces opcionales al plano y el CAD externo. |
| `size`, `weight`, `power` | Dimensiones XYZ en m, masa en kg, potencia en W. Y apunta hacia arriba. Los trusses rectos siguen el eje X. Consulta `dimensionBasis` si está disponible. |
| `powerBasis`, `averagePower`, `scanRatio` | Tipo de potencia si se conoce. La media LED se expresa en W por panel junto al máximo. La relación de barrido es una fracción como 1/8. |
| `resolution`, `matrixResolution` | Resolución de salida y matriz física, ancho y alto en píxeles. |
| `resolutionModes` | Resoluciones de salida documentadas. La lista puede incluir la resolución principal. |
| `processingResolution` | Resolución de procesamiento interno de vídeo. |
| `inputModes`, `inputSource` | Algunos formatos admitidos con `resolution` y límite documentado `maxHz`. Consulta la fuente del modo de señal para los límites de conexión y color. |
| `panelSize`, `pitch` | Ancho y alto del módulo LED en m, paso de píxel en mm. |
| `lenses`, `lensProfiles`, `lumens` | Identificadores de objetivos compatibles, valores específicos por objetivo con su fuente y flujo luminoso en lm. Se distingue el flujo del cuerpo y el de cada combinación documentada. |
| `throwRange`, `throwDistance`, `diagonalRange` | Distancia óptica dividida por el ancho de imagen, intervalo de distancias en m e intervalo de diagonales en pulgadas. |
| `shiftRange`, `shiftAtLimit` | Fracciones con signo hacia la izquierda, derecha, abajo y arriba respecto de la imagen completa, seguidas del intervalo vertical disponible en el extremo horizontal si está documentado. |

`shiftConvention` controla la presentación. Una fracción almacenada de 0,1 se muestra como un 10 % con `full` o un 20 % con `half`. En los cálculos, sigue usando fracciones de la imagen completa. Aplica cada gráfico de distancia al cuerpo y al formato de imagen documentados. Para una regla `[slope, intercept]`, la distancia en centímetros es la pendiente por la diagonal en pulgadas más la ordenada en el origen. Considera desconocidos los campos ausentes. Usa el plano citado para los puntos de referencia dimensionales y comprueba el desplazamiento simultáneo de los dos ejes con un gráfico documentado. [Comprobaciones de proyección](#calculator) · [Geometría de planificación](#models)

## Verifica y lee una versión {#verify}

Ejecuta este script en Node.js desde una copia del repositorio. Verifica todas las sumas de comprobación de los JSON publicados y busca los 11 300 lm documentados para la combinación Epson.

```sh
node --input-type=module <<'JS'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { catalog } from './index.mjs'

const read = file => readFileSync('site/data/' + file)
const manifest = JSON.parse(read('manifest.json'))
const digests = { ...manifest.sha256 }
for (const [file, extension] of Object.entries(manifest.extensions ?? {})) {
  digests[file] = extension.sha256
}
for (const [file, expected] of Object.entries(digests)) {
  if (createHash('sha256').update(read(file)).digest('hex') !== expected) {
    throw new Error('Checksum mismatch: ' + file)
  }
}
const db = catalog(JSON.parse(read('hardware.json')))
console.log(db.pair('epson-eb-pu2213b', 'epson-elplu03s').pairLumens)
JS
```

## Genera los archivos a partir de las fuentes {#rebuild}

Edita los archivos de origen en `catalog/` y `additions/`. Ejecuta `python3 tools/build.py` en la raíz del repositorio, revisa los archivos regenerados en `site/data/` y ejecuta `python3 tools/build.py --check`. El proceso valida sin conexión los datos y las referencias públicas. Guarda las observaciones comerciales y las propuestas privadas fuera de la versión técnica. [Proceso de contribución](#contribute) · [Modificar un campo en el repositorio](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/data.md#changing-a-field)
