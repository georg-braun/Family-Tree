import React, { memo } from "react";
import PersonCard from "./PersonCard";
import { NODE_WIDTH, SPOUSE_GAP } from "../lib/layout";
import { isAlternativeRoot } from "../lib/person";

function FamilyNode({ nodeDatum, onPersonSelect }) {
  const attributes = nodeDatum.attributes || {};
  const hasSpouse = Boolean(attributes.spouseId);
  const totalWidth = hasSpouse ? NODE_WIDTH * 2 + SPOUSE_GAP : NODE_WIDTH;
  const startX = -totalWidth / 2;
  const spouseX = startX + NODE_WIDTH + SPOUSE_GAP;

  return (
    <g className="family-node">
      {hasSpouse && (
        <g className="family-node-marriage" aria-hidden="true">
          <line x1={startX + NODE_WIDTH} y1={0} x2={spouseX} y2={0} />
          <circle
            cx={startX + NODE_WIDTH + SPOUSE_GAP / 2}
            cy={0}
            r={2.5}
          />
        </g>
      )}

      <PersonCard
        personId={attributes.id}
        firstName={attributes.firstName}
        lastName={attributes.lastName}
        gender={attributes.gender}
        birthDate={attributes.birthDate}
        deathDate={attributes.deathDate}
        x={startX}
        isRoot={nodeDatum.__rd3t.depth === 0}
        alternativeRoot={isAlternativeRoot(attributes.gender)}
        onSelect={onPersonSelect}
      />

      {hasSpouse && (
        <PersonCard
          personId={attributes.spouseId}
          firstName={attributes.spouseFirstName}
          lastName={attributes.spouseLastName}
          gender={attributes.spouseGender}
          birthDate={attributes.spouseBirthDate}
          deathDate={attributes.spouseDeathDate}
          x={spouseX}
          alternativeRoot={isAlternativeRoot(attributes.spouseGender)}
          onSelect={onPersonSelect}
        />
      )}
    </g>
  );
}

export default memo(FamilyNode);
