# Eintrag ergänzen oder korrigieren

Sie können Vorschläge ohne GitHub-Konto einreichen. Vor der Veröffentlichung prüft eine Person die Angaben. Lassen Sie private Dokumente, personenbezogene Daten und vertrauliche Preise in allen Feldern weg.

## Technische Angabe korrigieren {#equipment}

1. [Suchen Sie im Katalog](./index.html#catalog) nach der Herstellerkennung. Prüfen Sie Spannung, Region, Objektiv und Variante, um Doppeleinträge zu vermeiden.
2. Öffnen Sie den Eintrag und wählen Sie **Korrektur vorschlagen**. Wenn der Eintrag fehlt, [legen Sie einen neuen an](./index.html#contribute).
3. Geben Sie Hersteller, genaues Modell, Kategorie und eine öffentliche HTTPS-Quelle an. Eine öffentliche PDF-Spezifikation kann einen Seitenanker wie `#page=9` enthalten. Schreiben Sie die Seitennummer auch in den Hinweis.
4. Nennen Sie Wert, Einheit, Bezugspunkt und Dokumentrevision. Trennen Sie Messungen von Schätzungen und weisen Sie auf Abweichungen hin.

Ein Beispiel für einen Projektor mit vorstehendem Objektiv. **304 mm Gehäusetiefe, 368 mm einschließlich Objektiv. Von der Vorder- zur Rückseite gemessen, Zeichnung auf Seite 9.** Verlinken Sie die zugehörige [Herstellerzeichnung](https://files.support.epson.com/pdf/pleb690e_/pleb690e_specifications_eb-l890e_en_rev01.pdf#page=9). Veröffentlichte Sachangaben stehen unter CC0.

## Preis melden {#price}

Öffnen Sie [Preise](./market.html) und wählen Sie Gerät, Markt und [Art der Beobachtung](#market/series), bevor Sie den Betrag eingeben. Wenn Sie die Auswahl ändern, wird der Betrag gelöscht, damit der Preis keinem anderen Gerät zugeordnet wird.

Erfassen Sie den Stückpreis ohne Fracht, Installation, Paketangebote oder Sonderrabatte. Wählen Sie bei Gebrauchtgeräten die korrekte steuerliche Grundlage und melden Sie nur abgeschlossene Verkäufe funktionsfähiger Standardgeräte. Stellen Sie sicher, dass Sie den Preis weitergeben dürfen. Eine öffentliche URL ist nur bei öffentlichen Angeboten erforderlich. Halten Sie Rechnungen, Links zu privaten Angeboten und Kundennamen aus dem Formular heraus.

## Einreichen und Status abfragen {#tracking}

**JSON-Entwurf herunterladen** speichert eine lokale Datei. Eine statisch gehostete Kopie bietet eventuell nur diese Möglichkeit. Auf der Website mit aktivem Beitragsdienst können Sie den Beitrag mit **Zur Prüfung einreichen** privat übermitteln. Speichern Sie sofort den erhaltenen Statuslink. Jede Person mit dem Link kann den Status abrufen. Halten Sie ihn aus öffentlichen Issues heraus.

Offene Vorschläge laufen nach 90 Tagen ab. Beim Abschluss wird der eingereichte Inhalt gelöscht. Der Status bleibt ab diesem Zeitpunkt 90 Tage verfügbar. Eine genehmigte technische Korrektur wird mit einer Katalogversion veröffentlicht. Ein genehmigter Preis fließt ein, sobald genügend Quellen vorliegen.

Prüfen Sie bei einem Fehler URL, Datum und Pflichtfelder. Warten Sie bei HTTP 429 die angegebene Frist ab. Wenn eine Netzwerkanfrage ohne klare Rückmeldung endet, vermeiden Sie wiederholtes Einreichen desselben Vorschlags.

## Auf GitHub mitwirken {#github}

Nutzen Sie das [Issue-Formular für Geräte](https://github.com/Le-Moulin/OpenAVLibrary/issues/new?template=equipment.yml) für öffentliche technische Korrekturen. Folgen Sie bei Änderungen am Code oder an den Daten dem [Leitfaden für Beiträge](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/CONTRIBUTING.md). Verwenden Sie für Preisbeobachtungen das private Preisformular.
