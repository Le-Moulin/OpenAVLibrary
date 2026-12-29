# Catalogue matériel

Utilisez le [catalogue](./index.html#catalog) pour identifier une variante précise, repérer le matériel compatible et consulter les plans et fiches qui documentent chaque référence.

## Trouver une référence {#search}

1. Appuyez sur `/` pour placer le curseur dans la recherche. Saisissez `Epson PU2213B` pour trouver le châssis, ou `ELPLU03S` pour l’optique. La recherche ignore la casse, les accents, les tirets et les tirets bas des références. Tous les termes doivent correspondre.
2. Sélectionnez une famille et, sur ordinateur, une marque pour réduire les résultats. Si aucune marque n’est sélectionnée, la première saisie dans un champ vide lance la recherche sur **Tout**. Resélectionnez une famille pour limiter la recherche.
3. Cochez **Dimensions disponibles** ou **Lien CAO** dans le panneau latéral sur ordinateur si vous cherchez des cotes ou un fichier constructeur. Décochez ces filtres pour rechercher une optique ou une référence peu renseignée sur le plan physique.
4. Ouvrez la fiche en choisissant le nom du modèle. La colonne **Source** mène à la référence associée à la ligne. La section **Sources** de la fiche donne accès au plan coté, aux données optiques et à la documentation des compatibilités lorsqu’ils sont disponibles.

Dans la famille Vidéoprojecteurs, choisissez **Flux décroissant** pour trier les châssis selon leur flux nominal. Utilisez **Afficher la suite** pour voir les résultats suivants. Pour partager une variante précise, transmettez l’adresse de sa fiche, par exemple [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b).

Les filtres de projection combinent source lumineuse, technologie de matrice, définition de sortie, format, flux et masse. Le rapport cible doit appartenir à la plage d’au moins une optique documentée. Un statut inconnu ne confirme pas la disponibilité.

Les photos apparaissent dans le catalogue et le comparateur. « Série » indique un visuel commun à plusieurs modèles.

[Afficher les modèles avec aperçu](./index.html?photos=1). Les fabricants, leurs hébergeurs ou Wikimedia reçoivent votre adresse IP. Désactivez « Photos externes » pour arrêter ces chargements. Votre photo locale reste prioritaire.

## Lire une fiche {#record}

Utilisez **Calculer** sur la ligne de l’optique ou du projecteur compatible pour ouvrir le calculateur avec les deux modèles sélectionnés.

Cochez **Avec données de projection** pour masquer les fiches partielles. Une fiche partielle renvoie vers le fabricant et peut être complétée. Elle est exclue des calculs. Un modèle arrêté peut rester disponible en location.

Ouvrez **PJLink** sur une fiche documentée pour vérifier chaque fonction et sa source. Une section absente signifie que le modèle reste à étudier. Le site n’envoie aucune commande.

Si le document d’origine est indisponible, ouvrez le lien d’archive daté lorsqu’il existe. Sur les fiches LED, **LED Wall Configurator ↓** exporte une dalle. Sauvegardez votre implantation avant d’importer le fichier.

| Champ | À vérifier |
| --- | --- |
| Modèle, notes et puissance | Confirmez le suffixe, l’alimentation et le mode de fonctionnement documentés. Des noms proches peuvent désigner des variantes distinctes. |
| Sources et date de contrôle | Ouvrez le plan ou la spécification citée pour la variante choisie. La date indique quand la source a été contrôlée. |
| Dimensions et construction | Vérifiez la base des cotes et de la masse avant d’ajouter une optique, une cage ou le dégagement pour les connecteurs. |
| Optiques et projecteurs compatibles | Suivez les liens vers l’autre élément du couple. Retrouvez le flux et le décentrement documentés pour le couple dans le calculateur. |
| Tiret ou **Non renseigné** | La valeur est inconnue. Une compatibilité absente reste à documenter. |

## Du châssis à une présélection {#shortlist}

1. Ouvrez [EB-PU2213B](./index.html#detail/epson-eb-pu2213b). Le châssis est donné pour 13 000 lm. Dans **Optiques pour ce projecteur**, trouvez l’**ELPLU03S** et ses 11 300 lm documentés pour ce couple.
2. Ouvrez la fiche de l’optique et choisissez **Utiliser dans le calculateur**, puis sélectionnez EB-PU2213B parmi les projecteurs compatibles. À 15,40 m de largeur et 7,70 m de recul, contrôlez le recul, la netteté et le décentrement avec [l’exemple guidé](#calculator/epson-example).
3. Revenez sur la fiche du projecteur et ouvrez les accessoires liés. Comparez la [cage Epson ELPMB59](./index.html#detail/epson-elpmb59) et le [caisson extérieur Tempest Cyclone 55.200.L](./index.html#detail/tempest-cyclone-55-200-l). Consultez la source de compatibilité et les notes pour l’optique, le sens de pose et la configuration exacts. La section [Cages et caissons](#models/accessories) détaille les éléments à reporter sur le plan.

## Emporter les données {#export}

Dans le panneau latéral du catalogue, le bouton **JSON** télécharge la table principale du matériel. Les [accessoires](./data/accessories.json) et les [courbes optiques](./data/optics.json) sont dans des fichiers distincts. Le [manifeste](./data/manifest.json) donne la version, les effectifs et les sommes de contrôle. Consultez [Données et formats](#data) pour exploiter les identifiants et [Contribuer](#contribute) pour proposer une correction issue d’une source publique.

## Télécharger une fiche technique {#sheet}

Ouvrez une référence et choisissez **Télécharger → Fiche PDF**. Le document A4 indique la version du catalogue, la date de vérification, les caractéristiques et les sources cliquables. Pour un [objectif interchangeable](#models/fitted), sélectionnez d’abord l’optique dans la vue 3D. Revenez au gabarit pour exporter le boîtier seul.

Le menu **Télécharger** propose le schéma SVG pour une mise en page, le CSV UTF-8 avec les champs et valeurs pour un tableur, et le JSON avec la fiche, les identifiants associés, les sources et les données optiques disponibles. Le navigateur génère ces fichiers localement. Les [lots PDF par langue](https://github.com/Le-Moulin/OpenAVLibrary/releases) présentent les projecteurs à optique interchangeable en boîtier nu.

Les cotes sont en millimètres et les vues ont des échelles indépendantes. Si la profondeur manque, seule la face avant est représentée. Si les dimensions de l’objectif seul manquent, le schéma compare les [montages documentés](#models/external) ou illustre le recul nominal pour une image de 4 m de large. Vérifiez le cas réel dans le [calculateur](#calculator) et consultez les plans constructeur pour le montage.

## Des références au câblage {#workshops}

Recherchez une référence constructeur (MPN), un GTIN ou un SKU propre au vendeur. Vérifiez le marché et la variante. Dans le [rack](./rack.html?lang=fr), reliez deux prises et vérifiez le format du signal. Le JSON rouvre le projet, le CSV liste les liaisons. L’[atelier photo](./media.html?lang=fr) redresse localement une face plane à partir de ses quatre coins. Conservez le PNG et le JSON des zones.

Dans l’outil photo, choisissez **Guider avec 2 coins**. Pointez le haut gauche et le bas droit de la même façade plane. Vérifiez le tracé jaune avant de l’appliquer. Si les bords sont incertains, ajustez les quatre poignées.
