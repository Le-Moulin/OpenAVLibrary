# 3D-Modelle und Hüllkörper

Platzieren Sie die Geräte maßstabsgetreu im Raumplan und berücksichtigen Sie Platz für Objektive, Halterungen, Kabel und Zugang. Im Geräteeintrag im [Katalog](./index.html#catalog) sehen Sie, welche Geometrien und Zeichnungen verfügbar sind.

## Geometrie wählen {#choose-geometry}

| Ressource | Inhalt |
| --- | --- |
| **3D-Hüllkörper** | Quader aus den vollständigen Abmessungen des Eintrags. Dafür sind drei positive Maße, ein Prüfdatum und eine Referenz erforderlich. Aus dem Maßbezug im Eintrag geht hervor, was der Hüllkörper umfasst. |
| **3D-Modell** | Planungsmodelle für ausgewählte Projektoren, LED-Module und gerade Traversen. Maße nach den angegebenen Quellen. Lüftung, Rückrahmen und Diagonalen sind schematisch. |
| **CAD-Datei des Herstellers** | Externe Datei oder Downloadseite unter **Quellen**, sofern vorhanden. Prüfen Sie die genaue Variante, die Maßeinheit, den Zeichnungsstand und die Bedingungen für die Weiterverwendung. Manche Links beziehen sich auf eine ganze Baureihe. |

Ziehen Sie die Vorschau zum Drehen oder aktivieren Sie sie und verwenden Sie die Pfeiltasten. Mit `Home` (Pos1) oder **Ansicht zurücksetzen** kehren Sie zur Ausgangsansicht zurück. Falls im Eintrag weder ein vollständiger Hüllkörper noch ein Modell verfügbar ist, prüfen Sie die Herstellerzeichnung.

## Maßstabsgetreu exportieren {#export}

1. Öffnen Sie [Epson EB-L890E](./index.html#detail/epson-eb-l890e). Die voreingestellte Ansicht **3D-Modell** enthält das Objektiv und zeigt 440 × 138 × 340 mm. Wählen Sie **Modell als GLB** zum Herunterladen.
2. Wählen Sie **Gehäusehüllkörper**, um die Tiefe von 304 mm ab der Gehäusefront zu sehen. Mit **Hüllkörper als GLB herunterladen (m)** laden Sie diesen Körper herunter. Beim detaillierten Modell steht das eingebaute Objektiv 36 mm vor. Beim Kurzdistanzprojektor [EB-L690SE](./index.html#detail/epson-eb-l690se) beträgt die Einbautiefe 368 mm einschließlich eines Objektivüberstands von 64 mm.
3. Importieren Sie die GLB-Datei in Metern und prüfen Sie ein bekanntes Maß, etwa die Breite von 0,440 m beim EB-L890E. Achten Sie vor der Platzierung im Plan darauf, wie Ihre Zielanwendung die Achsen umrechnet.

Bei Geräten mit Gehäuse liegt der Ursprung der lokalen `X`- und `Y`-Achsen in der Mitte der Vorderseite. `Y` zeigt nach oben, `Z` wächst nach hinten. Beim detaillierten Modell liegt die Vorderseite bei `Z = 0`, der Objektivüberstand im negativen Bereich von `Z`. Falls verfügbar, enthält **Koordinaten der Referenzpunkte** die Objektivmitte und die Befestigungspunkte in Millimetern. GLB-Hüllkörper enthalten diese Punkte als benannte Knoten in Metern. Die Objektivmarkierung bezieht sich auf die Vorderfläche. Verwenden Sie für die [Abstandsberechnung](#calculator/setup) den optischen Bezugspunkt des Herstellers.

## Rahmen und Gehäuse {#accessories}

Öffnen Sie das Zubehör aus dem Projektoreintrag und prüfen Sie die passende Quelle, bevor Sie seinen Hüllkörper platzieren. Der [Epson ELPMB59-Montagerahmen](./index.html#detail/epson-elpmb59) misst laut Hersteller 722 × 354 × 642 mm und wiegt komplett 13,5 kg. Für das [Tempest Cyclone 55.200.L-Außengehäuse](./index.html#detail/tempest-cyclone-55-200-l) sind bei horizontaler Ausrichtung 860 × 460 × 860 mm und 46 kg angegeben. Der Bestellleitfaden nennt die Serie Epson EB-PU22xx als typisches Beispiel. Prüfen Sie Projektor, Objektiv und bestellte Variante genau.

Platzieren Sie Zubehör und Projektor als separate Objekte. Der Hüllkörper zeigt die Außenmaße. Prüfen Sie im Montageplan die nutzbare Öffnung, Verstellwege, Lüftungswege, Zugangsklappen, Kabelabgänge und Arbeitsfreiräume. Verwenden Sie die vom Hersteller für die Einbaulage vorgesehenen Befestigungsmittel und Freiräume. Berücksichtigen Sie bei der Masse des Aufbaus auch die übrigen Komponenten.

## Traversensegmente, Bodenplatten und LED {#truss-led}

Bei geraden Traversensegmenten verläuft die lokale `X`-Achse in Längsrichtung. Der Hüllkörper des [Prolyte VER-H30V-L025](./index.html#detail/prolyte-ver-h30v-l025) ist entlang `X` 250 mm lang und hat einen Nennquerschnitt von 290 × 290 mm. Platzieren Sie [Bodenplatten](./index.html#detail/global-truss-f14base) separat. Prüfen Sie die Geometrie des Aufbaus mit der richtigen Baureihe, den Verbindern und den Lieferantenzeichnungen. Nutzen Sie für Tragfähigkeit und Montage die Lasttabellen des Herstellers und die Riggingplanung des Projekts.

Die LED-Panelmaße geben Breite und Höhe des Moduls an. Der Hüllkörper ergänzt seine Tiefe. Platzieren Sie probeweise vier [ROE Visual BP2V2](./index.html#detail/roe-visual-bp2v2) nebeneinander und zwei übereinander. Bei 500 × 500 mm und 176 × 176 px je Modul ergeben sich **2 × 1 m** und **704 × 352 px** bei 90 mm Modultiefe. Prüfen Sie den gesamten Platzbedarf einschließlich Montage, Wartungszugang auf der Rückseite und Kabeln. Ziehen Sie für die Ausführung die Spezifikationen von Modulen und Prozessor heran.

## Objektiv wählen und Baugruppe exportieren {#fitted}

Verwenden Sie am Desktop den Filter **3D-Modell**. Wählen Sie beim [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b) unter **Montiertes Objektiv** das **ELPLU03S**. Die Gehäusetiefe von 492 mm und der Überstand von 60 mm ergeben 552 mm. Vergleichen Sie vor dem Export Hüllkörper und Modell. Die Auswahl betrifft nur Vorschau und GLB.

Die 3D-Auswahl umfasst passende Objektive mit dokumentiertem Überstand und Durchmesser. Spiegeloptiken benötigen eigene Zeichnungen. Die Nennlage ist ohne Lens Shift dargestellt. Die Mittelmarkierung ist mechanisch. Prüfen Sie den Bezugspunkt für den Projektionsabstand im Datenblatt.

Beispiele sind die [Dreipunkttraverse](./index.html#detail/prolyte-h30d-l200) und das [LED-Modul](./index.html#detail/roe-visual-bp2v2). Querschnitt und Gurtrohrdurchmesser folgen dem Datenblatt. Diagonalen und Modulrückseiten sind schematisch. Montagepläne und Lasttabellen gesondert prüfen.

## Zeichnungen und externe 3D-Dateien finden {#external}

Am Desktop zeigt **Externe 3D-Datei** Einträge mit STEP-, Revit- oder BIMobject-Links. Prüfen Sie den Umfang. Eine Serie kann mehrere Varianten enthalten. Eine Baugruppe kann Projektor und Objektiv umfassen. Die Dateien bleiben beim Anbieter und können ein Konto oder eine Lizenz erfordern.

Für den Transport gelten die Maße des Einzelobjektivs. Bei der Montage zählt der Überstand zusätzlich zur Gehäusetiefe. Das [Epson ELPLU03S](./index.html#detail/epson-elplu03s) ist 240 mm lang. Am EB-PU2213B ragt es 60 mm aus dem 492 mm tiefen Gehäuse heraus. Insgesamt sind es **552 mm**.

Beim [BenQ LS1ST4](./index.html#detail/benq-ls1st4) zeigt die Zeichnung die Gesamttiefe mit dem LU9800. Die Länge des Einzelobjektivs ist unbekannt. Prüfen Sie Befestigung, Verstellbereich und Freiräume anhand der Originalzeichnung.
