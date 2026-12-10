import React, { useCallback, useEffect, useState } from "react";
import "./App.css";
import JSONInput from "react-json-editor-ajrm";
import locale from "react-json-editor-ajrm/locale/en";
import Header from "./components/Header";
import FamilyTree from "./components/FamilyTree";
import FamilyEditor from "./components/editor/FamilyEditor";
import {
  deletePerson,
  downloadGraphJson,
} from "./lib/familyGraphMutations";
import FamilyGraphData from "./FamilyData.json";

const INITIAL_FOCUS_ID = 0;
const EDITOR_COLORS = { string: "#DAA520" };

function App() {
  const [familyGraph, setFamilyGraph] = useState(FamilyGraphData);
  const [focusPersonId, setFocusPersonId] = useState(String(INITIAL_FOCUS_ID));
  const [editorPersonId, setEditorPersonId] = useState(null);
  const [showRawEditor, setShowRawEditor] = useState(false);

  const handleFocusChange = useCallback((personId) => {
    setFocusPersonId(String(personId));
  }, []);

  const handleEditPerson = useCallback((personId) => {
    setEditorPersonId(String(personId));
  }, []);

  const handleChangeGraph = useCallback((nextGraph) => {
    setFamilyGraph(nextGraph);
  }, []);

  const handleDeletePerson = useCallback((personId) => {
    setFamilyGraph((currentGraph) => deletePerson(currentGraph, personId));
    setEditorPersonId((currentId) =>
      String(currentId) === String(personId) ? null : currentId
    );
  }, []);

  const handleJsonValueChange = useCallback((event) => {
    if (event.jsObject) {
      setFamilyGraph(event.jsObject);
    }
  }, []);

  const handleToggleRawEditor = useCallback(() => {
    setShowRawEditor((visible) => !visible);
  }, []);

  const handleEditFocusPerson = useCallback(() => {
    if (focusPersonId !== null) {
      setEditorPersonId(String(focusPersonId));
    }
  }, [focusPersonId]);

  const handleDownloadData = useCallback(() => {
    downloadGraphJson(familyGraph);
  }, [familyGraph]);

  // Keep focus and editor selection valid after graph changes.
  useEffect(() => {
    const persons = familyGraph.persons || [];
    const ids = new Set(persons.map((person) => String(person.id)));

    if (persons.length === 0) {
      setFocusPersonId(null);
      setEditorPersonId(null);
      return;
    }

    if (focusPersonId === null || !ids.has(String(focusPersonId))) {
      setFocusPersonId(String(persons[0].id));
    }

    if (editorPersonId !== null && !ids.has(String(editorPersonId))) {
      setEditorPersonId(null);
    }
  }, [familyGraph, focusPersonId, editorPersonId]);

  return (
    <div>
      <Header
        onShowDataClick={handleToggleRawEditor}
        onEditPerson={handleEditFocusPerson}
        onDownloadData={handleDownloadData}
      />

      {showRawEditor && (
        <JSONInput
          placeholder={familyGraph}
          theme="dark_vscode_tribute"
          locale={locale}
          colors={EDITOR_COLORS}
          height="300px"
          width="99vw"
          onChange={handleJsonValueChange}
        />
      )}

      <div className="app-main">
        <div className="app-tree">
          <div className="center-text fullscreen">
            <FamilyTree
              graph={familyGraph}
              focusPersonId={focusPersonId}
              onFocusChange={handleFocusChange}
              onEditPerson={handleEditPerson}
            />
          </div>
        </div>

        {editorPersonId && (
          <FamilyEditor
            graph={familyGraph}
            personId={editorPersonId}
            focusPersonId={focusPersonId}
            onChangeGraph={handleChangeGraph}
            onFocusPerson={handleFocusChange}
            onEditPerson={handleEditPerson}
            onDeletePerson={handleDeletePerson}
            onClose={() => setEditorPersonId(null)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
