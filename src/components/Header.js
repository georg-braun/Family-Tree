import React, { memo } from "react";
import Navbar from "react-bootstrap/Navbar";
import Button from "react-bootstrap/Button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCode,
  faDownload,
  faPen,
  faTree,
} from "@fortawesome/free-solid-svg-icons";
import HelpDialog from "./HelpDialog";

function Header({ onShowDataClick, onEditPerson, onDownloadData }) {
  return (
    <Navbar expand="md" bg="dark">
      <Navbar.Brand>
        <span className="white-icon">
          <FontAwesomeIcon size="2x" icon={faTree} />{" "}
        </span>
        <span className="title">Familienstammbaum</span>
      </Navbar.Brand>

      <Navbar.Toggle
        aria-controls="basic-navbar-nav"
        className="navbar-dark"
      />

      <Navbar.Collapse id="basic-navbar-nav" className="justify-content-end">
        <Navbar.Text>
          <span className="white-icon">
            <HelpDialog />
            {onEditPerson && (
              <Button
                className="header-button"
                onClick={onEditPerson}
                aria-label="Person bearbeiten"
              >
                <FontAwesomeIcon size="1.5x" icon={faPen} />
              </Button>
            )}
            {onDownloadData && (
              <Button
                className="header-button"
                onClick={onDownloadData}
                aria-label="JSON herunterladen"
              >
                <FontAwesomeIcon size="1.5x" icon={faDownload} />
              </Button>
            )}
            <Button
              className="header-button"
              onClick={onShowDataClick}
              aria-label="Daten anzeigen"
            >
              <FontAwesomeIcon size="1.5x" icon={faCode} />
            </Button>
          </span>
        </Navbar.Text>
      </Navbar.Collapse>
    </Navbar>
  );
}

export default memo(Header);
