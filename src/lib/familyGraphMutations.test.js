import {
  addChild,
  addPartnership,
  addPerson,
  changePartner,
  createPersonAndAddAsChild,
  createPersonAndAddAsPartner,
  deletePerson,
  removeChild,
  removePartnership,
  serializeGraph,
  updatePerson,
  validateGraph,
} from "./familyGraphMutations";

const baseGraph = () => ({
  persons: [
    { id: 1, name: "Anna", gender: "woman" },
    { id: 2, name: "Ben", gender: "man" },
    { id: 3, name: "Clara", gender: "woman" },
    { id: 4, name: "David", gender: "man" },
  ],
  connections: [{ partner1Id: 1, partner2Id: 2, childrenIds: [3] }],
});

describe("family graph mutations", () => {
  test("addPerson creates a new id and stores optional fields", () => {
    const { graph, personId } = addPerson(baseGraph(), {
      name: "Eva",
      gender: "woman",
      birthDate: "2000-01-02",
    });

    expect(personId).toBe(5);
    expect(graph.persons).toHaveLength(5);
    expect(graph.persons[4]).toMatchObject({
      id: 5,
      name: "Eva",
      gender: "woman",
      birthDate: "2000-01-02",
    });
  });

  test("updatePerson merges fields and removes empty optional dates", () => {
    const withDate = updatePerson(baseGraph(), 1, {
      name: "Anna Neu",
      birthDate: "1980-05-06",
    });
    expect(withDate.persons[0]).toMatchObject({
      name: "Anna Neu",
      birthDate: "1980-05-06",
    });

    const withoutDate = updatePerson(withDate, 1, { birthDate: "" });
    expect(withoutDate.persons[0].birthDate).toBeUndefined();
  });

  test("deletePerson removes the person and cleans up connections", () => {
    const childDeleted = deletePerson(baseGraph(), 3);
    expect(childDeleted.persons).toHaveLength(3);
    expect(childDeleted.connections[0].childrenIds).toEqual([]);

    const partnerDeleted = deletePerson(baseGraph(), 2);
    expect(partnerDeleted.persons).toHaveLength(3);
    expect(partnerDeleted.connections).toEqual([]);
  });

  test("addPartnership prevents duplicates and self partnerships", () => {
    const withPartner = addPartnership(baseGraph(), 1, 4);
    expect(withPartner.connections).toHaveLength(2);

    expect(addPartnership(withPartner, 1, 4)).toBe(withPartner);
    expect(addPartnership(baseGraph(), 1, 1)).toEqual(baseGraph());
  });

  test("changePartner replaces the partner of a connection", () => {
    const changed = changePartner(baseGraph(), 0, 1, 4);
    expect(changed.connections[0]).toMatchObject({
      partner1Id: 4,
      partner2Id: 2,
      childrenIds: [3],
    });
  });

  test("changePartner refuses duplicate partnerships", () => {
    const graph = addPartnership(baseGraph(), 1, 4);
    const changed = changePartner(graph, 1, 1, 2);
    expect(changed).toBe(graph);
  });

  test("addChild moves a child to the target partnership", () => {
    const graph = addPartnership(baseGraph(), 1, 4);
    const next = addChild(graph, 1, 3);

    expect(next.connections[0].childrenIds).toEqual([]);
    expect(next.connections[1].childrenIds).toEqual([3]);
  });

  test("addChild refuses to create a cycle", () => {
    const graph = {
      persons: [
        { id: 1, name: "A", gender: "woman" },
        { id: 2, name: "B", gender: "man" },
        { id: 3, name: "C", gender: "woman" },
        { id: 4, name: "D", gender: "man" },
      ],
      connections: [
        { partner1Id: 1, partner2Id: 2, childrenIds: [3] },
        { partner1Id: 3, partner2Id: 4, childrenIds: [] },
      ],
    };

    expect(addChild(graph, 1, 1)).toBe(graph);
  });

  test("removeChild and removePartnership remove relationships", () => {
    const withoutChild = removeChild(baseGraph(), 0, 3);
    expect(withoutChild.connections[0].childrenIds).toEqual([]);

    const withoutPartnership = removePartnership(baseGraph(), 0);
    expect(withoutPartnership.connections).toEqual([]);
  });

  test("createPersonAndAddAsPartner connects the new person", () => {
    const { graph, personId } = createPersonAndAddAsPartner(
      baseGraph(),
      1,
      { name: "Eva", gender: "woman" }
    );

    expect(personId).toBe(5);
    expect(graph.connections).toHaveLength(2);
    expect(graph.connections[1]).toMatchObject({
      partner1Id: 1,
      partner2Id: 5,
    });
  });

  test("createPersonAndAddAsChild connects the new child", () => {
    const { graph, personId } = createPersonAndAddAsChild(
      baseGraph(),
      0,
      { name: "Eva", gender: "woman" }
    );

    expect(personId).toBe(5);
    expect(graph.connections[0].childrenIds).toEqual([3, 5]);
  });

  test("validateGraph reports duplicate, missing and cyclic data", () => {
    const duplicate = validateGraph({
      persons: [
        { id: 1, name: "A", gender: "woman" },
        { id: 1, name: "B", gender: "man" },
      ],
      connections: [],
    });
    expect(duplicate.errors.length).toBeGreaterThan(0);

    const missing = validateGraph({
      persons: [{ id: 1, name: "A", gender: "woman" }],
      connections: [{ partner1Id: 1, partner2Id: 99, childrenIds: [] }],
    });
    expect(missing.errors.join(" ")).toContain("unbekannte");

    const cycle = validateGraph({
      persons: [
        { id: 1, name: "A", gender: "woman" },
        { id: 2, name: "B", gender: "man" },
        { id: 3, name: "C", gender: "woman" },
      ],
      connections: [
        { partner1Id: 1, partner2Id: 2, childrenIds: [3] },
        { partner1Id: 3, partner2Id: 2, childrenIds: [1] },
      ],
    });
    expect(cycle.errors.join(" ")).toContain("Zyklus");
  });

  test("validateGraph allows shared ancestors without reporting a cycle", () => {
    const validation = validateGraph({
      persons: [
        { id: 1, name: "Kind", gender: "woman" },
        { id: 2, name: "Mutter", gender: "woman" },
        { id: 3, name: "Vater", gender: "man" },
        { id: 4, name: "Oma", gender: "woman" },
        { id: 5, name: "Opa", gender: "man" },
        { id: 6, name: "Opa 2", gender: "man" },
      ],
      connections: [
        { partner1Id: 2, partner2Id: 3, childrenIds: [1] },
        { partner1Id: 4, partner2Id: 5, childrenIds: [2] },
        { partner1Id: 4, partner2Id: 6, childrenIds: [3] },
      ],
    });

    expect(validation.errors).toEqual([]);
  });

  test("serializeGraph produces the FamilyData structure", () => {
    const serialized = JSON.parse(serializeGraph(baseGraph()));

    expect(serialized).toEqual({
      persons: baseGraph().persons,
      connections: [
        { partner1Id: 1, partner2Id: 2, childrenIds: [3] },
      ],
    });
  });
});
