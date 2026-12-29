# Gerätekatalog

Im [Katalog](./index.html#catalog) finden Sie genaue Modellvarianten, können kompatible Geräte in die engere Wahl nehmen und die Zeichnungen und Spezifikationen zu jedem Eintrag öffnen.

## Modell finden {#search}

1. Drücken Sie `/`, um das Suchfeld zu aktivieren. Geben Sie `Epson PU2213B` für das Projektorgehäuse oder `ELPLU03S` für das Objektiv ein. Bei Modellkennungen ignoriert die Suche Groß- und Kleinschreibung, Akzente, Bindestriche und Unterstriche. Alle Suchbegriffe müssen übereinstimmen.
2. Grenzen Sie die Ergebnisse nach Gerätegruppe ein. Am Desktop können Sie zusätzlich nach Marke filtern. Wenn Sie bei leerem Suchfeld ohne Markenfilter zu tippen beginnen, werden zuerst **Alle** Gruppen durchsucht. Wählen Sie anschließend eine Gruppe, um die Suche einzugrenzen.
3. Wählen Sie in der Desktop-Seitenleiste **Mit Abmessungen** und **CAD-Link**, wenn Sie Maße mit dokumentiertem Prüfdatum oder eine Herstellerdatei benötigen. Lösen Sie beide Filter, wenn Sie Objektive oder andere Geräte mit wenigen Geometriedaten suchen.
4. Klicken Sie auf den Modellnamen. Über **Quelle** in der Zeile gelangen Sie zur Referenz. Unter **Quellen** im Eintrag finden Sie, soweit vorhanden, Maßzeichnung, optische Daten und Kompatibilitätsnachweise.

Wählen Sie unter Projektoren **Höchster Lichtstrom**, um nach Nennlichtstrom des Gehäuses zu sortieren. Mit **Weitere Geräte anzeigen** erweitern Sie die Liste. Teilen Sie die URL des Eintrags, wenn es auf die genaue Variante ankommt, etwa [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b).

Die Filter kombinieren Lichtquelle, Bildchip, Ausgabeauflösung, Format, Lichtstrom und Masse. Das Projektionsverhältnis muss im Bereich mindestens eines dokumentierten Objektivs liegen. Ein unbekannter Status bestätigt keine Verfügbarkeit.

Fotos erscheinen im Katalog und im Vergleich. „Serie“ kennzeichnet ein gemeinsames Bild mehrerer Modelle.

[Modelle mit Foto anzeigen](./index.html?photos=1). Hersteller, ihre Bilddienste oder Wikimedia erhalten Ihre IP-Adresse. Schalten Sie „Externe Fotos“ aus, um diese Anfragen zu stoppen. Eigene Fotos haben Vorrang.

## Eintrag lesen {#record}

Mit **Berechnen** neben dem passenden Objektiv oder Projektor öffnen Sie den Rechner mit beiden Modellen.

Mit **Mit Projektionsdaten** lassen sich Teilprofile ausblenden. Sie enthalten einen Herstellerlink und können ergänzt werden. Für Berechnungen sind sie gesperrt. Eingestellte Modelle können im Verleih bleiben.

Unter **PJLink** stehen Funktionen und Quellen. Fehlt der Abschnitt, steht die Prüfung noch aus. Die Seite sendet keine Steuerbefehle.

Falls die Originalquelle ausfällt, öffnen Sie den datierten Archivlink, sofern vorhanden. Auf LED-Produktseiten lädt **LED Wall Configurator ↓** ein einzelnes Modul herunter. Speichern Sie Ihre Anordnung vor dem Import.

| Feld | Verwendung |
| --- | --- |
| Modell, Hinweise und Leistung | Prüfen Sie Modellzusatz, Stromversorgung und dokumentierte Betriebsart. Ähnliche Handelsbezeichnungen können eigene Einträge haben. |
| Quellen und Prüfdatum | Öffnen Sie die Zeichnung oder Spezifikation für die gewählte Variante. Das Datum gibt an, wann die Quelle geprüft wurde. |
| Abmessungen und Bauform | Prüfen Sie Maßbezug und Masse. Rechnen Sie gegebenenfalls Objektiv, Rahmen und Platz für Steckverbinder hinzu. |
| Objektive und kompatible Projektoren | Folgen Sie dem Link zum passenden Gegenstück. Den Lichtstrom und Verstellweg der Kombination finden Sie im Rechner. |
| Gedankenstrich oder **Nicht erfasst** | Der Wert ist unbekannt. Fehlt ein Kompatibilitätslink, liegt im Katalog kein dokumentierter Treffer vor. |

## Passende Geräte zu einem Projektor finden {#shortlist}

1. Öffnen Sie [EB-PU2213B](./index.html#detail/epson-eb-pu2213b). Der Nennlichtstrom des Gehäuses beträgt 13.000 lm. Unter **Objektive für diesen Projektor** steht das **ELPLU03S** mit einem dokumentierten Lichtstrom von 11.300 lm für die Kombination.
2. Öffnen Sie das Objektiv und wählen Sie **Im Rechner verwenden**. Wählen Sie EB-PU2213B in der Liste der kompatiblen Projektoren. Vergleichen Sie bei 15,40 m Breite und 7,70 m Projektionsabstand den Abstand, die Schärfe und den Verstellweg mit dem [Rechenbeispiel](#calculator/epson-example).
3. Rufen Sie im Projektoreintrag die Zubehörlinks auf. Vergleichen Sie den [Epson ELPMB59-Montagerahmen](./index.html#detail/epson-elpmb59) mit dem [Tempest Cyclone 55.200.L-Außengehäuse](./index.html#detail/tempest-cyclone-55-200-l). Prüfen Sie Quelle und Hinweise für das konkrete Objektiv, die Einbaulage und die Konfiguration. Unter [Rahmen und Gehäuse](#models/accessories) erfahren Sie, welche Maße in die Zeichnung gehören.

## Daten herunterladen {#export}

Der Download **JSON** in der Seitenleiste enthält die Haupttabelle der Geräte. [Zubehör](./data/accessories.json) und [optische Diagramme](./data/optics.json) stehen in separaten Dateien. Das [Versionsmanifest](./data/manifest.json) enthält den Datenstand, die Anzahl der Einträge und Prüfsummen. Unter [Daten und Formate](#data) erfahren Sie, wie Sie Einträge anhand ihrer Kennung weiterverwenden. Unter [Mitwirken](#contribute) können Sie Korrekturen mit einer öffentlichen Quelle vorschlagen.

## Datenblatt herunterladen {#sheet}

Öffnen Sie einen Eintrag und wählen Sie **Herunterladen → PDF-Datenblatt**. Die A4-Datei enthält Katalogversion, Prüfdatum, technische Daten, Skizzen und verlinkte Quellen. Wählen Sie ein [Wechselobjektiv](#models/fitted) zuerst in der 3D-Ansicht aus. Wechseln Sie zur Gehäusehülle, um nur das Gehäuse zu exportieren.

**Herunterladen** bietet eine SVG-Zeichnung, eine UTF-8-CSV mit Feldern und Werten für Tabellen sowie JSON mit Gerätedaten, zugehörigen IDs, Quellen und verfügbaren optischen Daten. Der Browser erzeugt die Dateien lokal. Die [PDF-Pakete je Sprache](https://github.com/Le-Moulin/OpenAVLibrary/releases) zeigen Wechselobjektivprojektoren ohne Objektiv.

Alle Maße sind in Millimetern angegeben. Die Ansichten haben unterschiedliche Maßstäbe. Fehlt die Tiefe, erscheint nur die Vorderansicht. Bei fehlenden Objektivmaßen zeigt die Skizze verfügbare [Einbaumaße](#models/external) oder den nominalen Projektionsabstand für 4 m Bildbreite. Prüfen Sie die tatsächliche Aufstellung im [Rechner](#calculator) und den Einbau anhand der Herstellerzeichnungen.

## Von der Kennung zur Verkabelung {#workshops}

Suche nach Herstellerteilenummer (MPN), GTIN oder Händler-SKU. Prüfe Markt und Variante. Verbinde zwei Buchsen im [Rack](./rack.html?lang=de) und prüfe das Signalformat. JSON öffnet das Projekt erneut. CSV listet Verbindungen auf. Die [Fotowerkstatt](./media.html?lang=de) entzerrt eine ebene Fläche lokal anhand ihrer vier Ecken. Speichere PNG und Zonen-JSON.

Im Fotowerkzeug **Mit 2 Ecken führen** wählen und oben links sowie unten rechts auf derselben Fläche markieren. Vor dem Übernehmen die gelbe Kontur prüfen. Bei unklaren Kanten alle vier Ecken manuell einstellen.
