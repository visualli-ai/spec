// Generated from visualli.ai design-system/components/src/container.ts — do not edit here.
/* Containers: the dashed hull around a group of ideas, and where its name goes.
   The name is a pill straddling the hull's boundary. Which point of the boundary depends on what's inside and around
   the container: the spot is chosen by scoring candidates along all four edges against the ideas, the connectors and
   the names already placed — deterministic, so every renderer (VisualMap, the spec SDK on a canvas, PDF export) puts
   it in the same place for the same file. Pure functions, no dependencies. World units (the map's coordinates). */

export type Pt = { x: number; y: number };
export type Box = { x0: number; y0: number; x1: number; y1: number };
export type Hull = Box & { radius: number };
export type LabelSide = 'bottom' | 'top' | 'left' | 'right';
export type LabelPlacement = { x: number; y: number; side: LabelSide; score: number };

/** The hull reaches this far beyond its ideas' centers, and rounds its corners this much. */
export const HULL = { padX: 150, padY: 125, radius: 48 };
/** Penalties: an idea or another name under the pill is never fine; a connector through it is bad; order breaks ties. */
const WEIGHT = { idea: 1000, label: 1000, connector: 60, preference: 1 };

/** Room kept between a member's outline and the hull, for ideas larger than the base size. */
export const HULL_CLEAR = { x: 50, y: 51 } as const;

/** The name pill (1x, world units = CSS px): the `note` face 26px bold (× the label scale), line-height 1.1, padding
 *  and border as the CSS draws them. It grows with the name up to `maxWidth` (padding and border included), then wraps
 *  to at most `maxLines` lines; an ellipsis only past that. Zooming grows the text with the label growth (up to
 *  `maxGrow`) but never the padding or border, and never re-wraps. `.vi-map__group-label`'s max-width equals
 *  `maxWidth` (the build checks it). */
export const PILL = {
  fontPx: 26, lineHeight: 1.1, padX: 22, padTop: 6, padBottom: 8, border: 1.5, maxWidth: 420, maxLines: 3, maxGrow: 1.3,
} as const;

/** The pill's fixed chrome (padding + border): width and height that don't scale with the text. */
export const PILL_CHROME = { w: 2 * PILL.padX + 2 * PILL.border, h: PILL.padTop + PILL.padBottom + 2 * PILL.border } as const;
export type PillSize = { lines: string[]; w: number; h: number };

/** Wraps a container's name into its pill at 1x. `measure(text, px)` is the width of `text` in the note face at `px`
 *  (an injected canvas measure, like wrapLines in idea.ts); `scale` is the label scale (1.15 in large type). Words wrap
 *  greedily inside `maxWidth`; a word wider than that gets its own line (and is clipped). Past `maxLines` the last
 *  line ends in an ellipsis. `w` is the widest line plus the chrome (at most `maxWidth`), `h` the lines plus the chrome. */
export function pillLayout(name: string, measure: (text: string, px: number) => number, scale = 1): PillSize {
  const px = PILL.fontPx * scale, room = PILL.maxWidth - PILL_CHROME.w, m = (s: string) => measure(s, px);
  const words = name.split(/\s+/).filter(Boolean);
  let lines: string[] = [], cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && m(next) > room) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  if (!lines.length) lines = [''];
  if (lines.length > PILL.maxLines) {
    // Past the limit: keep the first lines, and end the last one in an ellipsis that fits.
    let last = lines.slice(PILL.maxLines - 1).join(' ');
    while (last.length > 1 && m(last + '\u2026') > room) last = last.slice(0, -1);
    lines = [...lines.slice(0, PILL.maxLines - 1), last.replace(/\s+$/, '') + '\u2026'];
  }
  const widest = Math.max(...lines.map(m));
  return { lines, w: Math.min(PILL.maxWidth, widest + PILL_CHROME.w), h: lines.length * px * PILL.lineHeight + PILL_CHROME.h };
}

/** The pill as drawn at label growth `k` (1 to PILL.maxGrow): the text grows, the padding and border don't. */
export function pillScaled(p: { w: number; h: number }, k: number): { w: number; h: number } {
  return { w: (p.w - PILL_CHROME.w) * k + PILL_CHROME.w, h: (p.h - PILL_CHROME.h) * k + PILL_CHROME.h };
}

/** The hull around a group's ideas: `padX` / `padY` beyond their centres, or more for an idea that has grown to show
 *  its label (`rx` / `ry`, its half size: then its outline plus HULL_CLEAR). With the name's `pill` (its 1x size,
 *  from pillLayout) the hull is also widened, symmetrically about its centre, so that the pill at its largest drawn
 *  size (PILL.maxGrow) fits on the straight part of an edge: pill width + 2 × the corner radius. Hull and pill then
 *  never change while zooming. Without a pill the hull is as before. */
export function containerHull(members: ReadonlyArray<Pt & { rx?: number; ry?: number }>, pill?: { w: number; h: number } | null): Hull | null {
  if (!members.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const m of members) {
    const px = Math.max(HULL.padX, (m.rx ?? 0) + HULL_CLEAR.x), py = Math.max(HULL.padY, (m.ry ?? 0) + HULL_CLEAR.y);
    x0 = Math.min(x0, m.x - px); x1 = Math.max(x1, m.x + px); y0 = Math.min(y0, m.y - py); y1 = Math.max(y1, m.y + py);
  }
  if (pill) {
    const need = pillScaled(pill, PILL.maxGrow).w + 2 * HULL.radius, cx = (x0 + x1) / 2;
    if (x1 - x0 < need) { x0 = cx - need / 2; x1 = cx + need / 2; }
  }
  return { x0, x1, y0, y1, radius: HULL.radius };
}

/** Candidate spots for a w × h pill, in preference order: bottom center (the default look), top center, the thirds of
 *  bottom and top, then the sides. Spots keep the whole pill on the straight part of an edge, clear of the corners. */
export function labelCandidates(hull: Hull, w: number, h: number): { x: number; y: number; side: LabelSide }[] {
  const { x0, x1, y0, y1, radius } = hull;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const minX = x0 + radius + w / 2, maxX = x1 - radius - w / 2; // horizontal room on top / bottom
  const minY = y0 + radius + h / 2, maxY = y1 - radius - h / 2; // vertical room on the sides
  const along = (lo: number, hi: number, f: number) => (lo > hi ? (lo + hi) / 2 : lo + (hi - lo) * f);
  const out: { x: number; y: number; side: LabelSide }[] = [
    { x: cx, y: y1, side: 'bottom' }, { x: cx, y: y0, side: 'top' },
    { x: along(minX, maxX, 0.2), y: y1, side: 'bottom' }, { x: along(minX, maxX, 0.8), y: y1, side: 'bottom' },
    { x: along(minX, maxX, 0.2), y: y0, side: 'top' }, { x: along(minX, maxX, 0.8), y: y0, side: 'top' },
    { x: x1, y: cy, side: 'right' }, { x: x0, y: cy, side: 'left' },
    { x: x1, y: along(minY, maxY, 0.25), side: 'right' }, { x: x1, y: along(minY, maxY, 0.75), side: 'right' },
    { x: x0, y: along(minY, maxY, 0.25), side: 'left' }, { x: x0, y: along(minY, maxY, 0.75), side: 'left' },
  ];
  // The extremes of the top / bottom edges, for wide labels on narrow hulls.
  out.push({ x: along(minX, maxX, 0), y: y1, side: 'bottom' }, { x: along(minX, maxX, 1), y: y1, side: 'bottom' },
    { x: along(minX, maxX, 0), y: y0, side: 'top' }, { x: along(minX, maxX, 1), y: y0, side: 'top' });
  return out;
}

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** Where a container's name goes. `ideas`: the boxes of every idea on the layer (outermost ring included);
 *  `connectors`: points sampled along every connector; `labels`: the pills already placed on this layer.
 *  `gap` keeps a little air between the pill and what it avoids. */
export function placeContainerLabel(hull: Hull, size: { w: number; h: number }, obstacles: { ideas: Box[]; connectors?: Pt[][]; labels?: Box[] }, gap = 10): LabelPlacement {
  const { w, h } = size;
  let best: LabelPlacement | null = null;
  labelCandidates(hull, w, h).forEach((c, i) => {
    const box = { x0: c.x - w / 2 - gap, x1: c.x + w / 2 + gap, y0: c.y - h / 2 - gap, y1: c.y + h / 2 + gap };
    const area = w * h;
    let score = i * WEIGHT.preference;
    for (const b of obstacles.ideas) score += (overlap(box, b) / area) * WEIGHT.idea;
    for (const b of obstacles.labels || []) score += (overlap(box, b) / area) * WEIGHT.label;
    for (const line of obstacles.connectors || []) if (line.some((p) => p.x > box.x0 && p.x < box.x1 && p.y > box.y0 && p.y < box.y1)) score += WEIGHT.connector;
    if (!best || score < best.score) best = { x: c.x, y: c.y, side: c.side, score };
  });
  return best!;
}

/** Points along a connector, for `connectors`: the same cubic edgePath draws (control points two-thirds of the way
 *  from each end to the bowed midpoint `mid`, which edgePath returns). */
export function connectorSamples(a: Pt, mid: Pt, b: Pt, n = 16): Pt[] {
  const c1 = { x: a.x + (mid.x - a.x) * 0.66, y: a.y + (mid.y - a.y) * 0.66 }, c2 = { x: b.x + (mid.x - b.x) * 0.66, y: b.y + (mid.y - b.y) * 0.66 };
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n, u = 1 - t;
    return { x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y };
  });
}
