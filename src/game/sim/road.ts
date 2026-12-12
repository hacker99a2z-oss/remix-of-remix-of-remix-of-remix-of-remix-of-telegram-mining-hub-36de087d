import rows from './road-mask.json';
import clearingRows from './clearing-mask.json';
import { isBlocked, OBSTACLE_ROWS } from './obstacles';

// Native-pixel clearing interior joins the road only through the eastern fence gap.
const walkableRows = rows.map((spans, y) => {
  // Keep a solid strip at the two entrance rails: the swept projection must
  // not jump from the inside edge onto the original road beside the fence.
  const clearing = clearingRows[y] ?? [];
  const edge = clearing[0]?.[1];
  const rail = (y >= 1045 && y <= 1107) || (y >= 1149 && y <= 1217);
  const road = spans.map(([left, right]) =>
    rail && edge !== undefined && left !== undefined && left < edge + 8
      ? [edge + 8, right]
      : [left, right],
  );
  return [...road, ...carve(clearing, y)];
});

// Cuts the crate and the sign out of a row, pixel by pixel, leaving ordinary spans.
function carve(spans: number[][], y: number): number[][] {
  if (y < OBSTACLE_ROWS.first || y > OBSTACLE_ROWS.last) return spans;
  const out: number[][] = [];
  for (const [left, right] of spans) {
    if (left === undefined || right === undefined) continue;
    let start: number | null = null;
    for (let x = left; x <= right; x++) {
      const open = !isBlocked(x, y);
      if (open && start === null) start = x;
      if (!open && start !== null) { out.push([start, x - 1]); start = null; }
    }
    if (start !== null) out.push([start, right]);
  }
  return out;
}

type Point = { x: number; y: number };
// Native 941 × 1671 map pixels, traced from the dirt, not a centreline.
// The two northern cuts are at the waiting workers (y=541 and y=648).
export function isOnRoad(x: number, y: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  return walkableRows[Math.round(y)]?.some(([left, right]) =>
    left !== undefined && right !== undefined && x >= left - .5 && x <= right + .5,
  ) ?? false;
}

export function nearestRoadPoint(point: Point, localRadius?: number): Point {
  if (isOnRoad(point.x, point.y)) return point;
  let best = point;
  let distance = Infinity;
  const first = localRadius === undefined ? 0 : Math.max(0, Math.floor(point.y - localRadius));
  const last = localRadius === undefined ? walkableRows.length - 1 : Math.min(walkableRows.length - 1, Math.ceil(point.y + localRadius));
  for (let y = first; y <= last; y++) {
    for (const [left, right] of walkableRows[y] ?? []) {
      if (left === undefined || right === undefined) continue;
      const next = {
        x: Math.max(left - .499, Math.min(right + .499, point.x)),
        y: Math.max(y - .499, Math.min(y + .499, point.y)),
      };
      const d = (next.x - point.x) ** 2 + (next.y - point.y) ** 2;
      if (d < distance) { best = next; distance = d; }
    }
  }
  return best;
}

export function moveOnRoad(point: Point, dx: number, dy: number): Point {
  let next = isOnRoad(point.x, point.y) ? point : nearestRoadPoint(point);
  // Sub-pixel sweeps cannot skip a grass strip; projection slides at the edge.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / .75));
  for (let i = 0; i < steps; i++) {
    next = nearestRoadPoint({ x: next.x + dx / steps, y: next.y + dy / steps }, 2);
  }
  return next;
}