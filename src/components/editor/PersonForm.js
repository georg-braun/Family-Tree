import React, { useState } from "react";

const GENDERS = [
  { value: "woman", label: "Weiblich" },
  { value: "man", label: "Männlich" },
  { value: "unknown", label: "Unbekannt" },
];

function PersonForm({
  person,
  isFocus,
  onUpdate,
  onFocusPerson,
  onDeletePerson,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <section className="family-editor-section">
      <h3>Person</h3>

      <label>
        Name
        <input
          value={person.name || ""}
          onChange={(event) => onUpdate({ name: event.target.value })}
        />
      </label>

      <label>
        Geschlecht
        <select
          value={person.gender || "unknown"}
          onChange={(event) => onUpdate({ gender: event.target.value })}
        >
          {GENDERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <div className="family-editor-row">
        <label>
          Geburtsdatum
          <input
            value={person.birthDate || ""}
            onChange={(event) =>
              onUpdate({ birthDate: event.target.value })
            }
            placeholder="YYYY-MM-DD"
          />
        </label>
        <label>
          Todesdatum
          <input
            value={person.deathDate || ""}
            onChange={(event) => onUpdate({ deathDate: event.target.value })}
            placeholder="YYYY-MM-DD"
          />
        </label>
      </div>

      <div className="family-editor-actions">
        <button
          type="button"
          onClick={() => onFocusPerson(person.id)}
          disabled={isFocus}
        >
          {isFocus ? "Aktueller Ursprung" : "Als Ursprung setzen"}
        </button>
      </div>

      <div className="family-editor-danger">
        {confirmDelete ? (
          <>
            <span>
              Person wirklich löschen? Partnerschaften werden entfernt, Kinder
              bleiben als Personen erhalten.
            </span>
            <button
              type="button"
              className="danger"
              onClick={() => onDeletePerson(person.id)}
            >
              Löschen
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)}>
              Abbrechen
            </button>
          </>
        ) : (
          <button
            type="button"
            className="danger-link"
            onClick={() => setConfirmDelete(true)}
          >
            Person löschen
          </button>
        )}
      </div>
    </section>
  );
}

export default PersonForm;
