import {
  formatDate,
  getDateRange,
  getDisplayName,
  getInitials,
  getPersonDetails,
  matchesPerson,
  splitName,
} from "./person";

describe("person helpers", () => {
  test("formatDate formats ISO dates and keeps free text", () => {
    expect(formatDate("1940-03-12")).toBe("12.03.1940");
    expect(formatDate("um 1940")).toBe("um 1940");
    expect(formatDate("")).toBe("–");
    expect(formatDate(undefined)).toBe("–");
  });

  test("splitName derives first and last name", () => {
    expect(splitName("Otmar Braun")).toEqual({
      firstName: "Otmar",
      lastName: "Braun",
    });
    expect(splitName("Renate geb. Rosarius")).toEqual({
      firstName: "Renate",
      lastName: "Rosarius",
    });
    expect(splitName("Ruth gebi. Wieland")).toEqual({
      firstName: "Ruth",
      lastName: "Wieland",
    });
  });

  test("splitName prefers explicit name fields", () => {
    expect(
      splitName("Ignored Name", {
        firstName: "Anna",
        lastName: "Muster",
      })
    ).toEqual({ firstName: "Anna", lastName: "Muster" });
  });

  test("splitName handles empty names", () => {
    expect(splitName("", {})).toEqual({
      firstName: "Unbekannt",
      lastName: "",
    });
  });

  test("getInitials and display helpers", () => {
    expect(getInitials("Otmar", "Braun")).toBe("OB");
    expect(getInitials("", "")).toBe("?");
    expect(
      getDisplayName({ firstName: "Otmar", lastName: "Braun" })
    ).toBe("Otmar Braun");
    expect(
      getDateRange({ birthDate: "1940-03-12", deathDate: "2001-05-04" })
    ).toBe("12.03.1940 – 04.05.2001");
    expect(getDateRange({})).toBe("");
  });

  test("matchesPerson searches names case-insensitively", () => {
    const person = {
      name: "Renate geb. Rosarius",
      firstName: "Renate",
      lastName: "Rosarius",
    };

    expect(matchesPerson(person, "rosar")).toBe(true);
    expect(matchesPerson(person, "RENATE")).toBe(true);
    expect(matchesPerson(person, "x")).toBe(false);
  });

  test("getPersonDetails maps a graph person", () => {
    const details = getPersonDetails({
      id: 1,
      name: "Renate geb. Rosarius",
      gender: "woman",
      birthDate: "1942-11-08",
    });

    expect(details).toEqual({
      id: "1",
      name: "Renate geb. Rosarius",
      gender: "woman",
      firstName: "Renate",
      lastName: "Rosarius",
      birthDate: "08.11.1942",
      deathDate: "–",
    });
  });
});
