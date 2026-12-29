# Modelos 3D y volúmenes de ocupación

Incorpora equipos a escala al plano del recinto y reserva espacio para objetivos, soportes, cableado y acceso. Abre la ficha del equipo en el [catálogo](./index.html#catalog) para ver los modelos y planos disponibles.

## Elige la geometría {#choose-geometry}

| Recurso | Contenido |
| --- | --- |
| **Volumen exterior 3D** | Prisma rectangular construido con las dimensiones completas de la ficha. Requiere tres dimensiones positivas, una ficha con fecha y una referencia. Consulta la base de las medidas para saber qué incluye el volumen. |
| **Modelo 3D** | Mallas de planificación para determinados proyectores, paneles LED y tramos rectos de truss. Las dimensiones proceden de las fuentes enlazadas. Las rejillas, los bastidores y las diagonales son esquemáticos. |
| **Archivo CAD del fabricante** | Archivo externo o página de descarga en **Fuentes**, si existe. Revisa la variante exacta, las unidades, la revisión del plano y las condiciones de reutilización. Algunos enlaces abarcan toda una serie. |

Arrastra la vista previa para girarla o selecciónala y usa las flechas del teclado. Pulsa `Home` (Inicio) o elige **Restablecer vista** para volver a la posición inicial. Si la ficha carece de un volumen completo y de un modelo, consulta el plano del fabricante.

## Exporta a la escala correcta {#export}

1. Abre [Epson EB-L890E](./index.html#detail/epson-eb-l890e). La vista inicial **Modelo 3D** incluye el objetivo y muestra 440 × 138 × 340 mm. Selecciona **Modelo GLB** para descargarlo.
2. Selecciona **Volumen del chasis** para ver una profundidad de 304 mm desde la cara frontal de la carcasa. Elige **Descargar volumen GLB (m)**. En el modelo detallado, el conjunto óptico instalado sobresale 36 mm. El [EB-L690SE](./index.html#detail/epson-eb-l690se) de tiro corto tiene una profundidad instalada de 368 mm, incluidos los 64 mm que sobresale el objetivo.
3. Importa el GLB en metros y comprueba una medida conocida, como los 0,440 m de ancho del EB-L890E. Revisa cómo la aplicación receptora convierte los ejes antes de situar el modelo en un plano.

En equipos con carcasa, los ejes locales `X` e `Y` se centran en la cara delantera, `Y` apunta hacia arriba y `Z` aumenta hacia atrás. La malla detallada sitúa la cara frontal de la carcasa en `Z = 0` y el objetivo saliente en `Z` negativo. Cuando está disponible, **Coordenadas de los puntos de referencia** indica el centro del objetivo y los puntos de montaje en milímetros. En el archivo GLB del volumen aparecen como nodos identificados, en metros. El marcador del objetivo corresponde a la cara delantera. Para [calcular el tiro](#calculator/setup), usa la referencia de distancia óptica del fabricante.

## Bastidores y carcasas {#accessories}

Abre el accesorio desde la ficha del proyector y consulta la fuente correspondiente antes de incorporar su volumen. El [bastidor Epson ELPMB59](./index.html#detail/epson-elpmb59) tiene unas dimensiones publicadas de 722 × 354 × 642 mm y una masa de 13,5 kg para el bastidor completo. La [carcasa para exteriores Tempest Cyclone 55.200.L](./index.html#detail/tempest-cyclone-55-200-l) mide 860 × 460 × 860 mm y pesa 46 kg en configuración horizontal. La guía de pedidos indica la serie Epson EB-PU22xx como combinación habitual. Confirma la referencia exacta del proyector, el objetivo y la variante pedida.

Coloca el accesorio y el proyector como objetos separados. El volumen representa las dimensiones exteriores. Comprueba en el plano de instalación la abertura útil, el margen de ajuste, la ventilación, las puertas de acceso, las salidas de cables y el espacio de trabajo. Usa las fijaciones y holguras que indique el fabricante para esa orientación. Incluye la masa de los demás componentes al calcular el peso del conjunto instalado.

## Trusses, placas de base y LED {#truss-led}

En un tramo recto de truss, el eje local `X` es longitudinal. El volumen del [Prolyte VER-H30V-L025](./index.html#detail/prolyte-ver-h30v-l025) mide 250 mm en `X` y su sección nominal es de 290 × 290 mm. Coloca las [placas de base](./index.html#detail/global-truss-f14base) por separado y comprueba la geometría del conjunto con la serie, los conectores y los planos del proveedor correspondiente. Usa las tablas de carga del fabricante y el proyecto de rigging para decidir la capacidad y el montaje.

Las dimensiones del panel LED corresponden al ancho y alto del módulo. El volumen añade su profundidad. Como ejemplo, coloca cuatro módulos [ROE Visual BP2V2](./index.html#detail/roe-visual-bp2v2) de ancho por dos de alto. Con 500 × 500 mm y 176 × 176 px por módulo, la pantalla nominal mide **2 × 1 m** y **704 × 352 px**, con 90 mm de profundidad de módulo. Revisa el espacio total, incluidos montaje, acceso trasero y paso de cables. Consulta las especificaciones del módulo y del procesador para preparar el montaje.

## Montar un objetivo y exportar el conjunto {#fitted}

En el ordenador, activa el filtro **Modelo 3D**. En el [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b), elige **ELPLU03S** en **Objetivo montado**. Los 492 mm del cuerpo y los 60 mm que sobresale el objetivo suman 552 mm de profundidad. Compara el volumen del cuerpo y el modelo equipado antes de exportar. La selección solo modifica la vista y el GLB.

El selector 3D incluye objetivos compatibles con diámetro y saliente documentados. Las ópticas con espejo requieren planos específicos. Se representa la posición nominal sin desplazamiento óptico. La marca central es una referencia mecánica. Comprueba el origen de la distancia de proyección en la tabla del fabricante.

Prueba el [truss triangular](./index.html#detail/prolyte-h30d-l200) y el [panel LED](./index.html#detail/roe-visual-bp2v2). La sección y el diámetro de los tubos principales siguen la ficha técnica. Las diagonales y la parte posterior del panel son ilustrativas. Consulta por separado los planos de montaje y las tablas de cargas.

## Buscar planos y archivos 3D externos {#external}

En el ordenador, **Archivo 3D externo** filtra las fichas con enlaces STEP, Revit o BIMobject. Comprueba el alcance. Una serie puede cubrir varias configuraciones. Un conjunto puede incluir el proyector y el objetivo. Los archivos siguen alojados por sus editores y pueden requerir una cuenta o una licencia.

Usa las medidas de **Objetivo suelto** para el transporte. Para el montaje, suma el saliente a la profundidad del cuerpo. El [Epson ELPLU03S](./index.html#detail/epson-elplu03s) mide 240 mm de largo. En el EB-PU2213B sobresale 60 mm del cuerpo de 492 mm. La profundidad total es **552 mm**.

El plano del [BenQ LS1ST4](./index.html#detail/benq-ls1st4) da la profundidad total con el LU9800. La longitud del objetivo suelto se desconoce. Comprueba fijaciones, recorrido y espacio libre en el plano original.
