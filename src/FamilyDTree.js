import React, {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Tree from "react-d3-tree";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";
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

/**
 * Returns the center of the part of `container` that is currently visible in
 * the browser viewport, in coordinates relative to the container.
 */
function getVisibleCenter(container) {
  const rect = container.getBoundingClientRect();
  const visibleTop = Math.max(rect.top, 0);
  const visibleBottom = Math.min(rect.bottom, window.innerHeight);
  const visibleLeft = Math.max(rect.left, 0);
  const visibleRight = Math.min(rect.right, window.innerWidth);

  const hasVisibleArea =
    visibleBottom > visibleTop && visibleRight > visibleLeft;

  return {
    x: hasVisibleArea
      ? (visibleLeft + visibleRight) / 2 - rect.left
      : rect.width / 2,
    y: hasVisibleArea
      ? (visibleTop + visibleBottom) / 2 - rect.top
      : rect.height / 2,
  };
}

function parseTranslate(transform) {
  const match = (transform || "").match(
    /translate\(\s*([-\d.eE]+)[,\s]+([-\d.eE]+)\s*\)/
  );
  return match
    ? { x: parseFloat(match[1]), y: parseFloat(match[2]) }
    : null;
}

function parseTranslateAndScale(transform) {
  const match = (transform || "").match(
    /translate\(\s*([-\d.eE]+)[,\s]+([-\d.eE]+)\s*\)\s*scale\(\s*([-\d.eE]+)\s*\)/
  );
  return match
    ? {
        x: parseFloat(match[1]),
        y: parseFloat(match[2]),
        scale: parseFloat(match[3]),
      }
    : null;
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

function getDisplayName(person) {
  return (
    [person.firstName, person.lastName].filter(Boolean).join(" ") ||
    person.name ||
    ""
  );
}

function getDateRange(person) {
  const birth = formatDate(person.birthDate ?? person.geburtsdatum);
  const death = formatDate(person.deathDate ?? person.sterbedatum);

  if (birth === "–" && death === "–") {
    return "";
  }

  return `${birth} – ${death}`;
}

function FamilyDTree({ data, persons, height, onNodeClick }) {
  const containerRef = useRef(null);
  const pendingFocusRef = useRef(null);
  const searchInputRef = useRef(null);

  const [view, setView] = useState({
    zoom: INITIAL_ZOOM,
    translate: { x: 0, y: 0 },
  });
  const [treeKey, setTreeKey] = useState(0);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [pendingFocusId, setPendingFocusId] = useState(null);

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

  const searchResults = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("de");
    if (needle.length < 2) {
      return [];
    }

    return (persons || [])
      .filter((person) => {
        if (!person.name) {
          return false;
        }
        const haystack = [person.name, person.firstName, person.lastName]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("de");
        return haystack.includes(needle);
      })
      .slice(0, 10);
  }, [persons, query]);

  /**
   * Centers a person tile in the currently visible part of the tree container.
   * Returns false if the person is not part of the rendered tree.
   */
  const centerOnPerson = useCallback((personId) => {
    const container = containerRef.current;
    if (!container) {
      return false;
    }

    const element = container.querySelector(
      `[data-person-id="${personId}"]`
    );
    const nodeElement = element && element.closest("g[id]");
    const treeElement = container.querySelector(".rd3t-g");

    if (!element || !nodeElement || !treeElement) {
      return false;
    }

    const nodePosition = parseTranslate(
      nodeElement.getAttribute("transform")
    );
    const currentView = parseTranslateAndScale(
      treeElement.getAttribute("transform")
    );

    if (!nodePosition || !currentView) {
      return false;
    }

    let localCenter = { x: 0, y: 0 };
    try {
      const bbox = element.getBBox();
      localCenter = {
        x: bbox.x + bbox.width / 2,
        y: bbox.y + bbox.height / 2,
      };
    } catch (error) {
      // Ignore and use the node origin as fallback.
    }

    const center = getVisibleCenter(container);
    const scale = Math.min(Math.max(currentView.scale, 0.8), 1.5);

    setView({
      zoom: scale,
      translate: {
        x: center.x - (nodePosition.x + localCenter.x) * scale,
        y: center.y - (nodePosition.y + localCenter.y) * scale,
      },
    });

    return true;
  }, []);

  const focusPerson = useCallback(
    (person) => {
      const id = String(person.id);

      if (centerOnPerson(id)) {
        pendingFocusRef.current = null;
        setPendingFocusId(null);
        return;
      }

      // The person is not part of the current tree: build the tree for this
      // person first and center on them once it has been rendered.
      pendingFocusRef.current = id;
      setPendingFocusId(id);
      if (onNodeClick) {
        onNodeClick(person.name, { id: person.id });
      }
    },
    [centerOnPerson, onNodeClick]
  );

  // Whenever a new hierarchy is built, reset the view so that its root is
  // centered in the visible area.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    if (pendingFocusRef.current === null) {
      const center = getVisibleCenter(container);
      setView({
        zoom: INITIAL_ZOOM,
        translate: { x: center.x, y: center.y },
      });
      setTreeKey((key) => key + 1);
    }

    const recenterRoot = () => {
      if (pendingFocusRef.current !== null) {
        return;
      }
      const center = getVisibleCenter(container);
      setView((current) => ({
        ...current,
        translate: { x: center.x, y: center.y },
      }));
    };

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(recenterRoot);
      resizeObserver.observe(container);
    } else {
      window.addEventListener("resize", recenterRoot);
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", recenterRoot);
      }
    };
  }, [treeData]);

  // Center on a person after the tree for them has been built.
  useLayoutEffect(() => {
    if (pendingFocusId === null) {
      return undefined;
    }

    let frame;
    let attempts = 0;

    const tryFocus = () => {
      if (centerOnPerson(pendingFocusId)) {
        pendingFocusRef.current = null;
        setPendingFocusId(null);
        return;
      }

      attempts += 1;
      if (attempts < 60) {
        frame = window.requestAnimationFrame(tryFocus);
        return;
      }

      pendingFocusRef.current = null;
      setPendingFocusId(null);

      const container = containerRef.current;
      if (container) {
        const center = getVisibleCenter(container);
        setView({
          zoom: INITIAL_ZOOM,
          translate: { x: center.x, y: center.y },
        });
        setTreeKey((key) => key + 1);
      }
    };

    tryFocus();
    return () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [pendingFocusId, treeData, centerOnPerson]);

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

  const handleQueryChange = (event) => {
    setQuery(event.target.value);
    setSearchOpen(true);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    if (searchInputRef.current) {
      searchInputRef.current.blur();
    }
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      closeSearch();
      return;
    }

    if (event.key === "Enter" && searchResults.length > 0) {
      event.preventDefault();
      focusPerson(searchResults[0]);
      setQuery("");
      closeSearch();
    }
  };

  const handleResultClick = (person) => {
    focusPerson(person);
    setQuery("");
    closeSearch();
  };

  return (
    <div
      id="graph"
      className="family-tree-container"
      ref={containerRef}
      style={height ? { height } : undefined}
    >
      <div className="family-tree-search">
        <div className="family-tree-search-field">
          <FontAwesomeIcon
            icon={faSearch}
            className="family-tree-search-icon"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={handleQueryChange}
            onFocus={() => setSearchOpen(true)}
            onBlur={() =>
              window.setTimeout(() => setSearchOpen(false), 150)
            }
            onKeyDown={handleSearchKeyDown}
            placeholder="Person suchen…"
            aria-label="Person suchen"
            autoComplete="off"
          />
        </div>

        {searchOpen && query.trim().length >= 2 && (
          <div className="family-tree-search-results" role="listbox">
            {searchResults.length === 0 ? (
              <div className="family-tree-search-empty">
                Keine Person gefunden
              </div>
            ) : (
              searchResults.map((person) => {
                const dateRange = getDateRange(person);
                return (
                  <button
                    key={person.id}
                    type="button"
                    role="option"
                    aria-selected="false"
                    className="family-tree-search-result"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleResultClick(person)}
                  >
                    <span className="family-tree-search-name">
                      {getDisplayName(person)}
                    </span>
                    {dateRange && (
                      <span className="family-tree-search-dates">
                        {dateRange}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {treeData.length > 0 && (
        <Tree
          key={treeKey}
          data={treeData}
          orientation="vertical"
          pathFunc="step"
          collapsible={false}
          nodeSize={{ x: 360, y: 190 }}
          separation={{ siblings: 1, nonSiblings: 1.4 }}
          translate={view.translate}
          zoom={view.zoom}
          scaleExtent={{ min: 0.02, max: 2 }}
          onNodeClick={handleNodeClick}
          renderCustomNodeElement={renderCustomNodeElement}
        />
      )}
    </div>
  );
}

export default FamilyDTree;
