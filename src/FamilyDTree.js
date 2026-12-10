import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Tree from "react-d3-tree";
import "./FamilyDTree.css";

const NODE_WIDTH = 150;
const NODE_HEIGHT = 54;
const SPOUSE_GAP = 24;
const MAX_NAME_CHARS = 17;

const isAlternativeRoot = (gender = "") =>
  gender.indexOf("-alternativeRoot") !== -1;

const baseGender = (gender = "") =>
  gender.replace("-alternativeRoot", "") || "unknown";

/**
 * Splits a (possibly long) name into at most `maxLines` lines so that it fits
 * into a node box.
 */
function splitName(name, maxChars = MAX_NAME_CHARS, maxLines = 2) {
  const words = String(name || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let currentLine = "";

  words.forEach((word) => {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (candidate.length > maxChars && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = candidate;
    }
  });

  if (currentLine) {
    lines.push(currentLine);
  }

  if (lines.length > maxLines) {
    const shortened = lines.slice(0, maxLines);
    shortened[maxLines - 1] =
      shortened[maxLines - 1].slice(0, maxChars - 1) + "…";
    return shortened;
  }

  return lines;
}

/**
 * Converts the dTree structure produced by `graphtodtreeconverter` into the
 * `RawNodeDatum` structure expected by react-d3-tree.
 *
 * A person and their spouse are represented by one node: the spouse is stored
 * in the node attributes and rendered next to the person by `FamilyNode`.
 */
function toRawNodeDatum(person) {
  const marriages = person.marriages || [];
  const spouse = marriages.length > 0 ? marriages[0].spouse : undefined;

  const attributes = {
    id: String(person.extra ? person.extra.id : ""),
    gender: person.class || "unknown",
  };

  if (spouse) {
    attributes.spouseId = String(spouse.extra ? spouse.extra.id : "");
    attributes.spouseName = spouse.name || "";
    attributes.spouseGender = spouse.class || "unknown";
  }

  return {
    name: person.name || "",
    attributes,
    children: marriages.reduce(
      (children, marriage) =>
        children.concat((marriage.children || []).map(toRawNodeDatum)),
      []
    ),
  };
}

function PersonBox({ name, gender, x, isRoot, isSpouse, onClick }) {
  const lines = splitName(name);
  const centerX = x + NODE_WIDTH / 2;
  const firstLineY =
    -((lines.length - 1) * 8) - 4 + (lines.length > 1 ? 6 : 0);

  const className = [
    "family-node-box",
    baseGender(gender),
    isRoot ? "root" : "",
    isAlternativeRoot(gender) ? "alternative-root" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <g className="family-node-person" onClick={onClick}>
      <rect
        className={className}
        x={x}
        y={-NODE_HEIGHT / 2}
        width={NODE_WIDTH}
        height={NODE_HEIGHT}
        rx={3}
        ry={3}
      />
      <text className="family-node-label" x={centerX} y={firstLineY}>
        {lines.map((line, index) => (
          <tspan key={line + index} x={centerX} dy={index === 0 ? 0 : 16}>
            {line}
          </tspan>
        ))}
      </text>
      {isSpouse && isAlternativeRoot(gender) && (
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
        <line
          className="family-node-marriage"
          x1={startX + NODE_WIDTH}
          y1={0}
          x2={spouseX}
          y2={0}
        />
      )}
      <PersonBox
        name={nodeDatum.name}
        gender={attributes.gender}
        x={startX}
        isRoot={nodeDatum.__rd3t.depth === 0}
        onClick={(event) => {
          event.stopPropagation();
          onNodeClick(event);
        }}
      />
      {hasSpouse && (
        <PersonBox
          name={attributes.spouseName}
          gender={attributes.spouseGender}
          x={spouseX}
          isSpouse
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

function FamilyDTree({ data, height, onNodeClick }) {
  const containerRef = useRef(null);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });

  const treeData = useMemo(() => (data || []).map(toRawNodeDatum), [data]);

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
