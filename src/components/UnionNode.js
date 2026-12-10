import React, { memo } from "react";
import { truncate } from "../lib/person";
import { UNION_HEIGHT, UNION_WIDTH } from "../lib/layout";

function getUnionLabel(node) {
  if (node.kind === "ancestor") {
    const names = node.children
      .map((child) => child.person.firstName || child.person.name)
      .filter(Boolean);
    return names.length > 0 ? names.join(" & ") : "Eltern";
  }

  return node.partner
    ? node.partner.firstName || node.partner.name || "Unbekannt"
    : "Unbekannt";
}

function UnionNode({ node }) {
  const label = getUnionLabel(node);

  return (
    <g
      className="family-tree-union"
      transform={`translate(${node.x},${node.y})`}
    >
      <title>{label}</title>
      <rect
        x={-UNION_WIDTH / 2}
        y={-UNION_HEIGHT / 2}
        width={UNION_WIDTH}
        height={UNION_HEIGHT}
        rx={20}
        ry={20}
      />
      <text textAnchor="middle" dy="0.35em">
        {truncate(label, 22)}
      </text>
    </g>
  );
}

export default memo(UnionNode);
