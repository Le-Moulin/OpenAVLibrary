# Catálogo de equipos

Usa el [catálogo](./index.html#catalog) para identificar una variante concreta, seleccionar equipos compatibles y acceder a los planos y especificaciones que respaldan cada ficha.

## Encuentra una referencia {#search}

1. Pulsa `/` para activar el campo de búsqueda. Introduce `Epson PU2213B` para encontrar el proyector o `ELPLU03S` para el objetivo. La búsqueda ignora mayúsculas, tildes, guiones y guiones bajos en los identificadores de modelo. Deben coincidir todos los términos.
2. Selecciona una familia y, en un ordenador, una marca para acotar los resultados. Si empiezas a escribir con el campo vacío y sin marca seleccionada, la búsqueda abarca todas las familias (**Todo**). Vuelve a seleccionar una familia para limitarla.
3. Usa **Con dimensiones** y **Enlace CAD** en la barra lateral de la versión de escritorio si necesitas medidas verificadas en una fecha registrada o un archivo del fabricante. Desactiva ambos filtros si buscas un objetivo u otro equipo con pocos datos físicos.
4. Abre la ficha pulsando el nombre del modelo. El enlace **Fuente** de la fila permite consultar la referencia rápidamente. En **Fuentes**, dentro de la ficha, verás el plano acotado, los datos ópticos y la documentación sobre compatibilidad cuando estén disponibles.

Usa **Mayor flujo luminoso** en Proyectores para ordenar los cuerpos por el flujo declarado. Pulsa **Mostrar más equipos** para ampliar la lista. Comparte la URL de la ficha para conservar la variante exacta, como [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b).

Filtra por fuente de luz, matriz, resolución de salida, formato, flujo y peso. La relación de tiro debe estar en el intervalo de al menos una óptica documentada. Un estado desconocido no confirma la disponibilidad.

Las fotos aparecen en el catálogo y en el comparador. «Serie» identifica una imagen compartida por varios modelos.

[Ver modelos con foto](./index.html?photos=1). Los fabricantes, sus servidores de imágenes o Wikimedia reciben tu dirección IP. Desactiva «Fotos externas» para detener estas peticiones. Tu foto local tiene prioridad.

## Lee la ficha {#record}

Usa **Calcular** junto al objetivo o proyector compatible para abrir la calculadora con ambos modelos.

Selecciona **Con datos de proyección** para ocultar las fichas parciales. Admiten correcciones y enlazan al fabricante. No intervienen en el cálculo. Un modelo descatalogado puede seguir en alquiler.

Abre **PJLink** para consultar las funciones y sus fuentes. La ausencia de sección indica que falta la revisión. El sitio no envía comandos.

Si la fuente original no responde, abre la copia con fecha cuando esté disponible. En las fichas LED, **LED Wall Configurator ↓** descarga un panel. Guarda tu diseño antes de importar el archivo.

| Campo | Cómo usarlo |
| --- | --- |
| Modelo, notas y potencia | Comprueba el sufijo, la alimentación y el modo de funcionamiento documentado. Puede haber fichas distintas para modelos con nombres comerciales parecidos. |
| Fuentes y fecha de verificación | Abre el plano o la especificación de la variante seleccionada. La fecha indica cuándo se comprobó la fuente. |
| Dimensiones y construcción | Revisa la referencia de las medidas y la masa antes de añadir un objetivo, una jaula u holgura para conectores u otros elementos. |
| Objetivos y proyectores compatibles | Sigue el enlace de una combinación hasta la ficha correspondiente. Consulta en la calculadora su flujo y sus límites de desplazamiento específicos. |
| Raya o **Sin datos** | El valor se desconoce. Si falta un enlace de compatibilidad, el catálogo carece de una combinación documentada. |

## Selecciona una combinación a partir de un cuerpo {#shortlist}

1. Abre [EB-PU2213B](./index.html#detail/epson-eb-pu2213b). El flujo nominal del cuerpo es de 13 000 lm. En **Ópticas para este proyector**, localiza el **ELPLU03S**, con un flujo documentado de 11 300 lm para la combinación.
2. Abre la ficha del objetivo y elige **Usar en la calculadora**. Selecciona EB-PU2213B en la lista de proyectores compatibles. Con un ancho de 15,40 m a una distancia de 7,70 m, compara el tiro, el enfoque y el desplazamiento con el [ejemplo práctico](#calculator/epson-example).
3. Vuelve a la ficha del proyector y abre los enlaces de accesorios. Compara el [bastidor Epson ELPMB59](./index.html#detail/epson-elpmb59) y la [carcasa para exteriores Tempest Cyclone 55.200.L](./index.html#detail/tempest-cyclone-55-200-l). Consulta las referencias y las notas para el objetivo, la orientación de montaje y la configuración concretos. En [Bastidores y carcasas](#models/accessories) se indica qué incorporar al plano.

## Descarga los datos {#export}

La descarga **JSON** de la barra lateral contiene la tabla principal de equipos. Los [accesorios](./data/accessories.json) y los [gráficos ópticos](./data/optics.json) tienen archivos separados. El [manifiesto de la versión](./data/manifest.json) registra la versión, el número de registros y las sumas de comprobación. Consulta [Datos y formatos](#data) para reutilizar los datos por identificador y [Contribuir](#contribute) para proponer correcciones con una fuente pública.

## Descargar una ficha técnica {#sheet}

Abre una referencia y elige **Descargar → Ficha PDF**. El documento A4 contiene la versión del catálogo, la fecha de verificación, las especificaciones, los esquemas y los enlaces a las fuentes. Para un [objetivo intercambiable](#models/fitted), elígelo en la vista 3D. Vuelve al volumen del cuerpo para exportarlo sin objetivo.

**Descargar** ofrece el esquema SVG para maquetación, un CSV UTF-8 de campos y valores para hojas de cálculo y un JSON con el equipo, los identificadores relacionados, las fuentes y los datos ópticos disponibles. Los archivos se generan en el navegador. Los [lotes PDF por idioma](https://github.com/Le-Moulin/OpenAVLibrary/releases) muestran los proyectores de objetivo intercambiable sin el objetivo.

Las medidas están en milímetros. Cada vista tiene su propia escala. Si falta la profundidad, solo se muestra la vista frontal. Si faltan las medidas del objetivo suelto, el gráfico compara los [montajes documentados](#models/external) o ilustra la distancia nominal para una imagen de 4 m de ancho. Verifica tu caso en la [calculadora](#calculator) y consulta los planos del fabricante para el montaje.

## De la referencia al cableado {#workshops}

Busca por referencia del fabricante (MPN), GTIN o SKU del vendedor. Comprueba mercado y variante. En el [rack](./rack.html?lang=es), conecta dos tomas y verifica el formato de señal. JSON permite reabrir el proyecto. CSV enumera las conexiones. El [taller fotográfico](./media.html?lang=es) rectifica localmente un panel plano a partir de sus cuatro esquinas. Guarda el PNG y el JSON de las zonas.

Elige **Guiar con 2 esquinas** y señala las esquinas superior izquierda e inferior derecha de la misma cara. Comprueba el contorno amarillo antes de aplicarlo. Si los bordes son ambiguos, ajusta las cuatro esquinas.
