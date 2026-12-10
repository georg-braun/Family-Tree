import { buildFamilyIndex, buildRenderModel } from "./familyGraph";
import { layoutRenderModel } from "./renderLayout";

const baseGraph = {
  persons: [
    { id: 1, name: "Fokus Person", gender: "man" },
    { id: 2, name: "Mutter", gender: "woman" },
    { id: 3, name: "Vater", gender: "man" },
    { id: 4, name: "Grossmutter", gender: "woman" },
    { id: 5, name: "Grossvater", gender: "man" },
    { id: 6, name: "Partnerin A", gender: "woman" },
    { id: 7, name: "Partnerin B", gender: "woman" },
    { id: 8, name: "Kind A", gender: "woman" },
    { id: 9, name: "Kind B", gender: "man" },
  ],
  connections: [
    { partner1Id: 2, partner2Id: 3, childrenIds: [1] },
    { partner1Id: 4, partner2Id: 5, childrenIds: [2] },
    { partner1Id: 1, partner2Id: 6, childrenIds: [8] },
    { partner1Id: 1, partner2Id: 7, childrenIds: [9] },
  ],
};

describe("family graph", () => {
  test("buildFamilyIndex indexes multiple unions per person", () => {
    const index = buildFamilyIndex(baseGraph);

    expect(index.unionsByPerson.get("1")).toHaveLength(2);
    expect(index.unionsByPerson.get("2")).toHaveLength(1);
    expect(index.parentUnionByChild.get("8").partner2Id).toBe("6");
  });

  test("buildRenderModel contains ancestors and descendants", () => {
    const model = buildRenderModel(baseGraph, 1);

    expect(model.focusId).toBe("1");
    expect(model.focus.person.firstName).toBe("Fokus");
    expect(model.focus.parentUnion.children.map((child) => child.id)).toEqual([
      "2",
      "3",
    ]);
    expect(
      model.focus.parentUnion.children[0].parentUnion.children.map(
        (child) => child.id
      )
    ).toEqual(["4", "5"]);

    expect(model.focus.unions).toHaveLength(2);
    expect(model.focus.unions.map((union) => union.partner.id)).toEqual([
      "6",
      "7",
    ]);
    expect(
      model.focus.unions.map((union) => union.children[0].id)
    ).toEqual(["8", "9"]);
  });

  test("layout places ancestors above and descendants below the focus", () => {
    const model = buildRenderModel(baseGraph, 1);
    const layout = layoutRenderModel(model);

    expect(layout.positions.get("1")).toEqual({ x: 0, y: 0 });

    const mother = layout.positions.get("2");
    const childA = layout.positions.get("8");

    expect(mother.y).toBeLessThan(0);
    expect(childA.y).toBeGreaterThan(0);

    const partnerUnions = layout.nodes
      .filter(
        ({ node }) =>
          node.type === "union" && node.kind === "descendant"
      )
      .map(({ node }) => node);

    expect(partnerUnions).toHaveLength(2);
    expect(partnerUnions[0].x).not.toBe(partnerUnions[1].x);
  });

  test("siblings from the same parent union are placed next to the focus", () => {
    const graph = {
      persons: [
        { id: 1, name: "Fokus", gender: "man" },
        { id: 2, name: "Mutter", gender: "woman" },
        { id: 3, name: "Vater", gender: "man" },
        { id: 10, name: "Bruder", gender: "man" },
        { id: 11, name: "Schwester", gender: "woman" },
      ],
      connections: [
        { partner1Id: 2, partner2Id: 3, childrenIds: [1, 10, 11] },
      ],
    };

    const model = buildRenderModel(graph, 1);
    expect(model.siblings.map((person) => person.id)).toEqual(["10", "11"]);

    const layout = layoutRenderModel(model);
    const brother = layout.positions.get("10");
    const sister = layout.positions.get("11");

    expect(brother.y).toBe(0);
    expect(sister.y).toBe(0);
    expect(brother.x).not.toBe(sister.x);
    expect(
      layout.links.some(
        (link) =>
          link.target.id === "10" &&
          link.source.type === "union" &&
          link.source.kind === "ancestor"
      )
    ).toBe(true);
  });

  test("cycles do not break the render model", () => {
    const cyclicGraph = {
      persons: [
        { id: 1, name: "A", gender: "man" },
        { id: 2, name: "B", gender: "woman" },
        { id: 3, name: "C", gender: "man" },
        { id: 4, name: "D", gender: "woman" },
      ],
      connections: [
        { partner1Id: 1, partner2Id: 2, childrenIds: [3] },
        { partner1Id: 3, partner2Id: 4, childrenIds: [1] },
      ],
    };

    expect(() => buildRenderModel(cyclicGraph, 1)).not.toThrow();
    expect(buildRenderModel(cyclicGraph, 1)).not.toBeNull();
  });

  test("unknown persons are ignored", () => {
    const model = buildRenderModel(
      {
        persons: [{ id: 1, name: "A", gender: "man" }],
        connections: [{ partner1Id: 1, partner2Id: 999, childrenIds: [998] }],
      },
      1
    );

    expect(model).not.toBeNull();
    expect(model.focus.unions).toHaveLength(0);
  });

  test("missing focus returns null", () => {
    expect(buildRenderModel(baseGraph, 999)).toBeNull();
  });
});
