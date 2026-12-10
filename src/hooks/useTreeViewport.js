import { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  getVisibleCenter,
  parseTranslate,
  parseTranslateAndScale,
} from "../lib/treeView";

const INITIAL_ZOOM = 0.7;
const FOCUS_MIN_ZOOM = 0.8;
const FOCUS_MAX_ZOOM = 1.5;
const MAX_FOCUS_ATTEMPTS = 60;

/**
 * Keeps the family tree viewport centered and provides helpers to focus a
 * person tile. Whenever `treeData` changes, the view is reset and the new
 * hierarchy is centered in the visible area.
 */
export default function useTreeViewport(containerRef, treeData) {
  const pendingFocusRef = useRef(null);
  const [view, setView] = useState({
    zoom: INITIAL_ZOOM,
    translate: { x: 0, y: 0 },
  });
  const [treeKey, setTreeKey] = useState(0);
  const [pendingFocusId, setPendingFocusId] = useState(null);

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
    const scale = Math.min(
      Math.max(currentView.scale, FOCUS_MIN_ZOOM),
      FOCUS_MAX_ZOOM
    );

    setView({
      zoom: scale,
      translate: {
        x: center.x - (nodePosition.x + localCenter.x) * scale,
        y: center.y - (nodePosition.y + localCenter.y) * scale,
      },
    });

    return true;
  }, [containerRef]);

  /**
   * Marks a person to be centered once the tree has been rebuilt for them.
   */
  const focusAfterUpdate = useCallback((personId) => {
    pendingFocusRef.current = personId;
    setPendingFocusId(personId);
  }, []);

  // Center a new hierarchy as soon as its data has been rendered.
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
  }, [containerRef, treeData]);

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
      if (attempts < MAX_FOCUS_ATTEMPTS) {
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
  }, [pendingFocusId, treeData, centerOnPerson, containerRef]);

  return { view, treeKey, centerOnPerson, focusAfterUpdate };
}
