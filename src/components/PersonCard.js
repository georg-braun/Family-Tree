import React, { memo, useCallback } from "react";
import { CARD_PADDING, NODE_HEIGHT, NODE_WIDTH } from "../lib/layout";
import {
  getGenderClass,
  getInitials,
  truncate,
} from "../lib/person";
import "./PersonCard.css";

function PersonCard({
  personId,
  firstName,
  lastName,
  gender,
  birthDate,
  deathDate,
  x,
  isRoot = false,
  alternativeRoot = false,
  onSelect,
  onEdit,
}) {
  const genderClass = getGenderClass(gender);
  const top = -NODE_HEIGHT / 2;
  const avatarCx = x + 30;
  const avatarCy = top + 30;
  const textX = x + 52;
  const innerX = x + CARD_PADDING;
  const dividerY = top + 58;
  const fullName = [firstName, lastName].filter(Boolean).join(" ");

  const className = [
    "family-node-box",
    genderClass,
    isRoot ? "root" : "",
    alternativeRoot ? "alternative-root" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const handleSelect = useCallback(() => {
    onSelect(personId);
  }, [onSelect, personId]);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect(personId);
      }
    },
    [onSelect, personId]
  );

  return (
    <g
      className="family-node-person"
      data-person-id={personId}
      role="button"
      tabIndex={0}
      aria-label={fullName || "Unbekannt"}
      onClick={handleSelect}
      onKeyDown={handleKeyDown}
    >
      <rect
        className={className}
        x={x}
        y={top}
        width={NODE_WIDTH}
        height={NODE_HEIGHT}
        rx={12}
        ry={12}
      />

      <rect
        className={`family-node-accent ${genderClass}`}
        x={x + 1}
        y={top + 1}
        width={4}
        height={NODE_HEIGHT - 2}
        rx={2}
        ry={2}
      />

      <circle
        className={`family-node-avatar ${genderClass}`}
        cx={avatarCx}
        cy={avatarCy}
        r={14}
      />
      <text
        className={`family-node-initials ${genderClass}`}
        x={avatarCx}
        y={avatarCy}
        dy="0.35em"
        textAnchor="middle"
      >
        {getInitials(firstName, lastName)}
      </text>

      <text className="family-node-name" x={textX} y={top + 24}>
        {truncate(firstName || "Unbekannt", 14)}
      </text>
      <text className="family-node-surname" x={textX} y={top + 40}>
        {truncate(lastName, 16)}
      </text>

      <line
        className="family-node-divider"
        x1={innerX}
        y1={dividerY}
        x2={x + NODE_WIDTH - CARD_PADDING}
        y2={dividerY}
      />

      <text className="family-node-date" x={innerX} y={dividerY + 21}>
        <tspan className="family-node-date-label">geb.</tspan>
        <tspan dx="5">{truncate(birthDate, 14)}</tspan>
      </text>
      <text className="family-node-date" x={innerX} y={dividerY + 39}>
        <tspan className="family-node-date-label">†</tspan>
        <tspan dx="5">{truncate(deathDate, 14)}</tspan>
      </text>

      {onEdit && (
        <g
          className="family-node-edit"
          role="button"
          tabIndex={0}
          aria-label="Person bearbeiten"
          onClick={(event) => {
            event.stopPropagation();
            onEdit(personId);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              event.stopPropagation();
              onEdit(personId);
            }
          }}
        >
          <circle
            cx={x + NODE_WIDTH - 17}
            cy={top + NODE_HEIGHT - 17}
            r={9}
          />
          <path
            className="family-node-edit-icon"
            d="M -4 4 L -3 0 L 3 -6 L 5 -4 L -1 2 Z"
            transform={`translate(${x + NODE_WIDTH - 17}, ${
              top + NODE_HEIGHT - 17
            })`}
          />
        </g>
      )}

      {alternativeRoot && (
        <title>
          Für diese Person sind weitere Elterninformationen hinterlegt.
        </title>
      )}
    </g>
  );
}

export default memo(PersonCard);
