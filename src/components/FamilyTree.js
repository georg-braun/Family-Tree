import React, { useCallback, useMemo, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse, faMinus, faPlus } from "@fortawesome/free-solid-svg-icons";
import PersonCard from "./PersonCard";
import PersonSearch from "./PersonSearch";
import UnionNode from "./UnionNode";
import useTreeViewport from "../hooks/useTreeViewport";
import { buildRenderModel } from "../lib/familyGraph";
import { buildLinkPath, getLayoutBounds, layoutRenderModel } from "../lib/renderLayout";
import { NODE_WIDTH } from "../lib/layout";
import "./FamilyTree.css";

function FamilyTree({
  graph,
  focusPersonId,
  onFocusChange,
  onEditPerson,
}) {
  const containerRef = useRef(null);

  const renderModel = useMemo(
    () => buildRenderModel(graph, focusPersonId),
    [graph, focusPersonId]
  );

  const layout = useMemo(() => layoutRenderModel(renderModel), [renderModel]);
  const focusId = String(focusPersonId);
  const bounds = useMemo(
    () => getLayoutBounds(layout.nodes, focusId),
    [focusId, layout]
  );

  const { view, handlers, centerOnPoint, zoomIn, zoomOut, resetView } =
    useTreeViewport(containerRef, focusPersonId, bounds);

  const handleSelectPerson = useCallback(
    (personId) => {
      onFocusChange(personId);
    },
    [onFocusChange]
  );

  const handleSearchSelect = useCallback(
    (person) => {
      const personId = String(person.id);
      const point = layout.positions.get(personId);

      if (point) {
        centerOnPoint(point);
        return;
      }

      onFocusChange(personId);
    },
    [centerOnPoint, layout, onFocusChange]
  );

  return (
    <div
      id="graph"
      className="family-tree-container"
      ref={containerRef}
      {...handlers}
    >
      <PersonSearch
        persons={graph ? graph.persons : []}
        onSelect={handleSearchSelect}
      />

      <div className="family-tree-controls">
        <button type="button" onClick={zoomIn} aria-label="Vergrößern">
          <FontAwesomeIcon icon={faPlus} />
        </button>
        <button type="button" onClick={zoomOut} aria-label="Verkleinern">
          <FontAwesomeIcon icon={faMinus} />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label="Ansicht zurücksetzen"
        >
          <FontAwesomeIcon icon={faHouse} />
        </button>
      </div>

      {renderModel ? (
        <svg
          className="family-tree-svg"
          role="img"
          aria-label="Familienstammbaum"
        >
          <g transform={`translate(${view.x},${view.y}) scale(${view.scale})`}>
            {layout.links.map((link, index) => (
              <path
                key={`link-${index}`}
                className="family-tree-link"
                d={buildLinkPath(link.source, link.target)}
              />
            ))}

            {layout.nodes.map(({ node }, index) => {
              if (node.type === "union") {
                return (
                  <UnionNode
                    key={`union-${index}`}
                    node={node}
                    onSelectPerson={handleSelectPerson}
                  />
                );
              }

              return (
                <g
                  key={`person-${index}`}
                  transform={`translate(${node.x},${node.y})`}
                >
                  <PersonCard
                    personId={node.id}
                    firstName={node.person.firstName}
                    lastName={node.person.lastName}
                    gender={node.person.gender}
                    birthDate={node.person.birthDate}
                    deathDate={node.person.deathDate}
                    x={-NODE_WIDTH / 2}
                    isRoot={node.id === focusId}
                    alternativeRoot={false}
                    onSelect={handleSelectPerson}
                    onEdit={onEditPerson}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      ) : (
        <div className="family-tree-empty">
          Keine Person ausgewählt. Bitte über die Suche eine Person wählen.
        </div>
      )}
    </div>
  );
}

export default FamilyTree;
