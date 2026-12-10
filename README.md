# Familienstammbaum

Darstellung eines Familienstammbaums mit der Möglichkeit zwischen verschiedenen Stammbäumen zu wechseln.![stammbaum-preview](./doc/stammbaum-preview.jpg)

Um Familienstammbäume überschneidungsfrei darzustellen kann nur eine Familienseite verfolgt werden. Das Verfolgen mehrerer Familienseiten in einer Darstellung ohne Überschneidungen ist nicht möglich. 

Auch in dem hier entwickelten Stammbaum ist es nur möglich eine Familienseite darzustellen. Wenn jedoch ausreichend Informationen hinterlegt sind kann zwischen verschiedenen Familienseiten gewechselt werden und ein angepasster Familienstammbaum wird dargestellt. 

## Verwendung

Die für die Darstellung notwendigen Daten sind in der Datei `src/FamilyData.json` gepflegt und persistiert. Es ist zwar möglich zur Laufzeit die Datenbasis anzupassen, jedoch findet keine Persistierung dieser Änderungen statt.

Nach einem Wechsel des Stammbaums wird die neue Hierarchie automatisch im sichtbaren Bereich zentriert. Über das Suchfeld oben links lässt sich nach Personen suchen; die Ansicht springt zur gefundenen Person. Liegt die Person nicht im aktuellen Stammbaum, wird der passende Stammbaum neu aufgebaut.

### Personen-Daten

Jede Person benötigt `id`, `name` und `gender`. Optional können weitere Angaben hinterlegt werden, die in der Personen-Kachel angezeigt werden:

```json
{
  "id": 0,
  "name": "Otmar Braun",
  "firstName": "Otmar",
  "lastName": "Braun",
  "birthDate": "1940-03-12",
  "deathDate": "2001-05-04",
  "gender": "man"
}
```

- `firstName` / `lastName` sind optional. Fehlen sie, werden sie aus `name` abgeleitet (z. B. `"Renate geb. Rosarius"` → Vorname `Renate`, Nachname `Rosarius`).
- `birthDate` / `deathDate` sind optional. ISO-Daten (`YYYY-MM-DD`) werden als `DD.MM.YYYY` angezeigt; fehlende Werte erscheinen als `–`. Alternativ werden `geburtsdatum` / `sterbedatum` akzeptiert.

## Technische Details

### Projektstruktur

- `src/components/` – React-Komponenten: `Header`, `HelpDialog`, `FamilyTree`, `FamilyNode`, `PersonCard` und `PersonSearch`
- `src/hooks/` – `useTreeViewport` für Zentrierung, Zoom und Fokus auf Personen
- `src/lib/` – Hilfsfunktionen für Personendaten, Layout und Baum-Viewport

### Verwendete Komponenten

Im Kern der Anwendung wird die Visualisierungsbibliothek D3 für die Darstellung des Baums genutzt. Die Darstellung erfolgt mit der React-Komponente react-d3-tree (https://github.com/bkrem/react-d3-tree), die auf D3 aufsetzt.

Für die Gestaltung der Seite und die Einbettung der Bibliothek wird React verwendet.

### Anpassung der Datenhaltung

Die dTree Bibliothek erwartet eine hierarchischen Datenstruktur als Eingabe. Jedoch ist es nicht möglich Stammbäume mit mehreren Familienseiten in einer Baumstruktur zu pflegen. Für die Pflege solcher Stammbäume ist eine Graph-Datenstruktur notwendig.

Aus diesem Grund habe ich einen Konverter geschrieben der eine definierte Graph-Datenstruktur (siehe `src/FamilyData.json`) und einen selektieren Knoten (ID des Knoten) als Eingabe erwartet und aus diesen Parametern eine Baumstruktur erzeugt. Diese erzeugte Baumstruktur repräsentiert dann den Familienstammbaum des selektierten Knotens. Die vom Konverter erzeugte dTree-Struktur wird in der Anwendung in das von react-d3-tree erwartete Format überführt.

Der Konverter GraphToDTreeConverter ist als NPM-Package verfügbar: https://www.npmjs.com/package/graphtodtreeconverter



