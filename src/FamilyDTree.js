import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Tree from "react-d3-tree";
import "./FamilyDTree.css";

const NODE_WIDTH = 160;
const NODE_HEIGHT = 108;
const SPOUSE_GAP = 28;
const CARD_PADDING = 14;

const isAlternativeRoot = (gender = "") =>
  gender.indexOf("-alternativeRoot") !== -1;

const baseGender = (gender = "") =>
  gender.replace("-alternativeRoot", "") || "unknown";

const truncate = (value, maxChars) => {
  const text = String(value || "");
  return text.length > maxChars ? text.slice(0, maxChars - 1) + "…" : text;
};

/**
 * Formats dates as `dd.mm.yyyy` when an ISO date (`yyyy-mm-dd`) is provided.
 * Any other non-empty string is displayed unchanged.
 */
function formatDate(value) {
  if (value === undefined || value === null || value === "") {
    return "–";
  }

  const text = String(value).trim();
  if (!text) {
    return "–";
  }

  const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDate) {
    return `${isoDate[3]}.${isoDate[2]}.${isoDate[1]}`;
  }

  return text;
}

/**
 * Uses explicit `firstName`/`lastName` fields when available and otherwise
 * derives both parts from the full name.
 */
function splitName(fullName, person) {
  if (person && (person.firstName || person.lastName)) {
    return {
      firstName: person.firstName || "",
      lastName: person.lastName || "",
    };
  }

  const name = String(fullName || "")
    .trim()
    .replace(/\s+/g, " ");

  if (!name) {
    return { firstName: "Unbekannt", lastName: "" };
  }

  const parts = name.split(" ");
  const bornIndex = parts.findIndex((part) => /^gebi?\.?$/i.test(part));

  if (bornIndex > 0) {
    return {
      firstName: parts.slice(0, bornIndex).join(" "),
      lastName: parts.slice(bornIndex + 1).join(" "),
    };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function getInitials(firstName, lastName) {
  const initials = `${(firstName || "").trim().charAt(0)}${(lastName || "")
    .trim()
    .charAt(0)}`;
  return initials.toUpperCase() || "?";
}

function getPersonFields(person, personsById) {
  const rawId =
    person.extra && person.extra.id !== undefined ? person.extra.id : "";
  const record = personsById.get(String(rawId)) || {};
  const names = splitName(person.name || record.name, record);

  return {
    id: String(rawId),
    gender: person.class || record.gender || "unknown",
    firstName: names.firstName,
    lastName: names.lastName,
    birthDate: formatDate(record.birthDate ?? record.geburtsdatum),
    deathDate: formatDate(record.deathDate ?? record.sterbedatum),
  };
}

/**
 * Converts the dTree structure produced by `graphtodtreeconverter` into the
 * `RawNodeDatum` structure expected by react-d3-tree.
 *
 * A person and their spouse are represented by one node: the spouse is stored
 * in the node attributes and rendered next to the person by `FamilyNode`.
 */
function toRawNodeDatum(person, personsById) {
  const marriages = person.marriages || [];
  const spouse = marriages.length > 0 ? marriages[0].spouse : undefined;
  const fields = getPersonFields(person, personsById);

  const attributes = {
    id: fields.id,
    gender: fields.gender,
    firstName: fields.firstName,
    lastName: fields.lastName,
    birthDate: fields.birthDate,
    deathDate: fields.deathDate,
  };

  if (spouse) {
    const spouseFields = getPersonFields(spouse, personsById);
    attributes.spouseId = spouseFields.id;
    attributes.spouseName = spouse.name || "";
    attributes.spouseGender = spouseFields.gender;
    attributes.spouseFirstName = spouseFields.firstName;
    attributes.spouseLastName = spouseFields.lastName;
    attributes.spouseBirthDate = spouseFields.birthDate;
    attributes.spouseDeathDate = spouseFields.deathDate;
  }

  return {
    name: person.name || "",
    attributes,
    children: marriages.reduce(
      (children, marriage) =>
        children.concat(
          (marriage.children || []).map((child) =>
            toRawNodeDatum(child, personsById)
          )
        ),
      []
    ),
  };
}

function PersonCard({
  personId,
  firstName,
  lastName,
  gender,
  birthDate,
  deathDate,
  x,
  isRoot,
  isAlternativeRoot,
  onClick,
}) {
  const genderClass = baseGender(gender);
  const top = -NODE_HEIGHT / 2;
  const avatarCx = x + 30;
  const avatarCy = top + 30;
  const textX = x + 52;
  const innerX = x + CARD_PADDING;
  const dividerY = top + 58;

  const className = [
    "family-node-box",
    genderClass,
    isRoot ? "root" : "",
    isAlternativeRoot ? "alternative-root" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <g
      className="family-node-person"
      data-person-id={personId}
      onClick={onClick}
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

      {isAlternativeRoot && (
        <title>
          Für diese Person sind weitere Elterninformationen hinterlegt.
        </title>
      )}
    </g>
  );
}

function FamilyNode({ nodeDatum, onNodeClick, onSpouseClick }) {
  const attributes = nodeDatum.attributes || {};
  const hasSpouse = Boolean(attributes.spouseId);
  const totalWidth = hasSpouse ? NODE_WIDTH * 2 + SPOUSE_GAP : NODE_WIDTH;
  const startX = -totalWidth / 2;
  const spouseX = startX + NODE_WIDTH + SPOUSE_GAP;

  return (
    <g className="family-node">
      {hasSpouse && (
        <g className="family-node-marriage">
          <line
            x1={startX + NODE_WIDTH}
            y1={0}
            x2={spouseX}
            y2={0}
          />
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
        isAlternativeRoot={isAlternativeRoot(attributes.gender)}
        onClick={(event) => {
          event.stopPropagation();
          onNodeClick(event);
        }}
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
          isAlternativeRoot={isAlternativeRoot(attributes.spouseGender)}
          onClick={(event) => {
            event.stopPropagation();
            onSpouseClick(attributes.spouseId, attributes.spouseName);
          }}
        />
      )}
    </g>
  );
}

const INITIAL_ZOOM = 0.7;

function FamilyDTree({ data, persons, height, onNodeClick }) {
  const containerRef = useRef(null);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });

  const personsById = useMemo(() => {
    const map = new Map();
    (persons || []).forEach((person) => {
      map.set(String(person.id), person);
    });
    return map;
  }, [persons]);

  const treeData = useMemo(
    () => (data || []).map((person) => toRawNodeDatum(person, personsById)),
    [data, personsById]
  );

  // Keep the root node horizontally centered when the container size changes.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const updateTranslate = () => {
      const { width } = container.getBoundingClientRect();
      if (width > 0) {
        setTranslate({ x: width / 2, y: 60 });
      }
    };

    updateTranslate();

    if (typeof ResizeObserver !== "undefined") {
      const resizeObserver = new ResizeObserver(updateTranslate);
      resizeObserver.observe(container);
      return () => resizeObserver.disconnect();
    }

    window.addEventListener("resize", updateTranslate);
    return () => window.removeEventListener("resize", updateTranslate);
  }, []);

  const handleNodeClick = useCallback(
    (node) => {
      if (!onNodeClick) {
        return;
      }
      const attributes = node.data.attributes || {};
      onNodeClick(node.data.name, { id: Number(attributes.id) });
    },
    [onNodeClick]
  );

  const handleSpouseClick = useCallback(
    (id, name) => {
      if (onNodeClick) {
        onNodeClick(name, { id: Number(id) });
      }
    },
    [onNodeClick]
  );

  const renderCustomNodeElement = useCallback(
    (nodeProps) => (
      <FamilyNode {...nodeProps} onSpouseClick={handleSpouseClick} />
    ),
    [handleSpouseClick]
  );

  if (treeData.length === 0) {
    return <div id="graph" className="family-tree-container" />;
  }

  return (
    <div
      id="graph"
      className="family-tree-container"
      ref={containerRef}
      style={height ? { height } : undefined}
    >
      <Tree
        data={treeData}
        orientation="vertical"
        pathFunc="step"
        collapsible={false}
        nodeSize={{ x: 360, y: 190 }}
        separation={{ siblings: 1, nonSiblings: 1.4 }}
        translate={translate}
        zoom={INITIAL_ZOOM}
        scaleExtent={{ min: 0.02, max: 2 }}
        onNodeClick={handleNodeClick}
        renderCustomNodeElement={renderCustomNodeElement}
      />
    </div>
  );
}

export default FamilyDTree;
