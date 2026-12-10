/**
 * Returns the part of `container` that is currently visible in the browser
 * viewport, in coordinates relative to the container.
 */
export function getVisibleArea(container) {
  const rect = container.getBoundingClientRect();
  const top = Math.max(rect.top, 0);
  const bottom = Math.min(rect.bottom, window.innerHeight);
  const left = Math.max(rect.left, 0);
  const right = Math.min(rect.right, window.innerWidth);

  const hasVisibleArea = bottom > top && right > left;

  return {
    centerX: hasVisibleArea ? (left + right) / 2 - rect.left : rect.width / 2,
    centerY: hasVisibleArea ? (top + bottom) / 2 - rect.top : rect.height / 2,
    width: hasVisibleArea ? right - left : rect.width,
    height: hasVisibleArea ? bottom - top : rect.height,
  };
}

export function getVisibleCenter(container) {
  const area = getVisibleArea(container);
  return { x: area.centerX, y: area.centerY };
}
