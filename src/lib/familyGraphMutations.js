const asId = (value) => String(value);

const toStoredId = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : value;
};

const getPersons = (graph) => (Array.isArray(graph && graph.persons) ? graph.persons : []);
const getConnections = (graph) =>
  Array.isArray(graph && graph.connections) ? graph.connections : [];

const nextPersonId = (persons) => {
  const maxId = persons.reduce((max, person) => {
    const id = Number(person.id);
    return Number.isFinite(id) ? Math.max(max, id) : max;
  }, -1);
  return maxId + 1;
};

const connectionHasPair = (connection, firstId, secondId) => {
  const partner1Id = asId(connection.partner1Id);
  const partner2Id = asId(connection.partner2Id);
  return (
    (partner1Id === firstId && partner2Id === secondId) ||
    (partner1Id === secondId && partner2Id === firstId)
  );
};

export function getPartnerId(connection, personId) {
  const id = asId(personId);
  if (asId(connection.partner1Id) === id) {
    return asId(connection.partner2Id);
  }
  if (asId(connection.partner2Id) === id) {
    return asId(connection.partner1Id);
  }
  return null;
}

export function getConnectionsForPerson(graph, personId) {
  const id = asId(personId);
  return getConnections(graph)
    .map((connection, index) => ({ connection, index }))
    .filter(
      ({ connection }) =>
        asId(connection.partner1Id) === id ||
        asId(connection.partner2Id) === id
    );
}

/**
 * Returns true when `ancestorId` occurs in the parent chain of `personId`.
 */
export function isAncestor(graph, ancestorId, personId) {
  const ancestorKey = asId(ancestorId);
  const parentUnionByChild = new Map();

  getConnections(graph).forEach((connection) => {
    (connection.childrenIds || []).forEach((childId) => {
      const childKey = asId(childId);
      if (!parentUnionByChild.has(childKey)) {
        parentUnionByChild.set(childKey, connection);
      }
    });
  });

  const visited = new Set();
  const stack = [asId(personId)];

  while (stack.length > 0) {
    const current = stack.pop();

    if (current === ancestorKey) {
      return true;
    }
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);

    const parentUnion = parentUnionByChild.get(current);
    if (parentUnion) {
      stack.push(
        asId(parentUnion.partner1Id),
        asId(parentUnion.partner2Id)
      );
    }
  }

  return false;
}

export function addPerson(graph, data) {
  const persons = getPersons(graph);
  const personId = nextPersonId(persons);
  const person = {
    id: personId,
    name: data.name || "",
    gender: data.gender || "unknown",
  };

  ["firstName", "lastName", "birthDate", "deathDate"].forEach((key) => {
    if (data[key]) {
      person[key] = data[key];
    }
  });

  return {
    graph: { ...graph, persons: [...persons, person] },
    personId,
  };
}

export function updatePerson(graph, personId, patch) {
  const id = asId(personId);

  return {
    ...graph,
    persons: getPersons(graph).map((person) => {
      if (asId(person.id) !== id) {
        return person;
      }

      const next = { ...person, ...patch, id: person.id };
      ["firstName", "lastName", "birthDate", "deathDate"].forEach((key) => {
        if (next[key] === undefined || next[key] === null || next[key] === "") {
          delete next[key];
        }
      });
      return next;
    }),
  };
}

export function deletePerson(graph, personId) {
  const id = asId(personId);
  const persons = getPersons(graph).filter((person) => asId(person.id) !== id);
  const connections = getConnections(graph)
    .filter(
      (connection) =>
        asId(connection.partner1Id) !== id &&
        asId(connection.partner2Id) !== id
    )
    .map((connection) => ({
      ...connection,
      childrenIds: (connection.childrenIds || []).filter(
        (childId) => asId(childId) !== id
      ),
    }));

  return { ...graph, persons, connections };
}

export function addPartnership(graph, personId, partnerId) {
  const firstId = asId(personId);
  const secondId = asId(partnerId);

  if (!firstId || !secondId || firstId === secondId) {
    return graph;
  }

  const persons = getPersons(graph);
  const personExists = persons.some((person) => asId(person.id) === firstId);
  const partnerExists = persons.some((person) => asId(person.id) === secondId);

  if (!personExists || !partnerExists) {
    return graph;
  }

  const connections = getConnections(graph);
  if (connections.some((connection) => connectionHasPair(connection, firstId, secondId))) {
    return graph;
  }

  return {
    ...graph,
    connections: [
      ...connections,
      {
        partner1Id: toStoredId(personId),
        partner2Id: toStoredId(partnerId),
        childrenIds: [],
      },
    ],
  };
}

export function changePartner(graph, connectionIndex, personId, newPartnerId) {
  const personKey = asId(personId);
  const newPartnerKey = asId(newPartnerId);
  const connections = getConnections(graph);
  const connection = connections[connectionIndex];

  if (!connection || personKey === newPartnerKey) {
    return graph;
  }

  if (!getPersons(graph).some((person) => asId(person.id) === newPartnerKey)) {
    return graph;
  }

  if (
    connections.some(
      (current, index) =>
        index !== connectionIndex &&
        connectionHasPair(current, personKey, newPartnerKey)
    )
  ) {
    return graph;
  }

  const isPartner1 = asId(connection.partner1Id) === personKey;
  const isPartner2 = asId(connection.partner2Id) === personKey;

  if (!isPartner1 && !isPartner2) {
    return graph;
  }

  const nextConnection = {
    ...connection,
    partner1Id: isPartner1
      ? toStoredId(newPartnerId)
      : connection.partner1Id,
    partner2Id: isPartner2
      ? toStoredId(newPartnerId)
      : connection.partner2Id,
  };

  return {
    ...graph,
    connections: connections.map((current, index) =>
      index === connectionIndex ? nextConnection : current
    ),
  };
}

export function removePartnership(graph, connectionIndex) {
  return {
    ...graph,
    connections: getConnections(graph).filter(
      (connection, index) => index !== connectionIndex
    ),
  };
}

export function addChild(graph, connectionIndex, childId) {
  const childKey = asId(childId);
  const connections = getConnections(graph);
  const target = connections[connectionIndex];

  if (!target) {
    return graph;
  }

  if (!getPersons(graph).some((person) => asId(person.id) === childKey)) {
    return graph;
  }

  if (
    asId(target.partner1Id) === childKey ||
    asId(target.partner2Id) === childKey
  ) {
    return graph;
  }

  // Adding an ancestor as a child would create a cycle.
  if (
    isAncestor(graph, childKey, target.partner1Id) ||
    isAncestor(graph, childKey, target.partner2Id)
  ) {
    return graph;
  }

  return {
    ...graph,
    connections: connections.map((connection, index) => {
      const childrenIds = (connection.childrenIds || []).filter(
        (currentChildId) => asId(currentChildId) !== childKey
      );

      if (index === connectionIndex) {
        childrenIds.push(toStoredId(childId));
      }

      return { ...connection, childrenIds };
    }),
  };
}

export function removeChild(graph, connectionIndex, childId) {
  const childKey = asId(childId);

  return {
    ...graph,
    connections: getConnections(graph).map((connection, index) => {
      if (index !== connectionIndex) {
        return connection;
      }

      return {
        ...connection,
        childrenIds: (connection.childrenIds || []).filter(
          (currentChildId) => asId(currentChildId) !== childKey
        ),
      };
    }),
  };
}

export function createPersonAndAddAsPartner(graph, personId, personData) {
  const { graph: withPerson, personId: newPersonId } = addPerson(
    graph,
    personData
  );

  return {
    graph: addPartnership(withPerson, personId, newPersonId),
    personId: newPersonId,
  };
}

export function createPersonAndAddAsChild(graph, connectionIndex, personData) {
  const { graph: withPerson, personId: newPersonId } = addPerson(
    graph,
    personData
  );

  return {
    graph: addChild(withPerson, connectionIndex, newPersonId),
    personId: newPersonId,
  };
}

export function validateGraph(graph) {
  const errors = [];
  const warnings = [];
  const persons = getPersons(graph);
  const connections = getConnections(graph);
  const personIds = new Set();

  persons.forEach((person) => {
    const id = asId(person.id);
    if (personIds.has(id)) {
      errors.push(`Doppelte Personen-ID: ${person.id}`);
    }
    personIds.add(id);

    if (!String(person.name || "").trim()) {
      warnings.push(`Person ${person.id} hat keinen Namen.`);
    }
  });

  const pairs = new Set();
  const childParentUnions = new Map();

  connections.forEach((connection, index) => {
    const partner1Id = asId(connection.partner1Id);
    const partner2Id = asId(connection.partner2Id);
    const label = `Partnerschaft ${index + 1}`;

    if (!personIds.has(partner1Id) || !personIds.has(partner2Id)) {
      errors.push(`${label} verweist auf eine unbekannte Person.`);
    }

    if (partner1Id === partner2Id) {
      errors.push(`${label} hat identische Partner.`);
    }

    const pairKey = [partner1Id, partner2Id].sort().join("|");
    if (pairs.has(pairKey)) {
      errors.push(`Doppelte Partnerschaft: ${pairKey}`);
    }
    pairs.add(pairKey);

    (connection.childrenIds || []).forEach((childId) => {
      const childKey = asId(childId);

      if (!personIds.has(childKey)) {
        errors.push(`${label} verweist auf ein unbekanntes Kind.`);
      }

      if (childKey === partner1Id || childKey === partner2Id) {
        errors.push(`Kind ${childId} ist gleichzeitig Partner in ${label}.`);
      }

      if (childParentUnions.has(childKey)) {
        errors.push(`Person ${childId} ist Kind in mehreren Partnerschaften.`);
      }
      childParentUnions.set(childKey, index);
    });
  });

  // Detect cycles in the parent chain. Shared ancestors (pedigree collapse)
  // are allowed; only a node that occurs twice on the same path is a cycle.
  persons.forEach((person) => {
    const visited = new Set();
    const stack = [
      { id: asId(person.id), path: new Set([asId(person.id)]) },
    ];
    let cycleFound = false;

    while (stack.length > 0 && !cycleFound) {
      const { id, path } = stack.pop();
      if (visited.has(id)) {
        continue;
      }
      visited.add(id);

      const unionIndex = childParentUnions.get(id);
      if (unionIndex === undefined) {
        continue;
      }

      const union = connections[unionIndex];
      if (!union) {
        continue;
      }

      const parentIds = [union.partner1Id, union.partner2Id];
      for (const parentId of parentIds) {
        const parentKey = asId(parentId);
        if (path.has(parentKey)) {
          cycleFound = true;
          break;
        }
        const nextPath = new Set(path);
        nextPath.add(parentKey);
        stack.push({ id: parentKey, path: nextPath });
      }
    }

    if (cycleFound) {
      errors.push(`Zyklus in den Elternbeziehungen bei Person ${person.id}.`);
    }
  });

  return {
    errors: [...new Set(errors)],
    warnings: [...new Set(warnings)],
  };
}

export function serializeGraph(graph) {
  return JSON.stringify(
    {
      persons: getPersons(graph).map((person) => ({ ...person })),
      connections: getConnections(graph).map((connection) => ({
        partner1Id: connection.partner1Id,
        partner2Id: connection.partner2Id,
        childrenIds: connection.childrenIds || [],
      })),
    },
    null,
    2
  );
}

export function downloadGraphJson(graph) {
  const blob = new Blob([serializeGraph(graph)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `FamilyData-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
