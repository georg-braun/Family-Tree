import React, { useMemo, useState } from "react";
import NewPersonForm from "./NewPersonForm";
import {
  addChild,
  addPartnership,
  changePartner,
  createPersonAndAddAsChild,
  createPersonAndAddAsPartner,
  getPartnerId,
  isAncestor,
  removeChild,
  removePartnership,
} from "../../lib/familyGraphMutations";
import { getDisplayName } from "../../lib/person";

const toId = (value) => String(value);

function PartnershipItem({
  graph,
  connection,
  index,
  person,
  personsById,
  allPartnerIds,
  onGraphChange,
  onEditPerson,
}) {
  const [selectedChildId, setSelectedChildId] = useState("");
  const [showNewChildForm, setShowNewChildForm] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const personKey = toId(person.id);
  const partnerId = getPartnerId(connection, personKey);
  const partner = personsById.get(partnerId);
  const childrenIds = (connection.childrenIds || []).map(toId);

  const partnerOptions = (graph.persons || []).filter((candidate) => {
    const candidateId = toId(candidate.id);
    if (candidateId === personKey) {
      return false;
    }
    if (candidateId === partnerId) {
      return true;
    }
    return !allPartnerIds.has(candidateId);
  });

  const childOptions = (graph.persons || []).filter((candidate) => {
    const candidateId = toId(candidate.id);
    return (
      candidateId !== personKey &&
      candidateId !== partnerId &&
      !childrenIds.includes(candidateId) &&
      !isAncestor(graph, candidateId, personKey) &&
      (!partnerId || !isAncestor(graph, candidateId, partnerId))
    );
  });

  const handlePartnerChange = (event) => {
    onGraphChange(
      changePartner(graph, index, person.id, event.target.value)
    );
  };

  const handleAddChild = () => {
    if (!selectedChildId) {
      return;
    }
    onGraphChange(addChild(graph, index, selectedChildId));
    setSelectedChildId("");
  };

  const handleCreateChild = (personData) => {
    const { graph: nextGraph, personId } = createPersonAndAddAsChild(
      graph,
      index,
      personData
    );
    onGraphChange(nextGraph);
    setShowNewChildForm(false);
    onEditPerson(personId);
  };

  return (
    <div className="family-editor-partnership">
      <div className="family-editor-partnership-header">
        <div>
          <span className="family-editor-partnership-label">Partner</span>
          <select value={partnerId || ""} onChange={handlePartnerChange}>
            {partnerOptions.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {getDisplayName(candidate) || "Unbekannt"}
              </option>
            ))}
          </select>
        </div>

        {confirmRemove ? (
          <div className="family-editor-actions">
            <span>Partnerschaft löschen?</span>
            <button
              type="button"
              className="danger"
              onClick={() => onGraphChange(removePartnership(graph, index))}
            >
              Löschen
            </button>
            <button type="button" onClick={() => setConfirmRemove(false)}>
              Abbrechen
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="danger-link"
            onClick={() => setConfirmRemove(true)}
          >
            Partnerschaft löschen
          </button>
        )}
      </div>

      <div className="family-editor-children">
        <h4>Kinder</h4>
        {childrenIds.length === 0 ? (
          <p className="family-editor-muted">Keine Kinder hinterlegt.</p>
        ) : (
          <ul>
            {childrenIds.map((childId) => {
              const child = personsById.get(childId);
              return (
                <li key={childId}>
                  <span>{child ? getDisplayName(child) : "Unbekannt"}</span>
                  <button
                    type="button"
                    aria-label="Kind entfernen"
                    onClick={() =>
                      onGraphChange(removeChild(graph, index, childId))
                    }
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="family-editor-inline">
          <select
            value={selectedChildId}
            onChange={(event) => setSelectedChildId(event.target.value)}
          >
            <option value="">Person auswählen…</option>
            {childOptions.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {getDisplayName(candidate) || "Unbekannt"}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddChild}
            disabled={!selectedChildId}
          >
            Kind hinzufügen
          </button>
        </div>

        <p className="family-editor-muted">
          Bereits zugeordnete Personen werden aus ihrer bisherigen
          Partnerschaft verschoben.
        </p>

        {showNewChildForm ? (
          <NewPersonForm
            title="Neues Kind"
            submitLabel="Kind anlegen"
            onSubmit={handleCreateChild}
            onCancel={() => setShowNewChildForm(false)}
          />
        ) : (
          <button
            type="button"
            className="family-editor-add-link"
            onClick={() => setShowNewChildForm(true)}
          >
            + Neues Kind anlegen
          </button>
        )}
      </div>

      {partner ? null : (
        <p className="family-editor-error">
          Partner ist nicht mehr vorhanden. Bitte Partner ersetzen oder
          Partnerschaft löschen.
        </p>
      )}
    </div>
  );
}

function PartnershipList({ graph, person, onChangeGraph, onEditPerson }) {
  const [selectedPartnerId, setSelectedPartnerId] = useState("");
  const [showNewPartnerForm, setShowNewPartnerForm] = useState(false);

  const personsById = useMemo(() => {
    const map = new Map();
    (graph.persons || []).forEach((candidate) => {
      map.set(toId(candidate.id), candidate);
    });
    return map;
  }, [graph.persons]);

  const personKey = toId(person.id);

  const partnerships = useMemo(
    () =>
      (graph.connections || [])
        .map((connection, index) => ({ connection, index }))
        .filter(
          ({ connection }) =>
            toId(connection.partner1Id) === personKey ||
            toId(connection.partner2Id) === personKey
        ),
    [graph.connections, personKey]
  );

  const allPartnerIds = useMemo(() => {
    const ids = new Set();
    partnerships.forEach(({ connection }) => {
      const partnerId = getPartnerId(connection, personKey);
      if (partnerId) {
        ids.add(partnerId);
      }
    });
    return ids;
  }, [partnerships, personKey]);

  const availablePartners = (graph.persons || []).filter((candidate) => {
    const candidateId = toId(candidate.id);
    return candidateId !== personKey && !allPartnerIds.has(candidateId);
  });

  const handleAddPartnership = () => {
    if (!selectedPartnerId) {
      return;
    }
    onChangeGraph(addPartnership(graph, person.id, selectedPartnerId));
    setSelectedPartnerId("");
  };

  const handleCreatePartner = (personData) => {
    const { graph: nextGraph, personId } = createPersonAndAddAsPartner(
      graph,
      person.id,
      personData
    );
    onChangeGraph(nextGraph);
    setShowNewPartnerForm(false);
    onEditPerson(personId);
  };

  return (
    <section className="family-editor-section">
      <h3>Partnerschaften</h3>

      {partnerships.length === 0 && (
        <p className="family-editor-muted">
          Noch keine Partnerschaft hinterlegt.
        </p>
      )}

      {partnerships.map(({ connection, index }) => (
        <PartnershipItem
          key={`${connection.partner1Id}-${connection.partner2Id}-${index}`}
          graph={graph}
          connection={connection}
          index={index}
          person={person}
          personsById={personsById}
          allPartnerIds={allPartnerIds}
          onGraphChange={onChangeGraph}
          onEditPerson={onEditPerson}
        />
      ))}

      <div className="family-editor-add-partnership">
        <h4>Partnerschaft hinzufügen</h4>
        <div className="family-editor-inline">
          <select
            value={selectedPartnerId}
            onChange={(event) => setSelectedPartnerId(event.target.value)}
          >
            <option value="">Person auswählen…</option>
            {availablePartners.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {getDisplayName(candidate) || "Unbekannt"}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddPartnership}
            disabled={!selectedPartnerId}
          >
            Hinzufügen
          </button>
        </div>

        {showNewPartnerForm ? (
          <NewPersonForm
            title="Neue Partnerin / neuer Partner"
            submitLabel="Partner anlegen"
            onSubmit={handleCreatePartner}
            onCancel={() => setShowNewPartnerForm(false)}
          />
        ) : (
          <button
            type="button"
            className="family-editor-add-link"
            onClick={() => setShowNewPartnerForm(true)}
          >
            + Neue Person als Partner anlegen
          </button>
        )}
      </div>
    </section>
  );
}

export default PartnershipList;
