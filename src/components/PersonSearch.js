import React, {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";
import { getDateRange, getDisplayName, matchesPerson } from "../lib/person";
import "./PersonSearch.css";

const MAX_RESULTS = 10;
const MIN_QUERY_LENGTH = 2;

function PersonSearch({ persons, onSelect }) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef(null);
  const blurTimeoutRef = useRef(null);
  const listboxId = useId();

  const results = useMemo(() => {
    if (query.trim().length < MIN_QUERY_LENGTH) {
      return [];
    }

    return (persons || [])
      .filter((person) => matchesPerson(person, query))
      .slice(0, MAX_RESULTS);
  }, [persons, query]);

  const clearBlurTimeout = useCallback(() => {
    if (blurTimeoutRef.current) {
      window.clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => clearBlurTimeout, [clearBlurTimeout]);

  const closeSearch = useCallback(() => {
    clearBlurTimeout();
    setIsOpen(false);
    setActiveIndex(-1);
    if (inputRef.current) {
      inputRef.current.blur();
    }
  }, [clearBlurTimeout]);

  const selectPerson = useCallback(
    (person) => {
      onSelect(person);
      setQuery("");
      closeSearch();
    },
    [closeSearch, onSelect]
  );

  const handleChange = useCallback((event) => {
    setQuery(event.target.value);
    setIsOpen(true);
    setActiveIndex(0);
  }, []);

  const handleFocus = useCallback(() => {
    setIsOpen(true);
  }, []);

  const handleBlur = useCallback(() => {
    clearBlurTimeout();
    blurTimeoutRef.current = window.setTimeout(() => {
      setIsOpen(false);
      setActiveIndex(-1);
    }, 150);
  }, [clearBlurTimeout]);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Escape") {
        closeSearch();
        return;
      }

      if (results.length === 0) {
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % results.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((index) =>
          index <= 0 ? results.length - 1 : index - 1
        );
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        selectPerson(results[activeIndex] || results[0]);
      }
    },
    [activeIndex, closeSearch, results, selectPerson]
  );

  const showResults = isOpen && query.trim().length >= MIN_QUERY_LENGTH;
  const activeOptionId =
    showResults && results.length > 0 && activeIndex >= 0
      ? `${listboxId}-option-${activeIndex}`
      : undefined;

  return (
    <div className="family-tree-search">
      <div className="family-tree-search-field">
        <FontAwesomeIcon
          icon={faSearch}
          className="family-tree-search-icon"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder="Person suchen…"
          aria-label="Person suchen"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showResults}
          aria-controls={showResults ? listboxId : undefined}
          aria-activedescendant={showResults ? activeOptionId : undefined}
        />
      </div>

      {showResults && (
        <div
          id={listboxId}
          className="family-tree-search-results"
          role="listbox"
          aria-label="Suchergebnisse"
        >
          {results.length === 0 ? (
            <div className="family-tree-search-empty" role="status">
              Keine Person gefunden
            </div>
          ) : (
            results.map((person, index) => {
              const dateRange = getDateRange(person);
              return (
                <button
                  key={person.id}
                  id={`${listboxId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  tabIndex={-1}
                  className="family-tree-search-result"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectPerson(person)}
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
  );
}

export default memo(PersonSearch);
