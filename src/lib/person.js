const BORN_MARKER = /^gebi?\.?$/i;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

export const isAlternativeRoot = (gender = "") =>
  gender.includes("-alternativeRoot");

export const getGenderClass = (gender = "") =>
  gender.replace("-alternativeRoot", "") || "unknown";

export const truncate = (value, maxChars) => {
  const text = String(value || "");
  return text.length > maxChars ? text.slice(0, maxChars - 1) + "…" : text;
};

/**
 * Formats dates as `dd.mm.yyyy` when an ISO date (`yyyy-mm-dd`) is provided.
 * Any other non-empty string is displayed unchanged.
 */
export function formatDate(value) {
  if (value === undefined || value === null || value === "") {
    return "–";
  }

  const text = String(value).trim();
  if (!text) {
    return "–";
  }

  const isoDate = text.match(ISO_DATE);
  if (isoDate) {
    return `${isoDate[3]}.${isoDate[2]}.${isoDate[1]}`;
  }

  return text;
}

/**
 * Uses explicit `firstName`/`lastName` fields when available and otherwise
 * derives both parts from the full name.
 */
export function splitName(fullName, person) {
  if (person && (person.firstName || person.lastName)) {
    return {
      firstName: person.firstName || "",
      lastName: person.lastName || "",
    };
  }

  const name = String(fullName || "")
    .trim()
    .replace(/\s+/g, " ");

  if (!name) {
    return { firstName: "Unbekannt", lastName: "" };
  }

  const parts = name.split(" ");
  const bornIndex = parts.findIndex((part) => BORN_MARKER.test(part));

  if (bornIndex > 0) {
    return {
      firstName: parts.slice(0, bornIndex).join(" "),
      lastName: parts.slice(bornIndex + 1).join(" "),
    };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export function getInitials(firstName, lastName) {
  const initials = `${(firstName || "").trim().charAt(0)}${(lastName || "")
    .trim()
    .charAt(0)}`;
  return initials.toUpperCase() || "?";
}

export function getDisplayName(person) {
  return (
    [person.firstName, person.lastName].filter(Boolean).join(" ") ||
    person.name ||
    ""
  );
}

export function getDateRange(person) {
  const birth = formatDate(person.birthDate ?? person.geburtsdatum);
  const death = formatDate(person.deathDate ?? person.sterbedatum);

  if (birth === "–" && death === "–") {
    return "";
  }

  return `${birth} – ${death}`;
}

export function matchesPerson(person, query) {
  const needle = query.trim().toLocaleLowerCase("de");
  if (needle.length < 2 || !person.name) {
    return false;
  }

  const haystack = [person.name, person.firstName, person.lastName]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("de");

  return haystack.includes(needle);
}

export function getPersonDetails(person) {
  const names = splitName(person.name, person);

  return {
    id: String(person.id),
    name: person.name || "",
    gender: person.gender || "unknown",
    firstName: names.firstName,
    lastName: names.lastName,
    birthDate: formatDate(person.birthDate ?? person.geburtsdatum),
    deathDate: formatDate(person.deathDate ?? person.sterbedatum),
  };
}
