// ─── Containers ──────────────────────────────────────────────────────────────
//
// The design system's containers (geometry/container.ts, copied verbatim into
// @visualli/core): a dashed hull around the member ideas (HULL.padX / HULL.padY
// beyond their centres, more for large ideas: HULL_CLEAR) with HULL.radius corners, and the group's name as a pill straddling
// the hull's edge. Where the pill goes is the design system's placeContainerLabel:
// candidate spots along all four edges, scored against every idea on the layer
// (with its outermost ring), every connector curve and the names placed before
// it. The pill's look comes from .vi-map__group-label in css/spec.css
// (CANVAS_STYLE.group). Hull and pill are painted by the two container layers.

import {
  CANVAS_STYLE,
  RINGS,
  connectorGeometry,
  connectorSamples,
  containerHull,
  labelGrowth,
  nodeRadii,
  PILL as PILL_RULE,
  PILL_CHROME,
  pillLayout,
  pillScaled,
  placeContainerLabel,
  ringsFor,
  type FlatNode,
  type Hull,
  type LabelBox,
  type LabelSide,
} from '@visualli/core';
import type { Design } from './design';

const PILL = CANVAS_STYLE.group;

export interface ContainerInput { id: string; label?: string; nodeIds: string[] }
export interface ConnectionInput { from: string; to: string }

/** A name's pill: `lines` are its wrapped lines (at most PILL.maxLines; a word wider than a line is split across lines, the
 *  last line ends in an ellipsis when the name was cut), `text` the text they show (a space where a line broke at one, no
 *  space where a word was split); `w` × `h` is the size at the label growth it was measured at. */
export interface PlacedPill { text: string; lines: string[]; x: number; y: number; side: LabelSide; w: number; h: number }
export interface PlacedContainer { id: string; hull: Hull; pill: PlacedPill | null }

/** The pill's font at `px`: the note face (the UI face in readable type, via Design.fontNote). */
export const pillFont = (d: Design, px: number): string => `${PILL.labelWeight} ${px}px ${d.fontNote}`;


let measureCtx: CanvasRenderingContext2D | null = null;
function measurer(): CanvasRenderingContext2D | null {
  if (!measureCtx && typeof document !== 'undefined') measureCtx = document.createElement('canvas').getContext('2d');
  return measureCtx;
}

/** Readable type spaces the letters out (css/spec.css: letter-spacing on .vi-map__group-label), in em of the text size. */
const pillSpacing = (d: Design): number => (d.comfort.readableType ? PILL.readableLetterSpacing : 0);
/** The characters letter-spacing is added to: every one but combining marks, joiners and variation selectors. */
const spaced = (t: string): number => Array.from(t).filter((ch) => !(/\p{M}/u.test(ch) || ch === '\u200d' || ch === '\ufe0f')).length;

/** Asks for the face the pill is drawn in (once): a canvas measures and draws a fallback until a web face is in, and only
 *  an explicit request loads the bold weight the pill uses. When it arrives `loadingdone` makes every layout run again
 *  (design/runtime useFontsEpoch), so names are measured in the face they end up drawn in. */
const askedFaces = new Set<string>();
function requestFace(d: Design): void {
  if (typeof document === 'undefined') return;
  const font = pillFont(d, PILL.labelSize * d.labelScale);
  if (askedFaces.has(font)) return;
  askedFaces.add(font);
  (document as Document & { fonts?: { load?: (f: string) => Promise<unknown> } }).fonts?.load?.(font)?.catch?.(() => undefined);
}

/** The text a pill's lines show: lines joined by the space they broke at, and by nothing where a long word was split. The
 *  lines are exact slices of the name (whitespace collapsed), so the character after each line says which it was. */
export function pillText(name: string, lines: ReadonlyArray<string>): string {
  const src = name.split(/\s+/).filter(Boolean).join(' ');
  let out = '', pos = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    out += line;
    if (i === lines.length - 1) break;
    pos += line.length;
    if (src[pos] === ' ') { out += ' '; pos += 1; }
  }
  return out;
}

/**
 * The pill's box in world units for `text`, with the text grown by `k`: the design system's pillLayout (it grows with the
 * name up to 420px, then wraps to at most 3 lines - a word wider than a line is split across lines, so every line fits -
 * an ellipsis only past that) measured with the real face, then
 * pillScaled (the text grows with k, the padding and border don't). The lines are decided at 1x and never change with k.
 */
export function measurePill(text: string, d: Design, k: number, c: CanvasRenderingContext2D | null = measurer()): PlacedPill {
  requestFace(d);
  // Exactly what drawPill draws: the same font string and size, and readable type's letter-spacing added to every
  // character (the canvas measures without it, as the design system's own measure does).
  const spacing = pillSpacing(d);
  const measure = (t: string, px: number): number => {
    let w = t.length * px * 0.5;
    if (c) { c.font = pillFont(d, px); w = c.measureText(t).width; }
    return w + spaced(t) * spacing * px;
  };
  const p = pillLayout(text, measure, d.labelScale);
  const size = k === 1 ? p : pillScaled(p, k);
  return { text: pillText(text, p.lines), lines: p.lines, x: 0, y: 0, side: 'bottom', w: size.w, h: size.h };
}

/** The containers with each name's pill at 1x (`{ w, h }`), as core's fit wants them (FitContainer): the hull widens for the
 *  pill and the framing leaves room for it, so the fit agrees with the hulls layoutContainers draws. */
export function withPills<T extends ContainerInput>(containers: ReadonlyArray<T>, d: Design): Array<T & { pill: { w: number; h: number } | null }> {
  return containers.map((c) => {
    if (!c.label) return { ...c, pill: null };
    const p = measurePill(c.label, d, 1);
    return { ...c, pill: { w: p.w, h: p.h } };
  });
}

/** The box an idea occupies, its outermost ring included (what a container name must not cover). */
function ideaBox(n: FlatNode): LabelBox {
  const { rx, ry } = nodeRadii(n);
  const rings = ringsFor(n.branchCount);
  const s = rings.length ? RINGS[rings.length - 1]!.scale : 1;
  return { x0: n.x - rx * s, x1: n.x + rx * s, y0: n.y - ry * s, y1: n.y + ry * s };
}

/**
 * Hulls and name positions for a layer's containers, in file order (each name
 * avoids the ones placed before it). Placement uses the names' size at 100%
 * (k = 1), so they don't hop while zooming; they follow ideas that are dragged.
 */
export function layoutContainers(
  containers: ReadonlyArray<ContainerInput>,
  nodes: ReadonlyMap<string, FlatNode>,
  connections: ReadonlyArray<ConnectionInput>,
  d: Design,
): PlacedContainer[] {
  if (containers.length === 0) return [];
  const ideas: LabelBox[] = [];
  for (const n of nodes.values()) ideas.push(ideaBox(n));
  const lines = connections.flatMap((c) => {
    const a = nodes.get(c.from), b = nodes.get(c.to);
    if (!a || !b) return [];
    const g = connectorGeometry(a, b, d.metrics.edgeGap);
    return [connectorSamples(g.a, g.mid, g.b)];
  });
  const placed: LabelBox[] = [];
  const out: PlacedContainer[] = [];
  for (const c of containers) {
    const members = c.nodeIds.map((id) => nodes.get(id)).filter((n): n is FlatNode => !!n);
    // The name first: its size at 1x widens the hull so the pill stays inside it (containerHull).
    const size = c.label ? measurePill(c.label, d, 1) : null;
    const hull = containerHull(members.map((n) => ({ x: n.x, y: n.y, ...nodeRadii(n) })), size);
    if (!hull) continue;
    let pill: PlacedPill | null = null;
    if (size) {
      // Placed at the pill's largest drawn size (PILL.maxGrow) - the size the hull was widened for and the fit leaves room
      // for - so at any zoom the pill sits on the straight part of its edge and clear of what it was placed clear of,
      // and it never hops while zooming. It is drawn from its centre at the size the zoom gives (drawPill).
      const big = pillScaled(size, PILL_RULE.maxGrow);
      const at = placeContainerLabel(hull, big, { ideas, connectors: lines, labels: placed });
      pill = { ...size, x: at.x, y: at.y, side: at.side };
      placed.push({ x0: at.x - big.w / 2, x1: at.x + big.w / 2, y0: at.y - big.h / 2, y1: at.y + big.h / 2 });
    }
    out.push({ id: c.id, hull, pill });
  }
  return out;
}

/** The dashed hull (beneath connectors and ideas). */
export function drawHull(c: CanvasRenderingContext2D, h: Hull, d: Design): void {
  c.save();
  c.strokeStyle = d.tokens['line-strong']!;
  c.lineWidth = PILL.strokeWidth;
  c.setLineDash([...PILL.dash]);
  c.beginPath();
  c.roundRect(h.x0, h.y0, h.x1 - h.x0, h.y1 - h.y0, h.radius);
  c.stroke();
  c.restore();
}

/**
 * The name pill (above connectors and ideas), its text growing like idea labels when zoomed out (labelGrowth). `p` is
 * the pill at 1x (layoutContainers): its lines stay as they were wrapped (one fillText per line, never wrapped again),
 * and only the text scales (pillScaled: the padding and border don't).
 *
 * The pill is as wide as its widest line really is at the size drawn: a browser that rounds glyph advances makes text at
 * this size a little wider than k x the text at 1x, so the width is measured here, with the font and letter-spacing the
 * text is drawn with, and rounded up (never clipping a last glyph).
 */
export function drawPill(c: CanvasRenderingContext2D, p: PlacedPill, d: Design, zoom: number): void {
  const k = labelGrowth(zoom).idea;
  const scaled = k === 1 ? p : pillScaled(p, k);
  const px = PILL.labelSize * d.labelScale * k, lh = px * PILL.labelLineHeight;
  const contrast = d.theme.startsWith('contrast');
  const bw = contrast ? PILL.contrastLabelBorderWidth : PILL.labelBorderWidth;
  c.save();
  c.font = pillFont(d, px);
  if ('letterSpacing' in c) (c as unknown as { letterSpacing: string }).letterSpacing = `${(pillSpacing(d) * px).toFixed(3)}px`;
  let widest = 0;
  for (const line of p.lines) widest = Math.max(widest, c.measureText(line).width);
  const w = Math.ceil(Math.max(scaled.w, widest + PILL_CHROME.w)), h = scaled.h;
  c.beginPath();
  // One line is a full pill; a name that wraps keeps the rounded ends (the CSS radius-pill) at half its height.
  c.roundRect(p.x - w / 2 + bw / 2, p.y - h / 2 + bw / 2, w - bw, h - bw, (h - bw) / 2);
  c.fillStyle = d.tokens[PILL.labelFill]!;
  c.fill();
  c.lineWidth = bw;
  c.strokeStyle = d.tokens[contrast ? PILL.contrastLabelBorder : PILL.labelBorder]!;
  c.stroke();
  c.fillStyle = d.tokens[PILL.labelInk]!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // Each line is centred in its own row: the first row starts below the border and the top padding (the padding is
  // uneven, top < bottom, which for one line is the same nudge as before).
  const top = p.y - h / 2 + PILL.labelBorderWidth + PILL.labelPadding.top;
  for (let i = 0; i < p.lines.length; i++) c.fillText(p.lines[i]!, p.x, top + (i + 0.5) * lh);
  c.restore();
}
