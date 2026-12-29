# Añade o corrige una ficha

Puedes enviar una propuesta sin cuenta de GitHub. Una persona revisará la información antes de publicarla. Mantén los documentos privados, los datos personales y los precios confidenciales fuera de todos los campos.

## Corrige una especificación {#equipment}

1. [Busca en el catálogo](./index.html#catalog) por código del fabricante. Comprueba tensión, región, objetivo y variante para evitar duplicados.
2. Abre la ficha y selecciona **Proponer una corrección**. Si no está en el catálogo, [crea una ficha](./index.html#contribute).
3. Indica fabricante, modelo exacto, categoría y una fuente pública HTTPS. Si la especificación pública es un PDF, puedes añadir una referencia de página como `#page=9`. Anota también el número de página en la propuesta.
4. Indica el valor, la unidad, el punto de referencia y la revisión del documento. Distingue las mediciones de las estimaciones e indica las discrepancias.

Así podría redactarse una nota para un proyector con objetivo saliente. **Profundidad del cuerpo de 304 mm, 368 mm con el objetivo. Medida de delante a atrás, plano de la página 9.** Cita el [plano del fabricante](https://files.support.epson.com/pdf/pleb690e_/pleb690e_specifications_eb-l890e_en_rev01.pdf#page=9). Los datos objetivos se publican bajo CC0.

## Comunica un precio {#price}

Abre [Precios](./market.html) y selecciona el artículo, el mercado y el [tipo de observación](#market/series) antes de escribir el importe. Si cambias la selección, el campo se vacía para evitar atribuir el precio a otro producto.

Introduce el precio de una unidad sin transporte, instalación, paquetes ni descuentos especiales. Para equipos usados, elige el régimen fiscal correcto e incluye solo ventas completadas de una unidad estándar y en funcionamiento. Confirma que puedes compartir el importe. Solo las ofertas públicas requieren una URL pública. Evita adjuntar facturas, enlaces a presupuestos privados o nombres de clientes.

## Envía la propuesta y consulta su estado {#tracking}

**Descargar borrador JSON** guarda un archivo local. Una réplica estática puede ofrecer solo esta opción. En el sitio con servicio activo, usa **Enviar para revisión** para enviar una propuesta privada. Guarda de inmediato el enlace de seguimiento. Cualquier persona que disponga de él podrá consultar el estado. Consérvalo fuera de las incidencias públicas.

Las propuestas pendientes caducan a los 90 días. La decisión borra el contenido enviado y permite consultar el estado durante 90 días a partir de esa fecha. Una corrección aprobada aún requiere publicar una versión del catálogo. Un precio aprobado solo se incluye en el índice si hay suficientes fuentes.

Si falla una petición, comprueba la URL, la fecha y los campos obligatorios. Ante un HTTP 429, espera el plazo indicado. Si la respuesta de red es dudosa, evita enviar varias veces la misma propuesta.

## Trabaja en GitHub {#github}

Usa el [formulario de incidencias del equipo](https://github.com/Le-Moulin/OpenAVLibrary/issues/new?template=equipment.yml) para correcciones técnicas públicas. Si propones cambios en el código o los datos, sigue la [guía de contribución](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/CONTRIBUTING.md). Usa el formulario privado de precios para observaciones de mercado.
