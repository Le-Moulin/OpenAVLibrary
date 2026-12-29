# Projektionsrechner

Prüfen Sie, ob Projektor und Objektiv aus der vorgesehenen Position ein ebenes Bild ausfüllen können. Der [Rechner](./index.html#calculator) prüft Projektionsabstand und Objektivverschiebung getrennt und schätzt bei bekanntem Lichtstrom die mittlere Beleuchtungsstärke.

[Projektoren suchen und vergleichen](./find.html?lang=de&width=15.4&distance=7.7)

## Projektion einrichten {#setup}

Modell auswählen und nach der Artikelnummer suchen. Projektoren nach Marke, Auflösung und Lichtstrom filtern, Objektive nach Marke und Projektionsverhältnis. Die zweite Auswahl zeigt dokumentierte Kombinationen. Eingestellte Modelle bleiben sichtbar.

1. Wählen Sie **Nach Projektor** für dokumentierte kompatible Objektive oder **Nach Objektiv** für kompatible Projektoren. Bei fest eingebautem Objektiv verwendet der Rechner die optischen Daten des Projektors.
2. Wählen Sie **Querformat** oder **Hochformat** und stellen Sie **Maß fixieren** auf **Keines**. Geben Sie die volle Bildbreite und den optischen Projektionsabstand in Metern ein. Messen Sie den Abstand entlang der nominalen optischen Achse ab dem Bezugspunkt in der Herstellerzeichnung.
3. Geben Sie die horizontale und vertikale Objektivverschiebung als Prozentsatz der vollen Bildbreite und -höhe ein. Positive Werte verschieben nach rechts und oben. Geben Sie für 10 % den Wert `10` ein. Bei 15,40 m Bildbreite entspricht das 1,54 m horizontalem Abstand von der Mitte.
4. Prüfen Sie die Anzeigen unter **Projektion** und **Verstellbereich H/V**. Unter **Daten und Quellen** finden Sie Methode, verfügbare Bereiche, das effektive Projektionsverhältnis bezogen auf die native Breite und Links zu den Spezifikationen.

## Abstand und Zoom testen {#zoom}

Fixieren Sie die **Breite** und ermitteln Sie mit **Optischer Zoom** den Abstand. Fixieren Sie den **Projektionsabstand**, um die Projektorposition beizubehalten und die Bildbreite zu berechnen. Geben Sie den gewünschten Wert vor dem Fixieren ein. `0%` entspricht Weitwinkel und `100%` Tele. Zwischenwerte werden zwischen den beiden Endstellungen interpoliert. Mit **Keines** ändern Sie beide Maße und sehen die rechnerische Zoomstellung, sofern sie im optischen Bereich liegt. Bei einer Festbrennweite lässt sich der Zoom nicht ändern.

Der Rechner nutzt, wenn vorhanden, das passende Herstellerdiagramm und sonst das dokumentierte Projektionsverhältnis. Die veröffentlichten Grenzen für Abstand und Bilddiagonale können den nutzbaren Bereich weiter einschränken. Liegt ein Maß außerhalb, wählen Sie anhand des angezeigten Intervalls eine andere Position, Bildgröße oder Optik. **Unbestimmt** weist auf fehlende Daten zur Projektionsdistanz hin.

## Rechenbeispiel mit Epson EB-PU2213B und ELPLU03S {#epson-example}

1. Öffnen Sie die [Kombination bei 7,70 m](./index.html#calculator/epson-eb-pu2213b?lens=epson-elplu03s&width=15.4&distance=7.7&x=0&y=0&efficiency=100&orientation=landscape&lock=free). Im Querformat misst das Bild 15,40 × 9,625 m (rund 715 Zoll Diagonale). Laut veröffentlichter Kurve liegt der Abstand bei dieser Breite zwischen 7,472 und 8,976 m. Das effektive Projektionsverhältnis beträgt 0,500. Die Zoomstellung liegt bei etwa 15,1 % ab Weitwinkel.
2. Fixieren Sie die **Breite** und testen Sie `0`, `50` und `100` im Feld **Optischer Zoom**. Die berechneten Abstände betragen rund 7,472, 8,224 und 8,976 m. Wechseln Sie zurück zu **Keines** und stellen Sie wieder 7,70 m ein.
3. Geben Sie horizontal `10` und vertikal `0` ein. Der Punkt liegt am horizontalen Anschlag. Geben Sie vertikal `1` ein. Der kombinierte **Verstellbereich H/V** liegt außerhalb des zulässigen Bereichs, obwohl der Abstand weiterhin passt. Am horizontalen Anschlag ist bei dieser Kombination vertikal keine Bewegung möglich.
4. Lassen Sie die Werte stehen und wählen Sie **Hochformat**. Das Bild misst jetzt 9,625 × 15,40 m. Die Verschiebungen betragen horizontal `+1%` und vertikal `−10%`. Abstand und Fläche bleiben gleich. Kehren Sie zu **Querformat** zurück, um die ursprünglichen Achsen wiederherzustellen. Prüfen Sie im Projektorhandbuch, ob die Montage im Hochformat zulässig ist.
5. Setzen Sie beide Verschiebungen auf `0`. Bei **Verwendeter Lichtstrom** `100%` ergeben 11.300 lm auf 148,225 m² etwa **76 lx**. Bei `80%` sind es etwa **61 lx**. Die 13.000 lm im Projektoreintrag sind der Nennlichtstrom des Gehäuses. Für die Kombination verwendet der Rechner die dokumentierten 11.300 lm.

Die Diagonale von 715 Zoll liegt im erfassten Bereich von 80 bis 1.000 Zoll. Der Rechner zeigt auch Epsons Hinweis auf mögliche Schärfeverluste oberhalb von 500 Zoll. Prüfen Sie die Schärfe über das gesamte Bild bei einem Test in der geplanten Größe.

## Ergebnisse auswerten und Einstellungen teilen {#results}

Der schattierte Bereich des Verschiebungsdiagramms zeigt den kombinierten Verstellweg, falls dokumentiert. Liegen nur getrennte Achsgrenzen vor, kann die Kombination als **Grenzen der Objektivverschiebung unbekannt** angezeigt werden. Prüfen Sie das Herstellerdiagramm, bevor Sie beide Achsen gleichzeitig verstellen. Bei einem festen optischen Versatz berücksichtigen Sie den dokumentierten Versatz zusätzlich zur möglichen Verstellung.

Die mittlere Beleuchtungsstärke setzt einen gleichmäßigen Lichtkegel und eine ebene, senkrecht zur optischen Achse stehende Bildfläche voraus. Reflexionsgrad, Umgebungslicht, geneigte Projektion und Überlappungen sind separat zu prüfen. Ist für die Kombination kein Lichtstrom dokumentiert, kann der Rechner den Gehäusewert als Referenz anzeigen und das Lux-Ergebnis frei lassen.

Mit **Link kopieren** teilen Sie Kombination, Breite, Abstand, Ausrichtung, Fixierung, Verschiebungen und Lichtstromeinstellung. Ist der Zugriff auf die Zwischenablage gesperrt, kopieren Sie die aktualisierte URL aus der Adressleiste. Über den [Katalog](#catalog) können Sie weitere dokumentierte Kombinationen vergleichen.

## Auflösung, Pixeldichte und Pixelabstand {#pixels}

Orientieren Sie sich bei der Inhaltserstellung an den angezeigten Pixelmaßen. Prüfen Sie zur Einrichtung des Medienservers, welche Signale Projektor und gesamte Videokette unterstützen. Die Bezeichnung „4K“ allein gibt weder die Bildhöhe einer Datei noch die unterstützten Bildraten an.

| Gängige Bezeichnung | Pixel B × H | Megapixel |
| --- | --- | --- |
| WXGA (eine Variante) | 1280 × 800 | 1,024 |
| Full HD / FHD | 1920 × 1080 | 2,074 |
| WUXGA | 1920 × 1200 | 2,304 |
| WQXGA | 2560 × 1600 | 4,096 |
| 4K UHD | 3840 × 2160 | 8,294 |
| 4K 16:10 / WQUXGA | 3840 × 2400 | 9,216 |
| DCI 4K | 4096 × 2160 | 8,847 |

Die Bezeichnungen beziehen sich auf Rastermaße. Vergleichen Sie bei abweichenden Herstellernamen die Pixelzahlen. Wird ein unskaliertes UHD-Bild mit 3840 × 2160 Pixeln mittig in ein Raster mit 3840 × 2400 Pixeln eingesetzt, bleiben oben und unten jeweils 120 Zeilen frei.

Beim [Barco UDM-4K22](./index.html#detail/barco-udm-4k22) sind der physische Chip mit 2560 × 1600 Pixeln, der Ausgabemodus mit 3840 × 2400 Pixeln und das Verarbeitungsraster mit 5120 × 3200 Pixeln zu unterscheiden. Der [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b) akzeptiert ein UHD-Eingangssignal und besitzt ein WUXGA-Panel. Prüfen Sie Anschlüsse, Farbtiefe und Chrominanz-Subsampling in der Herstellertabelle. Die Einträge enthalten eine Auswahl der Signalmodi.

[Testen Sie beide Barco-Modi](./index.html#calculator/barco-udm-4k22?lens=barco-tldplus-1-5-2-1&width=8&distance=14). Teilen Sie die Projektionsbreite in Millimetern durch die horizontale Pixelzahl. Bei 8 m wächst der Pixelabstand von **2,08 mm** bei 3840 Pixeln auf **3,125 mm** bei 2560 Pixeln. Die Pixeldichte sinkt von 480 auf 320 px/m. Im Hochformat sind die Achsen vertauscht. Diese Schätzwerte gelten für ein ebenes, senkrecht zum Lichtstrahl stehendes Bild. Objektiv, Pixel-Shifting und Schärfe beeinflussen ebenfalls die wahrgenommenen Details.

Multiplizieren Sie bei einer LED-Wand die Modulauflösung mit der Spalten- und Zeilenzahl. Für 10 × 6 [BP2V2-Module](./index.html#detail/roe-visual-bp2v2) mit je 176 × 176 Pixeln ergibt sich bei 5 × 3 m ein Layout mit **1760 × 1056 Pixeln**. Der veröffentlichte Pixelabstand von 2,84 mm ist gerundet. Richten Sie den Prozessor anhand der tatsächlichen Pixelzahlen der Module ein.
