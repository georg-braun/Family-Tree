import React, { useMemo } from "react";
import PersonForm from "./PersonForm";
import PartnershipList from "./PartnershipList";
import {
  downloadGraphJson,
  updatePerson,
  validateGraph,
} from "../../lib/familyGraphMutations";
import { getDisplayName } from "../../lib/person";
import "./FamilyEditor.css";

function FamilyEditor({
  graph,
  personId,
  focusPersonId,
  onChangeGraph,
  onFocusPerson,
  onEditPerson,
  onDeletePerson,
  onClose,
}) {
  const person = (graph.persons || []).find(
    (candidate) => String(candidate.id) === String(personId)
  );

  const validation = useMemo(() => validateGraph(graph), [graph]);

  if (!person) {
    return null;
  }

  const isFocus = String(focusPersonId) === String(person.id);

  return (
    <aside className="family-editor" aria-label="Person bearbeiten">
      <header className="family-editor-header">
        <div>
          <h2>Person bearbeiten</h2>
          <p>{getDisplayName(person) || "Unbekannt"}</p>
        </div>
        <button
          type="button"
          className="family-editor-close"
          onClick={onClose}
          aria-label="Editor schließen"
        >
          ×
        </button>
      </header>

      <div className="family-editor-body">
        {validation.errors.length > 0 && (
          <div className="family-editor-error" role="alert">
            <strong>Fehler in den Daten</strong>
            <ul>
              {validation.errors.slice(0, 5).map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        {validation.warnings.length > 0 && (
          <div className="family-editor-warning">
            <strong>{validation.warnings.length} Hinweise</strong>
            <ul>
              {validation.warnings.slice(0, 3).map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

        <PersonForm
          person={person}
          isFocus={isFocus}
          onUpdate={(patch) =>
            onChangeGraph(updatePerson(graph, person.id, patch))
          }
          onFocusPerson={onFocusPerson}
          onDeletePerson={onDeletePerson}
        />

        <PartnershipList
          graph={graph}
          person={person}
          onChangeGraph={onChangeGraph}
          onEditPerson={onEditPerson}
        />
      </div>

      <footer className="family-editor-footer">
        <button
          type="button"
          className="primary"
          onClick={() => downloadGraphJson(graph)}
          disabled={validation.errors.length > 0}
          title={
            validation.errors.length > 0
              ? "Bitte zuerst die Datenfehler beheben."
              : "Aktuelle Graph-Struktur als JSON herunterladen"
          }
        >
          JSON herunterladen
        </button>
        <span>
          {validation.errors.length > 0
            ? `${validation.errors.length} Fehler`
            : "Daten gültig"}
        </span>
      </footer>
    </aside>
  );
}

export default FamilyEditor;
