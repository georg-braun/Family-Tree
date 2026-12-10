import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { getVisibleArea, getVisibleCenter } from "../lib/treeView";

const MIN_SCALE = 0.2;
const MAX_SCALE = 2;
const DEFAULT_SCALE = 0.7;
const FOCUS_MIN_SCALE = 0.8;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const isOverlayTarget = (target) =>
  target instanceof Element &&
  Boolean(target.closest(".family-tree-search, .family-tree-controls"));

export default function useTreeViewport(containerRef, focusPersonId, bounds) {
  const [view, setView] = useState({
    x: 0,
    y: 0,
    scale: DEFAULT_SCALE,
  });
  const dragRef = useRef(null);

  const centerFocus = useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const area = getVisibleArea(container);
    const spaceAbove = bounds ? Math.abs(Math.min(0, bounds.minY)) : 0;
    const spaceBelow = bounds ? Math.max(0, bounds.maxY) : 0;

    let verticalRatio = 0.5;
    if (spaceAbove === 0 && spaceBelow > 0) {
      verticalRatio = 0.35;
    } else if (spaceBelow === 0 && spaceAbove > 0) {
      verticalRatio = 0.65;
    }

    setView({
      x: area.centerX,
      y: area.centerY - (0.5 - verticalRatio) * area.height,
      scale: DEFAULT_SCALE,
    });
  }, [containerRef, bounds]);

  // A new focus person is always centered in the visible area.
  useLayoutEffect(() => {
    centerFocus();
  }, [focusPersonId, centerFocus]);

  // Recenter when the available tree area changes, e.g. when the editor opens.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(() => centerFocus());
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [containerRef, centerFocus]);

  // Wheel zoom around the pointer position.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    const handleWheel = (event) => {
      if (isOverlayTarget(event.target)) {
        return;
      }

      event.preventDefault();
      const rect = container.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;

      setView((current) => {
        const factor = event.deltaY < 0 ? 1.1 : 0.9;
        const scale = clamp(current.scale * factor, MIN_SCALE, MAX_SCALE);
        const ratio = scale / current.scale;

        return {
          scale,
          x: pointerX - (pointerX - current.x) * ratio,
          y: pointerY - (pointerY - current.y) * ratio,
        };
      });
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [containerRef]);

  const centerOnPoint = useCallback(
    (point) => {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      const center = getVisibleCenter(container);
      setView((current) => {
        const scale = Math.max(current.scale, FOCUS_MIN_SCALE);
        return {
          scale,
          x: center.x - point.x * scale,
          y: center.y - point.y * scale,
        };
      });
    },
    [containerRef]
  );

  const zoomBy = useCallback(
    (factor) => {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      const center = getVisibleCenter(container);
      setView((current) => {
        const scale = clamp(current.scale * factor, MIN_SCALE, MAX_SCALE);
        const ratio = scale / current.scale;

        return {
          scale,
          x: center.x - (center.x - current.x) * ratio,
          y: center.y - (center.y - current.y) * ratio,
        };
      });
    },
    [containerRef]
  );

  const zoomIn = useCallback(() => zoomBy(1.2), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / 1.2), [zoomBy]);

  const handlePointerDown = useCallback(
    (event) => {
      if (event.button !== 0 || isOverlayTarget(event.target)) {
        return;
      }

      if (
        event.target instanceof Element &&
        event.target.closest("[data-person-id], .family-tree-union")
      ) {
        return;
      }

      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        originX: view.x,
        originY: view.y,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [view.x, view.y]
  );

  const handlePointerMove = useCallback((event) => {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }

    setView((current) => ({
      ...current,
      x: drag.originX + (event.clientX - drag.startX),
      y: drag.originY + (event.clientY - drag.startY),
    }));
  }, []);

  const handlePointerUp = useCallback((event) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  return {
    view,
    centerOnPoint,
    zoomIn,
    zoomOut,
    resetView: centerFocus,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
    },
  };
}
