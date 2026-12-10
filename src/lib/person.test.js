import {
  formatDate,
  getDateRange,
  getDisplayName,
  getInitials,
  matchesPerson,
  splitName,
  toRawNodeDatum,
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

  test("toRawNodeDatum maps person, spouse and children", () => {
    const personsById = new Map([
      [
        "1",
        {
          id: 1,
          name: "Otmar Braun",
          birthDate: "1940-03-12",
          deathDate: "2001-05-04",
        },
      ],
      ["2", { id: 2, name: "Renate geb. Rosarius" }],
      ["3", { id: 3, name: "Karina Braun" }],
    ]);

    const person = {
      name: "Otmar Braun",
      class: "man",
      extra: { id: 1 },
      marriages: [
        {
          spouse: {
            name: "Renate geb. Rosarius",
            class: "woman",
            extra: { id: 2 },
          },
          children: [
            {
              name: "Karina Braun",
              class: "woman",
              extra: { id: 3 },
            },
          ],
        },
      ],
    };

    const result = toRawNodeDatum(person, personsById);

    expect(result.attributes).toMatchObject({
      id: "1",
      firstName: "Otmar",
      lastName: "Braun",
      birthDate: "12.03.1940",
      deathDate: "04.05.2001",
      spouseId: "2",
      spouseFirstName: "Renate",
      spouseLastName: "Rosarius",
    });
    expect(result.children).toHaveLength(1);
    expect(result.children[0].attributes).toMatchObject({
      id: "3",
      firstName: "Karina",
      lastName: "Braun",
    });
  });
});
