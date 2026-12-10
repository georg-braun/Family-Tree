import { getPersonDetails } from "./person";

const asId = (value) => String(value);

/**
 * Builds lookup structures for the family graph. Persons and connections are
 * referenced by id and may contain gaps.
 */
export function buildFamilyIndex(graph) {
  const persons = Array.isArray(graph && graph.persons) ? graph.persons : [];
  const connections = Array.isArray(graph && graph.connections)
    ? graph.connections
    : [];
  const personsById = new Map();
  const unionsByPerson = new Map();
  const parentUnionByChild = new Map();

  persons.forEach((person) => {
    personsById.set(asId(person.id), person);
  });

  connections.forEach((connection, index) => {
    const partner1Id = asId(connection.partner1Id);
    const partner2Id = asId(connection.partner2Id);

    if (partner1Id === partner2Id) {
      return;
    }

    const union = {
      key: `union-${index}`,
      index,
      partner1Id,
      partner2Id,
      childrenIds: (connection.childrenIds || []).map(asId),
    };

    [partner1Id, partner2Id].forEach((personId) => {
      if (!personsById.has(personId)) {
        return;
      }
      if (!unionsByPerson.has(personId)) {
        unionsByPerson.set(personId, []);
      }
      unionsByPerson.get(personId).push(union);
    });

    union.childrenIds.forEach((childId) => {
      if (personsById.has(childId) && !parentUnionByChild.has(childId)) {
        parentUnionByChild.set(childId, union);
      }
    });
  });

  return { personsById, unionsByPerson, parentUnionByChild };
}

function buildAncestorUnion(union, childId, index, path) {
  const parentIds = [union.partner1Id, union.partner2Id].filter(
    (parentId) => parentId !== childId
  );

  const parents = parentIds
    .map((parentId) => buildAncestorPerson(parentId, index, path))
    .filter(Boolean);

  if (parents.length === 0) {
    return null;
  }

  return {
    type: "union",
    key: `ancestor-${union.key}`,
    kind: "ancestor",
    unionKey: union.key,
    children: parents,
  };
}

function buildAncestorPerson(personId, index, path) {
  if (path.has(personId)) {
    return null;
  }

  const person = index.personsById.get(personId);
  if (!person) {
    return null;
  }

  const nextPath = new Set(path);
  nextPath.add(personId);

  const parentUnion = index.parentUnionByChild.get(personId);

  return {
    type: "person",
    key: `ancestor-person-${personId}`,
    id: personId,
    person: getPersonDetails(person),
    parentUnion: parentUnion
      ? buildAncestorUnion(parentUnion, personId, index, nextPath)
      : null,
    unions: [],
  };
}

function buildDescendantUnion(union, personId, index, path) {
  const partnerId =
    union.partner1Id === personId ? union.partner2Id : union.partner1Id;
  const partner = index.personsById.get(partnerId);

  const children = union.childrenIds
    .filter((childId) => childId !== personId)
    .map((childId) => buildDescendantPerson(childId, index, path))
    .filter(Boolean);

  return {
    type: "union",
    key: `descendant-${union.key}`,
    kind: "descendant",
    unionKey: union.key,
    partner: partner ? getPersonDetails(partner) : null,
    children,
  };
}

function buildDescendantPerson(personId, index, path) {
  if (path.has(personId)) {
    return null;
  }

  const person = index.personsById.get(personId);
  if (!person) {
    return null;
  }

  const nextPath = new Set(path);
  nextPath.add(personId);

  const unions = index.unionsByPerson.get(personId) || [];

  return {
    type: "person",
    key: `descendant-person-${personId}`,
    id: personId,
    person: getPersonDetails(person),
    parentUnion: null,
    unions: unions
      .map((union) => buildDescendantUnion(union, personId, index, nextPath))
      .filter((union) => union.partner || union.children.length > 0),
  };
}

/**
 * Builds the render model around a focus person.
 *
 * - `parentUnion` contains the ancestor side (parents, grandparents, ...).
 * - `unions` contains the descendant side (partners and children).
 * - Multiple partnerships per person are supported.
 */
export function buildRenderModel(graph, focusPersonId) {
  const index = buildFamilyIndex(graph);
  const focusId = asId(focusPersonId);
  const focusPerson = index.personsById.get(focusId);

  if (!focusPerson) {
    return null;
  }

  const path = new Set([focusId]);
  const parentUnion = index.parentUnionByChild.get(focusId);
  const ancestorUnion = parentUnion
    ? buildAncestorUnion(parentUnion, focusId, index, path)
    : null;

  const siblings =
    parentUnion && ancestorUnion
      ? parentUnion.childrenIds
          .filter((childId) => childId !== focusId)
          .map((childId) => index.personsById.get(childId))
          .filter(Boolean)
          .map(getPersonDetails)
      : [];

  return {
    focusId,
    focus: {
      type: "person",
      key: `focus-person-${focusId}`,
      id: focusId,
      person: getPersonDetails(focusPerson),
      parentUnion: ancestorUnion,
      unions: (index.unionsByPerson.get(focusId) || [])
        .map((union) => buildDescendantUnion(union, focusId, index, path))
        .filter((union) => union.partner || union.children.length > 0),
    },
    siblings,
    personsById: index.personsById,
  };
}
