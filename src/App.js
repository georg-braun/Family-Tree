import React, { useCallback, useState } from "react";
import "./App.css";
import JSONInput from "react-json-editor-ajrm";
import locale from "react-json-editor-ajrm/locale/en";
import GraphToDTreeConverter from "graphtodtreeconverter";
import Header from "./components/Header";
import FamilyTree from "./components/FamilyTree";
import FamilyGraphData from "./FamilyData.json";

const INITIAL_ROOT_ID = 156;
const EDITOR_COLORS = { string: "#DAA520" };

function App() {
  const [familyRelations, setFamilyRelations] = useState(() =>
    GraphToDTreeConverter(FamilyGraphData, INITIAL_ROOT_ID)
  );
  const [showEditor, setShowEditor] = useState(false);

  const handlePersonSelect = useCallback((personId) => {
    setFamilyRelations(GraphToDTreeConverter(FamilyGraphData, personId));
  }, []);

  const handleJsonValueChange = useCallback((event) => {
    setFamilyRelations(event.jsObject);
  }, []);

  const handleToggleEditor = useCallback(() => {
    setShowEditor((visible) => !visible);
  }, []);

  return (
    <div>
      <Header onShowDataClick={handleToggleEditor} />

      {showEditor && (
        <JSONInput
          placeholder={familyRelations}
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
          data={familyRelations}
          persons={FamilyGraphData.persons}
          onPersonSelect={handlePersonSelect}
        />
      </div>
    </div>
  );
}

export default App;
