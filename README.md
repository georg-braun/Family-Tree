# Familienstammbaum

Darstellung eines Familienstammbaums auf Basis einer Graph-Struktur.![stammbaum-preview](./doc/stammbaum-preview.jpg)

Die Daten liegen als Graph aus Personen und Verbindungen vor. Für die Darstellung wird eine Fokus-Person als Ursprung gewählt. Von dort werden die Vorfahren nach oben und die Nachkommen nach unten dargestellt. Mehrere Partnerschaften pro Person werden unterstützt.

## Verwendung

Die für die Darstellung notwendigen Daten sind in der Datei `src/FamilyData.json` gepflegt und persistiert. Es ist zwar möglich zur Laufzeit die Datenbasis anzupassen, jedoch findet keine Persistierung dieser Änderungen statt.

Ein Klick auf eine Person setzt sie als neuen Ursprung der Darstellung. Über das Suchfeld oben links lässt sich nach Personen suchen; die Ansicht springt zur gefundenen Person bzw. baut die Darstellung um sie herum neu auf.

Über das Stift-Symbol (in der Kopfzeile oder direkt an einer Personen-Kachel) öffnet sich der strukturierte Editor. Dort lassen sich Name, Geschlecht und Lebensdaten ändern sowie Partnerschaften und Kinder hinzufügen, ändern oder entfernen. Mehrere Partnerschaften pro Person werden unterstützt.

Der JSON-Editor (Code-Symbol in der Kopfzeile) zeigt die zugrunde liegende Graph-Struktur und erlaubt einen Roh-Editor-Modus. Über das Download-Symbol in der Kopfzeile oder den Button im Editor kann die komplette Struktur als JSON heruntergeladen werden.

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

### Beziehungen

Beziehungen werden über `connections` modelliert:

```json
{
  "partner1Id": 0,
  "partner2Id": 1,
  "childrenIds": [2, 3]
}
```

- Eine Person kann in beliebig vielen Connections als Partner vorkommen (mehrere Partnerschaften).
- Ein Kind gehört zu genau einer Connection.
- Die IDs müssen nicht lückenlos sein.

## Technische Details

### Projektstruktur

- `src/components/` – React-Komponenten: `Header`, `HelpDialog`, `FamilyTree`, `PersonCard`, `PersonSearch` und `UnionNode`
- `src/components/editor/` – Strukturierter Editor: `FamilyEditor`, `PersonForm`, `PartnershipList` und `NewPersonForm`
- `src/hooks/` – `useTreeViewport` für Zentrierung, Zoom und Pan
- `src/lib/` – Graph-Aufbereitung (`familyGraph`), Mutationen/Validierung (`familyGraphMutations`), Layout (`renderLayout`), Personendaten (`person`), Viewport-Helfer (`treeView`) und Layout-Konstanten (`layout`)

### Verwendete Komponenten

Die Darstellung wird als eigenes SVG-Layout mit React gerendert. Es werden keine externen Tree-Rendering-Bibliotheken benötigt.

### Datenhaltung und Rendering

Der Graph aus `persons` und `connections` ist die einzige persistierte Struktur. Für das Rendering wird daraus mit `buildRenderModel(graph, focusPersonId)` ein Render-Modell erzeugt:

- Vorfahren: Eltern, Großeltern, … (nach oben)
- Fokus-Person: Ursprung der Darstellung
- Geschwister: weitere Kinder derselben Eltern-Verbindung (auf der Fokus-Ebene)
- Nachkommen: Kinder, Enkel, … (nach unten)
- Partnerschaften: als kompakte Union-Knoten zwischen Person und Kindern

Die Union-Knoten zu den Kindern sind anklickbar und setzen die jeweilige Partner-Person als neuen Ursprung der Darstellung.

Das Render-Modell wird nicht zurückgeschrieben. Änderungen am Graph führen zu einer Neuberechnung der Darstellung.
