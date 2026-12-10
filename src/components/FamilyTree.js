import React, { useCallback, useMemo, useRef } from "react";
import Tree from "react-d3-tree";
import FamilyNode from "./FamilyNode";
import PersonSearch from "./PersonSearch";
import useTreeViewport from "../hooks/useTreeViewport";
import { toRawNodeDatum } from "../lib/person";
import "./FamilyTree.css";

const NODE_SIZE = { x: 360, y: 190 };
const SEPARATION = { siblings: 1, nonSiblings: 1.4 };
const SCALE_EXTENT = { min: 0.02, max: 2 };

function FamilyTree({ data, persons, onPersonSelect }) {
  const containerRef = useRef(null);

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

  const { view, treeKey, centerOnPerson, focusAfterUpdate } = useTreeViewport(
    containerRef,
    treeData
  );

  const handlePersonSearch = useCallback(
    (person) => {
      const personId = String(person.id);

      if (centerOnPerson(personId)) {
        return;
      }

      focusAfterUpdate(personId);
      onPersonSelect(person.id);
    },
    [centerOnPerson, focusAfterUpdate, onPersonSelect]
  );

  const renderCustomNodeElement = useCallback(
    (nodeProps) => (
      <FamilyNode {...nodeProps} onPersonSelect={onPersonSelect} />
    ),
    [onPersonSelect]
  );

  return (
    <div id="graph" className="family-tree-container" ref={containerRef}>
      <PersonSearch persons={persons} onSelect={handlePersonSearch} />

      {treeData.length > 0 && (
        <Tree
          key={treeKey}
          data={treeData}
          orientation="vertical"
          pathFunc="step"
          collapsible={false}
          nodeSize={NODE_SIZE}
          separation={SEPARATION}
          translate={view.translate}
          zoom={view.zoom}
          scaleExtent={SCALE_EXTENT}
          renderCustomNodeElement={renderCustomNodeElement}
        />
      )}
    </div>
  );
}

export default FamilyTree;
