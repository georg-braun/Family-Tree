import { NODE_HEIGHT, UNION_HEIGHT } from "./layout";

export const X_SPACING = 230;
export const Y_SPACING = 180;

function getDescendantChildren(node) {
  if (node.type === "person") {
    return node.unions || [];
  }
  return node.children || [];
}

function getAncestorChildren(node) {
  if (node.type === "person") {
    return node.parentUnion ? [node.parentUnion] : [];
  }
  return node.children || [];
}

function layoutTree(root, direction, getChildren) {
  let nextLeaf = 0;
  const positioned = [];

  const place = (node, depth) => {
    const children = getChildren(node);
    if (children.length === 0) {
      node.x = nextLeaf;
      nextLeaf += 1;
    } else {
      children.forEach((child) => place(child, depth + 1));
      node.x = (children[0].x + children[children.length - 1].x) / 2;
    }
    node.y = depth * direction;
    positioned.push(node);
  };

  place(root, 0);

  const offset = root.x;
  positioned.forEach((node) => {
    node.x = (node.x - offset) * X_SPACING;
    const y = node.y * Y_SPACING;
    node.y = y === 0 ? 0 : y;
  });

  return positioned;
}

export function getNodeHeight(node) {
  return node.type === "person" ? NODE_HEIGHT : UNION_HEIGHT;
}

export function getLayoutBounds(nodes, focusId) {
  if (!nodes || nodes.length === 0) {
    return null;
  }

  let minY = Infinity;
  let maxY = -Infinity;

  nodes.forEach(({ node }) => {
    if (node.type === "person" && node.id === focusId) {
      return;
    }
    if (node.y === 0) {
      return;
    }
    const halfHeight = getNodeHeight(node) / 2;
    minY = Math.min(minY, node.y - halfHeight);
    maxY = Math.max(maxY, node.y + halfHeight);
  });

  if (!Number.isFinite(minY) || !Number.isFinite(maxY)) {
    return null;
  }

  return { minY, maxY };
}

export function buildLinkPath(source, target) {
  const sourceHeight = getNodeHeight(source);
  const targetHeight = getNodeHeight(target);
  const downwards = target.y > source.y;
  const startY = source.y + (downwards ? 1 : -1) * (sourceHeight / 2);
  const endY = target.y + (downwards ? -1 : 1) * (targetHeight / 2);
  const middleY = (startY + endY) / 2;

  return [
    `M ${source.x} ${startY}`,
    `L ${source.x} ${middleY}`,
    `L ${target.x} ${middleY}`,
    `L ${target.x} ${endY}`,
  ].join(" ");
}

/**
 * Positions the ancestor and descendant trees around the focus person.
 * The focus person is always at (0, 0).
 */
export function layoutRenderModel(model) {
  if (!model) {
    return { nodes: [], links: [], positions: new Map() };
  }

  const descendantRoot = model.focus;
  const ancestorRoot = model.focus;

  layoutTree(descendantRoot, 1, getDescendantChildren);
  layoutTree(ancestorRoot, -1, getAncestorChildren);

  const nodes = [];
  const links = [];
  const seen = new Set();
  const positions = new Map();

  const collect = (root, getChildren, tree) => {
    const visit = (node) => {
      if (seen.has(node)) {
        return;
      }
      seen.add(node);
      nodes.push({ node, tree });

      if (node.type === "person" && !positions.has(node.id)) {
        positions.set(node.id, { x: node.x, y: node.y });
      }

      getChildren(node).forEach((child) => {
        links.push({ source: node, target: child, tree });
        visit(child);
      });
    };

    if (seen.has(root)) {
      // The focus person is shared by both trees. Traverse its children for
      // the second direction without adding the node twice.
      getChildren(root).forEach((child) => {
        links.push({ source: root, target: child, tree });
        visit(child);
      });
      return;
    }

    visit(root);
  };

  collect(descendantRoot, getDescendantChildren, "descendant");
  collect(ancestorRoot, getAncestorChildren, "ancestor");

  // Siblings of the focus person are children of the same parent union. They
  // share the focus generation and are placed alternately to the left/right.
  if (model.focus.parentUnion && (model.siblings || []).length > 0) {
    (model.siblings || []).forEach((person, index) => {
      const distance = Math.floor(index / 2) + 1;
      const direction = index % 2 === 0 ? -1 : 1;
      const siblingNode = {
        type: "person",
        key: `sibling-person-${person.id}`,
        id: String(person.id),
        person,
        x: direction * distance * X_SPACING,
        y: 0,
        isSibling: true,
      };

      nodes.push({ node: siblingNode, tree: "sibling" });
      links.push({
        source: model.focus.parentUnion,
        target: siblingNode,
        tree: "sibling",
      });

      if (!positions.has(siblingNode.id)) {
        positions.set(siblingNode.id, { x: siblingNode.x, y: siblingNode.y });
      }
    });
  }

  return { nodes, links, positions };
}
