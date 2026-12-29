# Alojamiento y moderación

Puedes alojar el catálogo y la calculadora en cualquier servidor HTTP estático. Para recibir contribuciones y publicar índices de precios en el mismo sitio, usa el servicio portátil de Python con SQLite. También puedes desplegar un Worker con D1 para la API pública, MCP remoto y una cola privada de revisión. Ejecuta los comandos siguientes desde la raíz del repositorio. [Opciones de despliegue en el repositorio](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/hosting.md)

## Catálogo estático {#static}

Publica el contenido de `site/` en una misma URL, incluidos `data/` y `guide/`. Sirve esos archivos desde un servidor HTTP propio o publica ese directorio en un servicio estático como GitHub Pages, Codeberg Pages o Netlify. Mantén juntos los archivos del mismo commit para que el catálogo, el manifiesto y las guías queden sincronizados. En una copia estática puedes exportar las contribuciones en JSON desde el formulario.

Prueba la copia local mediante HTTP para que el navegador pueda cargar los módulos y los datos.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Abre `http://127.0.0.1:8080/` en el navegador. [Datos versionados](#data)

## Servicio SQLite {#sqlite}

Usa Python 3.11 o posterior con SQLite. El servicio funciona en cualquier equipo con esos requisitos, o en un contenedor. Sirve el sitio y las rutas de contribuciones y precios con el mismo origen. Por omisión escucha en `127.0.0.1:8080` y guarda la base de datos en `server/.private/market.sqlite3`.

```sh
python3 server/oal.py serve
curl -fsS 'http://127.0.0.1:8080/api/prices?id=panasonic-pt-rq25k&country=FR'
```

Ejecuta `curl` en otra terminal. Una base vacía devuelve `indices: []`. Para cambiar de base de datos o de directorio público, añade la opción global `--db` o `--site` antes de `serve`. El catálogo se carga desde `data/hardware.json` en el directorio público elegido. Guarda la base de datos, el WAL y las copias de seguridad en un almacenamiento persistente fuera de ese directorio.

```sh
docker build -f server/Dockerfile -t openavlibrary .
docker run --name openavlibrary -p 127.0.0.1:8080:8080 \
  -v oal-market:/var/lib/oal openavlibrary
```

Publica el servicio tras un proxy inverso HTTPS, por ejemplo Caddy o Nginx. Conserva el encabezado `Host` original y configura los registros para omitir o enmascarar las URL privadas de seguimiento. Usa `serve --trusted-proxy PROXY_IP_ADDRESS` solo con un proxy de confianza que reemplace `X-Real-IP` con la dirección verificada del cliente. El servicio Python expone contribuciones e índices de precios en `/api/`. [Referencia del servicio SQLite](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/server/README.md)

Para alojar por tu cuenta la API REST y MCP remoto, ejecuta `node server/catalog-http.mjs` en la raíz del repositorio con Node.js 22 o posterior. El servicio de catálogo independiente ofrece `/v1` y `/mcp` en `http://127.0.0.1:8090` por omisión. Si también necesitas contribuciones y precios, usa el servicio Python por separado. Para el acceso público, configura `OAVL_SITE` con la URL pública del sitio y una barra final. En el proxy inverso HTTPS, envía `Host: 127.0.0.1:8090` al servicio Node. [Opciones de despliegue](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/hosting.md) · [MCP local por stdio](#mcp/local)

## Moderación en SQLite {#sqlite-review}

Usa una terminal privada y la base de datos de la aplicación. Sustituye el número de la cola por uno real y la organización del vendedor por la verificada de forma independiente. Los dominios de la misma organización comparten una clave de fuente.

```sh
python3 server/oal.py list
python3 server/oal.py show 42
python3 server/oal.py source-add retailer-group --host shop.example
python3 server/oal.py approve 42 --source retailer-group
python3 server/oal.py prune
```

Usa `approve 42` sin `--source` para equipos e integra las correcciones aceptadas a través del repositorio. Usa `reject 42` para cerrar una propuesta que no se pueda verificar o retirar una observación de precio. Tras la revisión, el servicio SQLite calcula los índices que cumplen los requisitos a partir de las observaciones aprobadas. Para operar sobre la instancia Docker, usa `docker exec openavlibrary python server/oal.py --db /var/lib/oal/market.sqlite3 list` y sustituye `list` por la orden de moderación. Programa `prune` sobre esa misma base. [Proceso de contribución](#contribute)

## Cloudflare Worker con D1 {#worker}

Despliega `edge/worker.mjs` como punto de entrada con los módulos ES que prepara el script. El Worker comprueba las sumas de la versión integrada. El script genera un mapa JSON de nombres de archivo y código de los módulos para la carga multiparte e incluye el archivo generado `edge/bundle.mjs`.

```sh
python3 tools/build.py --check
node tools/openapi.mjs --check
node tools/worker-bundle.mjs > oavl-worker-modules.json
```

Aplica `edge/schema.sql` a una base D1 privada y vincúlala como `DB`. Configura los límites de tráfico `READ`, `RPC`, `WRITE` y `BURST` con identificadores de espacio de nombres separados y un periodo de 60 segundos. Los límites del proyecto desplegado son 60, 30, 5 y 240, respectivamente. Activa un Cron Trigger diario para aplicar la retención y oculta o desactiva los registros de rutas de seguimiento.

Si la interfaz se sirve en otro dominio, configura conjuntamente la base de la API y los orígenes que el Worker autoriza para el navegador. El repositorio ya conecta el origen del sitio oficial con su Worker. Los demás sitios usan por defecto rutas de contribución del mismo origen. [Operación de la API del Worker](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/api.md#operations) · [API HTTP](#api) · [MCP remoto](#mcp/hosted)

## Moderación en D1 {#d1-review}

Usa una sesión privada de administración D1. Consulta `review_queue` y modifica `status`, `decided_at` y `payload = NULL` en una sola operación al resolver una propuesta pendiente y vigente. La aprobación actualiza el seguimiento. Integra los equipos comprobados a través del repositorio. Calcula aparte los agregados de precios elegibles y publícalos en `published_price_indices` según las reglas de fuentes mínimas, embargo y caducidad. El Worker sirve las series resultantes y borra los registros caducados. [Ejemplos SQL en D1 y reglas de publicación de índices](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/edge/review.md)

## Peticiones de contribución {#contributions}

Ambos servicios aceptan JSON estructurado de hasta 4 KiB mediante `POST /api/contributions`. Envía `Content-Type: application/json`. Una petición aceptada devuelve `202` con `status: "pending"` y una `trackingUrl` privada. Un GET a esa URL devuelve el estado. Mantén la URL en secreto, ya que el enlace basta para acceder al seguimiento. `400` indica datos no válidos, `403` un origen rechazado, `404` un enlace desconocido o caducado, `413` un cuerpo demasiado grande y `429` un límite de tráfico o de cola. Respeta `Retry-After` ante un `429` y evita los reenvíos automáticos.

Los índices públicos se consultan con `GET /api/prices?id=panasonic-pt-rq25k&country=FR`. Los importes se expresan en unidades de su moneda y las consultas de mercado usan un código de país de dos letras mayúsculas. Guarda las bases de datos, los registros privados y las copias de seguridad fuera del directorio público. [Esquema de envío](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/server/README.md#api) · [Agrupación de las series de precios](#market)
