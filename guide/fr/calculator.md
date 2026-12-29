# Calculateur de projection

Vérifiez qu’un projecteur et son optique couvrent une image plane depuis un point prévu. Le [calculateur](./index.html#calculator) contrôle séparément le recul et le décentrement et estime l’éclairement moyen incident quand le flux nominal est renseigné.

## Définir l’implantation {#setup}

1. Choisissez **Par projecteur** pour voir les optiques compatibles documentées, ou **Par optique** pour voir les projecteurs correspondants. Avec une optique intégrée, le calculateur utilise les données optiques de la fiche du projecteur.
2. Choisissez **Paysage** ou **Portrait** et réglez **Cote fixe** sur **Aucune**. Saisissez la largeur de l’image entière et le recul optique en mètres. Prenez la distance le long de l’axe optique nominal, à partir du repère indiqué sur le plan constructeur.
3. Saisissez le décentrement horizontal et vertical en pourcentage de la largeur et de la hauteur affichées. Droite et haut sont positifs. Saisissez `10` pour 10 %. Sur une image de 15,40 m, cela décale le centre de 1,54 m horizontalement.
4. Lisez les états de **Projection** et **Course H/V**. Ouvrez **Données et sources** pour consulter la méthode, les plages admissibles, le rapport effectif sur largeur native et les spécifications.

## Tester le recul et le zoom {#zoom}

Choisissez **Largeur** dans **Cote fixe** pour maintenir la largeur et régler le recul via **Zoom optique**. Verrouillez **Recul** pour fixer la position du projecteur et calculer la largeur. Entrez la valeur souhaitée avant de la verrouiller. `0 %` correspond au grand-angle et `100 %` à la position télé. Les positions intermédiaires sont interpolées entre les deux butées. Avec **Aucune**, vous pouvez modifier les deux cotes et lire le zoom calculé lorsque les valeurs sont dans la plage optique. Une focale fixe ne dispose pas de réglage de zoom.

Le calculateur utilise la courbe constructeur adaptée au couple et au format lorsqu’elle est disponible, sinon le rapport de projection documenté. Les limites de recul et de diagonale publiées peuvent réduire la plage admissible. Si la cote est hors plage, utilisez la plage affichée pour choisir une nouvelle position, une autre taille ou une autre optique. **Indéterminé** signale que les données de recul nécessaires manquent.

## Exemple avec Epson EB-PU2213B et ELPLU03S {#epson-example}

1. Ouvrez le [couple à 7,70 m](./index.html#calculator/epson-eb-pu2213b?lens=epson-elplu03s&width=15.4&distance=7.7&x=0&y=0&efficiency=100&orientation=landscape&lock=free). L’image paysage mesure 15,40 × 9,625 m (diagonale d’environ 715 po). La courbe donne un recul de 7,472 à 8,976 m pour cette largeur. Le rapport effectif vaut 0,500 et le zoom est à environ 15,1 % depuis le grand-angle.
2. Verrouillez **Largeur** puis essayez `0`, `50` et `100` dans **Zoom optique**. Le recul calculé vaut environ 7,472 m, 8,224 m et 8,976 m respectivement. Revenez sur **Aucune** et remettez le recul à 7,70 m.
3. Saisissez `10` en horizontal et `0` en vertical. Le point atteint la butée horizontale. Saisissez `1` en vertical. La **Course H/V** passe hors limites, alors que le recul reste dans la plage. La course verticale de ce couple est nulle à la butée horizontale.
4. Avec ces valeurs, choisissez **Portrait**. L’image devient 9,625 × 15,40 m et les décentrements deviennent `+1 %` en horizontal et `−10 %` en vertical. Le recul et la surface restent identiques. Repassez en **Paysage** pour retrouver les axes initiaux. Vérifiez dans la notice si la pose en portrait est autorisée.
5. Remettez les deux décentrements à `0`. À **Flux utilisé** `100 %`, 11 300 lm répartis sur 148,225 m² donnent environ **76 lx**. À `80 %`, on obtient environ **61 lx**. Les 13 000 lm de la fiche du projecteur sont le flux nominal du châssis. Le calculateur emploie les 11 300 lm documentés pour le couple.

La diagonale de 715 po se situe dans la plage publiée de 80 à 1 000 po. Le calculateur reprend aussi l’avertissement Epson de perte de netteté possible au-delà de 500 po. Vérifiez la netteté sur toute l’image lors d’un essai à la taille envisagée.

## Lire le résultat et partager l’implantation {#results}

La zone ombrée du diagramme de décentrement montre la course combinée lorsqu’elle est documentée. Si les limites sont connues seulement axe par axe, la combinaison peut rester inconnue. Vérifiez le diagramme constructeur avant de compter sur un déplacement dans les deux axes. Avec un décalage permanent, tenez compte du décalage documenté et de la course réglable éventuelle.

L’éclairement moyen suppose un faisceau uniforme et une image plane perpendiculaire à l’axe. La réflectance, la lumière ambiante, les tirs obliques et le recouvrement demandent des vérifications distinctes. Si le flux du couple n’est pas documenté, le calculateur peut indiquer le flux du châssis à titre de référence et laisse le résultat en lux vide.

Choisissez **Copier le lien** pour partager le couple, la largeur, le recul, l’orientation, la cote fixe, les décentrements et le flux utilisé. Si l’accès au presse-papiers est bloqué, copiez l’URL mise à jour dans la barre d’adresse. Revenez au [catalogue](#catalog) pour comparer les autres couples documentés.
