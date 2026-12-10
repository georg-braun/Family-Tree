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

function UnionNode({ node, onSelectPerson }) {
  const label = getUnionLabel(node);
  const selectable =
    node.kind === "descendant" && Boolean(node.partner) && Boolean(onSelectPerson);

  const handleSelect = () => {
    if (selectable) {
      onSelectPerson(node.partner.id);
    }
  };

  const handleKeyDown = (event) => {
    if (selectable && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      handleSelect();
    }
  };

  return (
    <g
      className={[
        "family-tree-union",
        selectable ? "is-selectable" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      transform={`translate(${node.x},${node.y})`}
      role={selectable ? "button" : undefined}
      tabIndex={selectable ? 0 : undefined}
      aria-label={
        selectable ? `${label} als Ausgangsperson wählen` : undefined
      }
      onClick={handleSelect}
      onKeyDown={handleKeyDown}
    >
      <title>
        {selectable
          ? `${label} als Ausgangsperson wählen`
          : label}
      </title>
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
