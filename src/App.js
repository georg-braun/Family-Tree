import React, { useCallback, useState } from "react";
import "./App.css";
import JSONInput from "react-json-editor-ajrm";
import locale from "react-json-editor-ajrm/locale/en";
import Header from "./components/Header";
import FamilyTree from "./components/FamilyTree";
import FamilyGraphData from "./FamilyData.json";

const INITIAL_FOCUS_ID = 0;
const EDITOR_COLORS = { string: "#DAA520" };

function App() {
  const [familyGraph, setFamilyGraph] = useState(FamilyGraphData);
  const [focusPersonId, setFocusPersonId] = useState(String(INITIAL_FOCUS_ID));
  const [showEditor, setShowEditor] = useState(false);

  const handleFocusChange = useCallback((personId) => {
    setFocusPersonId(String(personId));
  }, []);

  const handleJsonValueChange = useCallback((event) => {
    if (event.jsObject) {
      setFamilyGraph(event.jsObject);
    }
  }, []);

  const handleToggleEditor = useCallback(() => {
    setShowEditor((visible) => !visible);
  }, []);

  return (
    <div>
      <Header onShowDataClick={handleToggleEditor} />

      {showEditor && (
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

      <div className="center-text fullscreen">
        <FamilyTree
          graph={familyGraph}
          focusPersonId={focusPersonId}
          onFocusChange={handleFocusChange}
        />
      </div>
    </div>
  );
}

export default App;
