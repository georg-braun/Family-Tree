/**
 * Returns the center of the part of `container` that is currently visible in
 * the browser viewport, in coordinates relative to the container.
 */
export function getVisibleCenter(container) {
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

export function parseTranslate(transform) {
  const match = (transform || "").match(
    /translate\(\s*([-\d.eE]+)[,\s]+([-\d.eE]+)\s*\)/
  );

  return match
    ? { x: parseFloat(match[1]), y: parseFloat(match[2]) }
    : null;
}

export function parseTranslateAndScale(transform) {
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
