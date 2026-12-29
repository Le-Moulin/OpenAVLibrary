# Modèles 3D et gabarits d’encombrement

Placez le matériel à l’échelle dans un plan de salle, puis réservez l’espace des optiques, fixations, câbles et accès. Ouvrez la fiche dans le [catalogue](./index.html#catalog) pour voir la géométrie et les plans disponibles.

## Choisir une représentation {#choose-geometry}

| Ressource | Contenu |
| --- | --- |
| **Gabarit d’encombrement 3D** | Volume rectangulaire construit à partir des cotes de la fiche. Il nécessite trois dimensions positives, une fiche datée et une référence. Consultez la base des dimensions pour savoir ce que le volume inclut. |
| **Modèle 3D** | Maillages d’implantation pour certains projecteurs, dalles LED et ponts droits. Les dimensions suivent les références citées. Grilles, dos des dalles et diagonales restent schématiques. |
| **Fichier CAO constructeur** | Fichier externe ou page de téléchargement dans **Sources** lorsque disponible. Vérifiez la variante, les unités, la révision du plan et les conditions de réutilisation. Certains liens concernent une gamme entière. |

Faites glisser la vue pour la tourner, ou donnez-lui le focus et utilisez les flèches. Appuyez sur `Home` ou choisissez **Vue initiale** pour la rétablir. Si la fiche ne propose ni volume complet ni modèle, consultez le plan constructeur.

## Exporter à l’échelle {#export}

1. Ouvrez [Epson EB-L890E](./index.html#detail/epson-eb-l890e). L’optique est incluse dans la vue **Modèle 3D** affichée par défaut, qui indique 440 × 138 × 340 mm. Cliquez sur **Modèle GLB** pour la télécharger.
2. Choisissez **Gabarit du boîtier** pour une profondeur de 304 mm depuis la face avant du châssis. Choisissez **Télécharger le gabarit GLB (m)** pour récupérer ce volume. Dans le modèle détaillé, l’optique dépasse de 36 mm. L’[EB-L690SE](./index.html#detail/epson-eb-l690se) à courte focale atteint 368 mm optique comprise, avec un débord de 64 mm.
3. Importez le GLB en mètres et contrôlez une cote connue, par exemple la largeur de 0,440 m de l’EB-L890E. Vérifiez la conversion des axes dans votre logiciel avant de le positionner sur le plan.

Pour un appareil avec boîtier, `X` et `Y` sont centrés sur la face avant, `Y` pointe vers le haut et `Z` augmente vers l’arrière. Le modèle détaillé garde la face avant du boîtier à `Z = 0`. L’objectif qui dépasse se trouve à `Z` négatif. Lorsqu’elles sont disponibles, les **Coordonnées des repères** indiquent le centre de l’optique et les fixations en millimètres. Le gabarit GLB les exporte en mètres dans des nœuds nommés. Le repère d’optique se situe en face avant. Pour [calculer le recul](#calculator/setup), utilisez le repère de distance optique indiqué par le constructeur.

## Cages et caissons {#accessories}

Ouvrez l’accessoire depuis la fiche du projecteur et vérifiez la source de compatibilité avant de le placer. La [cage Epson ELPMB59](./index.html#detail/epson-elpmb59) complète est donnée pour 722 × 354 × 642 mm et 13,5 kg. Le [caisson extérieur Tempest Cyclone 55.200.L](./index.html#detail/tempest-cyclone-55-200-l) est donné pour 860 × 460 × 860 mm et 46 kg en configuration paysage. Le guide de commande indique les Epson EB-PU22xx comme exemples. Confirmez le projecteur, l’optique et la variante à commander.

Placez l’accessoire et le projecteur comme deux objets séparés. Le gabarit indique l’encombrement extérieur. Vérifiez sur le plan d’installation l’ouverture utile, le débattement des réglages, les circuits de ventilation, le débattement des portes, les câbles et l’espace d’intervention. Suivez la notice pour les fixations et dégagements dans le sens de pose retenu. La masse de la cage ou du caisson s’ajoute à celle des autres éléments de l’installation.

## Structures, embases et dalles LED {#truss-led}

Sur une structure droite, l’axe `X` suit la longueur. Le gabarit du [Prolyte VER-H30V-L025](./index.html#detail/prolyte-ver-h30v-l025) mesure 250 mm selon `X`, pour une section nominale de 290 × 290 mm. Placez les [embases](./index.html#detail/global-truss-f14base) séparément et vérifiez la géométrie assemblée à partir de la série, des liaisons et des plans du fournisseur. Pour les décisions de charge et d’accroche, utilisez les tableaux constructeur et l’étude de structure du projet.

Les dimensions de dalle LED donnent la largeur et la hauteur du cabinet. Le gabarit y ajoute la profondeur. Pour une implantation d’essai, placez quatre [ROE Visual BP2V2](./index.html#detail/roe-visual-bp2v2) en largeur et deux en hauteur. À 500 × 500 mm et 176 × 176 px par dalle, l’ensemble nominal mesure **2 × 1 m** pour **704 × 352 px**, avec 90 mm de profondeur de cabinet. Ajoutez la fixation, l’accès arrière et le passage des câbles à l’encombrement. Vérifiez le montage avec les spécifications des dalles et du processeur.

## Monter une optique et exporter l’ensemble {#fitted}

Sur ordinateur, activez le filtre **Modèle 3D**. Sur l’[Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b), choisissez **ELPLU03S** dans **Objectif monté**. Le boîtier de 492 mm et la saillie de 60 mm donnent une profondeur de 552 mm. Comparez le gabarit du boîtier et le modèle équipé avant export. Ce choix modifie uniquement la vue et le GLB.

Le sélecteur 3D propose les optiques compatibles dont la saillie et le diamètre sont documentés et dont la forme se prête au modèle. Les optiques à miroir nécessitent des plans spécifiques. La position est nominale, sans décentrement. Le repère de centre est mécanique. Vérifiez le point de départ du recul dans l’abaque.

Essayez le [pont triangulaire](./index.html#detail/prolyte-h30d-l200) et la [dalle LED](./index.html#detail/roe-visual-bp2v2). Le pont reprend la section et le diamètre des tubes principaux. Les diagonales et le dos des dalles sont indicatifs. Consultez séparément les plans de montage et les tableaux de charge.

## Trouver les plans et fichiers 3D {#external}

Sur ordinateur, le filtre **Fichier 3D externe** affiche les liens vers les fichiers STEP, les familles Revit et les pages BIMobject. Vérifiez le périmètre indiqué sur la fiche. Un fichier de gamme peut contenir plusieurs configurations. Une archive d’ensemble monté peut inclure le projecteur et son objectif. Ces ressources restent chez leurs éditeurs et peuvent exiger un compte ou une licence.

La cote **Objectif seul** sert au transport. Pour le montage, additionnez la profondeur du boîtier et la saillie documentée. L’[Epson ELPLU03S](./index.html#detail/epson-elplu03s) mesure 240 mm de long. Sur l’EB-PU2213B, seuls 60 mm dépassent du boîtier de 492 mm. La profondeur équipée est donc de **552 mm**.

Pour le [BenQ LS1ST4](./index.html#detail/benq-ls1st4), le schéma indique la profondeur équipée du LU9800. La longueur de l’objectif seul reste inconnue. Les schémas OAVL servent à l’implantation. Contrôlez les fixations, la course et les dégagements dans le plan original.
