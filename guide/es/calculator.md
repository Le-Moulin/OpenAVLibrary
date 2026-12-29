# Calculadora de proyección

Comprueba si un proyector y un objetivo pueden cubrir una imagen plana desde la posición propuesta. La [calculadora](./index.html#calculator) evalúa por separado la distancia y el desplazamiento del objetivo. Estima la iluminancia incidente media cuando hay un flujo nominal disponible.

[Buscar y comparar proyectores](./find.html?lang=es&width=15.4&distance=7.7)

## Configura la proyección {#setup}

Selecciona el modelo para buscar por referencia. Filtra los proyectores por marca, resolución y flujo luminoso, o las ópticas por marca y relación de tiro. La segunda selección muestra las combinaciones documentadas. Se incluyen modelos descatalogados.

1. Elige **Por proyector** para ver los objetivos compatibles documentados o **Por óptica** para ver los proyectores compatibles documentados. Con un objetivo integrado, la calculadora usa los datos ópticos del proyector.
2. Elige **Horizontal** o **Vertical** y ajusta **Fijar medida** a **Ninguna**. Introduce el ancho total de la imagen y la distancia óptica de proyección en metros. Mide la distancia a lo largo del eje óptico nominal, siguiendo la referencia del plano del fabricante.
3. Introduce el desplazamiento horizontal y vertical como porcentaje del ancho y el alto totales de la imagen en pantalla. El signo positivo corresponde a la derecha y hacia arriba. Introduce `10` para un 10 %. En una imagen de 15,40 m, equivale a un desplazamiento horizontal de 1,54 m desde el centro.
4. Consulta **Proyección** y **Rango H/V**. Abre **Datos y fuentes** para ver el método, los intervalos disponibles, la relación efectiva sobre el ancho nativo y los enlaces a las especificaciones.

## Comprueba la distancia y el zoom {#zoom}

Ajusta **Fijar medida** a **Anchura** para mantener el ancho de la imagen y usa **Zoom óptico** para calcular la distancia. Bloquea **Distancia de proyección** para mantener la posición del proyector y calcular el ancho. Introduce el valor deseado antes de bloquearlo. `0%` es la posición gran angular y `100%` la de teleobjetivo. Las posiciones intermedias se interpolan entre ambos extremos. Con **Ninguna**, cambia ambas dimensiones y consulta el zoom calculado si el resultado queda dentro del intervalo óptico. Un objetivo de focal fija carece de ajuste de zoom.

La calculadora utiliza el gráfico del fabricante para la combinación cuando está disponible y, en su defecto, la relación de proyección documentada. Los límites publicados de distancia y diagonal pueden restringir aún más la instalación. Si alguna dimensión queda fuera del intervalo útil, usa el intervalo mostrado para elegir otra posición, otro tamaño de imagen u otro objetivo. **Indeterminado** indica que faltan los datos necesarios.

## Ejemplo con el Epson EB-PU2213B y el ELPLU03S {#epson-example}

1. Abre la [combinación a 7,70 m](./index.html#calculator/epson-eb-pu2213b?lens=epson-elplu03s&width=15.4&distance=7.7&x=0&y=0&efficiency=100&orientation=landscape&lock=free). La imagen horizontal mide 15,40 × 9,625 m (unas 715 pulgadas de diagonal). Para ese ancho, la curva publicada da una distancia de 7,472 a 8,976 m. La relación efectiva es de 0,500 y el zoom está aproximadamente al 15,1 % desde el extremo gran angular.
2. Ajusta **Fijar medida** a **Anchura** y prueba con `0`, `50` y `100` en **Zoom óptico**. Las distancias calculadas son aproximadamente 7,472, 8,224 y 8,976 m. Vuelve a **Ninguna** y ajusta la distancia de nuevo a 7,70 m.
3. Introduce `10` en horizontal y `0` en vertical. El punto está en el límite horizontal. Introduce `1` en vertical. El **Rango H/V** queda fuera del intervalo aunque la distancia siga siendo válida. Esta combinación tiene un recorrido vertical nulo al llegar al límite horizontal.
4. Conserva los desplazamientos y selecciona **Vertical**. La imagen pasa a medir 9,625 × 15,40 m y los desplazamientos se convierten en `+1%` horizontal y `−10%` vertical. La distancia y la superficie se mantienen. Vuelve a **Horizontal** para recuperar los ejes originales. Consulta el manual para comprobar si se permite el montaje en vertical.
5. Restablece ambos desplazamientos a `0`. Con **Flujo luminoso utilizado** al `100%`, 11 300 lm repartidos en 148,225 m² dan unos **76 lx**. Al `80%`, dan unos **61 lx**. Los 13 000 lm de la ficha corresponden al flujo nominal del cuerpo. La calculadora usa los 11 300 lm documentados para la combinación.

Las 715 pulgadas de diagonal están dentro del intervalo registrado de 80 a 1 000 pulgadas. La calculadora muestra también el aviso de Epson sobre la posible pérdida de nitidez por encima de 500 pulgadas. Haz una prueba al tamaño previsto y comprueba el enfoque en toda la imagen.

## Interpreta y comparte el resultado {#results}

El sombreado del gráfico de desplazamiento indica el recorrido combinado cuando está documentado. Si solo existen límites por eje, la combinación puede aparecer como **Límites de desplazamiento de lente desconocidos**. Consulta el gráfico del objetivo antes de desplazarte en ambos ejes. Con un descentramiento óptico fijo, usa el valor documentado además del desplazamiento ajustable permitido.

La iluminancia media supone un haz uniforme y una imagen plana y perpendicular. La reflectancia, la luz ambiente, la proyección inclinada y el solapamiento requieren comprobaciones por separado. Si falta el flujo de la combinación, la calculadora puede mostrar como referencia el flujo del cuerpo y dejar en blanco el resultado en lux.

Selecciona **Copiar enlace** para compartir la combinación, el ancho, la distancia, la orientación, el bloqueo, los desplazamientos y el ajuste del flujo. Si el portapapeles está bloqueado, copia la URL actualizada en la barra de direcciones. Vuelve al [catálogo](#catalog) para comparar otras combinaciones documentadas.

## Resolución, densidad y paso de píxel {#pixels}

Para preparar el contenido, parte de las dimensiones de salida en píxeles. Al configurar el servidor multimedia, comprueba los formatos que admiten el proyector y toda la cadena de vídeo. La denominación «4K» por sí sola no determina la altura del archivo ni las frecuencias de imagen disponibles.

| Nombre habitual | Píxeles ancho × alto | Megapíxeles |
| --- | --- | --- |
| WXGA (una variante) | 1280 × 800 | 1,024 |
| Full HD / FHD | 1920 × 1080 | 2,074 |
| WUXGA | 1920 × 1200 | 2,304 |
| WQXGA | 2560 × 1600 | 4,096 |
| 4K UHD | 3840 × 2160 | 8,294 |
| 4K 16:10 / WQUXGA | 3840 × 2400 | 9,216 |
| DCI 4K | 4096 × 2160 | 8,847 |

Estos nombres describen la matriz de píxeles. Compara las cifras cuando el fabricante use otra denominación. Centrar una imagen UHD de 3840 × 2160 sin escalar en un cuadro de 3840 × 2400 deja 120 filas sin usar arriba y otras 120 abajo.

En el [Barco UDM-4K22](./index.html#detail/barco-udm-4k22), distingue el chip físico de 2560 × 1600, el modo de salida de 3840 × 2400 y la rejilla de procesamiento de 5120 × 3200. El [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b) acepta UHD de entrada y tiene un panel WUXGA. Comprueba el puerto, la profundidad de color y el submuestreo de crominancia en la tabla del fabricante. La ficha solo recoge algunos modos de señal.

[Prueba los dos modos del Barco](./index.html#calculator/barco-udm-4k22?lens=barco-tldplus-1-5-2-1&width=8&distance=14). Divide el ancho proyectado en milímetros entre el número de píxeles horizontales. A 8 m, el paso pasa de **2,08 mm** con 3840 píxeles a **3,125 mm** con 2560 píxeles. La densidad baja de 480 a 320 px/m. La orientación vertical intercambia los ejes. Estas estimaciones suponen una imagen plana y perpendicular al haz. La óptica, el desplazamiento de píxeles y el enfoque también afectan al detalle percibido.

En una pantalla LED, multiplica la resolución del módulo por el número de columnas y filas. Con 10 × 6 [módulos BP2V2](./index.html#detail/roe-visual-bp2v2) de 176 × 176 píxeles, prepara una imagen de **1760 × 1056 píxeles** para 5 × 3 m. El paso publicado de 2,84 mm está redondeado. Configura el procesador con el número real de píxeles de los módulos.
