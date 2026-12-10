import { parseTranslate, parseTranslateAndScale } from "./treeView";

describe("tree view helpers", () => {
  test("parseTranslate parses node transforms", () => {
    expect(parseTranslate("translate(-540,190)")).toEqual({
      x: -540,
      y: 190,
    });
    expect(parseTranslate("invalid")).toBeNull();
  });

  test("parseTranslateAndScale parses the tree transform", () => {
    expect(parseTranslateAndScale("translate(400,293.25) scale(0.7)")).toEqual({
      x: 400,
      y: 293.25,
      scale: 0.7,
    });
    expect(parseTranslateAndScale("translate(1,2)")).toBeNull();
  });
});
