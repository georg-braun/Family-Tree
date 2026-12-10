import React, { useState } from "react";

const GENDERS = [
  { value: "woman", label: "Weiblich" },
  { value: "man", label: "Männlich" },
  { value: "unknown", label: "Unbekannt" },
];

function NewPersonForm({ title, submitLabel = "Anlegen", onSubmit, onCancel }) {
  const [name, setName] = useState("");
  const [gender, setGender] = useState("unknown");
  const [birthDate, setBirthDate] = useState("");
  const [deathDate, setDeathDate] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }

    onSubmit({
      name: name.trim(),
      gender,
      birthDate: birthDate.trim(),
      deathDate: deathDate.trim(),
    });
  };

  return (
    <form className="family-editor-new-person" onSubmit={handleSubmit}>
      <h4>{title}</h4>

      <label>
        Name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoFocus
          required
        />
      </label>

      <label>
        Geschlecht
        <select
          value={gender}
          onChange={(event) => setGender(event.target.value)}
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
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
            placeholder="YYYY-MM-DD"
          />
        </label>
        <label>
          Todesdatum
          <input
            value={deathDate}
            onChange={(event) => setDeathDate(event.target.value)}
            placeholder="YYYY-MM-DD"
          />
        </label>
      </div>

      <div className="family-editor-actions">
        <button type="submit" className="primary" disabled={!name.trim()}>
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel}>
          Abbrechen
        </button>
      </div>
    </form>
  );
}

export default NewPersonForm;
