// Container layout on the canvas: hulls from the design system, names placed
// clear of ideas and connectors, and the pill's look read from css/spec.css.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CANVAS_STYLE, HULL, PILL, labelGrowth, type FlatNode } from '@visualli/core';
import { makeDesign } from '../src/design/design';
import { drawPill, layoutContainers, measurePill, withPills } from '../src/design/containers';

const d = makeDesign('light', { readableType: false, largerText: false, reducedMotion: false });
const node = (id: string, x: number, y: number): FlatNode => ({ id, x, y, width: 200, height: 148, level: 1, branchCount: 0 } as unknown as FlatNode);
const nodes = new Map([node('half', -212, -165), node('ebb', 212, -165), node('penalty', 212, 165), node('fluency', -212, 165)].map((n) => [n.id, n] as const));

describe('container layout', () => {
  it('hull = design system padding and radius around the member centres', () => {
    const [c] = layoutContainers([{ id: 'g', label: 'What Ebbinghaus found', nodeIds: ['half', 'ebb'] }], nodes, [], d);
    expect(c!.hull).toEqual({ x0: -212 - HULL.padX, x1: 212 + HULL.padX, y0: -165 - HULL.padY, y1: -165 + HULL.padY, radius: HULL.radius });
  });
  it('name sits bottom-centre when clear, and moves to the top when a connector crosses the bottom', () => {
    const clear = layoutContainers([{ id: 'g', label: 'What Ebbinghaus found', nodeIds: ['half', 'ebb'] }], nodes, [], d)[0]!.pill!;
    expect([clear.x, clear.y, clear.side]).toEqual([0, -40, 'bottom']);
    const crossed = layoutContainers([{ id: 'g', label: 'What Ebbinghaus found', nodeIds: ['half', 'ebb'] }], nodes, [{ from: 'half', to: 'penalty' }], d)[0]!.pill!;
    expect([crossed.x, crossed.y, crossed.side]).toEqual([0, -290, 'top']);
  });
  it('a large idea widens the hull (HULL_CLEAR)', () => {
    const big = new Map(nodes); big.set('ebb', { ...big.get('ebb')!, width: 360, height: 400 });
    const [c] = layoutContainers([{ id: 'g', label: 'What Ebbinghaus found', nodeIds: ['half', 'ebb'] }], big, [], d);
    expect(c!.hull.x1).toBeGreaterThan(212 + HULL.padX);
    expect(c!.hull.y1).toBeGreaterThan(-165 + HULL.padY);
  });
  it('two containers never share a spot', () => {
    const [a, b] = layoutContainers([
      { id: 'g1', label: 'Top row', nodeIds: ['half', 'ebb'] },
      { id: 'g2', label: 'Left column', nodeIds: ['half', 'fluency'] },
    ], nodes, [], d);
    const box = (p: { x: number; y: number; w: number; h: number }) => ({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y - p.h / 2, y1: p.y + p.h / 2 });
    const A = box(a!.pill!), B = box(b!.pill!);
    expect(A.x1 <= B.x0 || B.x1 <= A.x0 || A.y1 <= B.y0 || B.y1 <= A.y0).toBe(true);
  });
  it('a container without a name draws only its hull', () => {
    expect(layoutContainers([{ id: 'g', nodeIds: ['half'] }], nodes, [], d)[0]!.pill).toBeNull();
  });
});

describe('pill style comes from css/spec.css', () => {
  const css = readFileSync(resolve(__dirname, '../../../../../design-system/css/spec.css'), 'utf8');
  it('size, box and colour tokens', () => {
    expect(css).toMatch(new RegExp(`font-size: calc\\(${CANVAS_STYLE.group.labelSize}px`));
    expect(CANVAS_STYLE.group).toMatchObject({ labelSize: 26, labelWeight: 700, labelFill: 'topic-stone', labelBorder: 'topic-stone-ring', labelInk: 'node-ink', labelMaxWidth: 420, contrastLabelBorder: 'line-strong' });
    expect(d.tokens[CANVAS_STYLE.group.labelFill]).toBe(d.tokens['topic-stone']);
  });
  it('text grows like idea labels when zoomed out (1 → 1.3), never shrinks', () => {
    expect(labelGrowth(1).idea).toBe(1); expect(labelGrowth(2).idea).toBe(1); expect(labelGrowth(0.5).idea).toBe(1.3);
    expect(measurePill('A', d, 1.3, null).h).toBeGreaterThan(measurePill('A', d, 1, null).h);
  });
});

// The name grows up to PILL.maxWidth, wraps to at most PILL.maxLines lines, and the hull widens so the pill stays inside it.
describe('a long group name', () => {
  const LONG = 'this is a test test very long group name that keeps going and going well past the old limit to see how it wraps';
  it('wraps to at most three lines, ending in an ellipsis, never wider than the pill limit', () => {
    const p = measurePill(LONG, d, 1);
    expect(p.lines.length).toBeGreaterThan(1);
    expect(p.lines.length).toBeLessThanOrEqual(PILL.maxLines);
    expect(p.w).toBeLessThanOrEqual(PILL.maxWidth);
    const cut = measurePill(Array.from({ length: 80 }, () => 'word').join(' '), d, 1);
    expect(cut.lines).toHaveLength(PILL.maxLines);
    expect(cut.lines[PILL.maxLines - 1]!.endsWith('\u2026')).toBe(true);
    expect(measurePill('Short', d, 1).lines).toEqual(['Short']);
  });
  it('widens a narrow hull so the pill, at its largest size, sits on the straight part of the edge', () => {
    const [c] = layoutContainers([{ id: 'g', label: LONG, nodeIds: ['half'] }], nodes, [], d);
    const grown = measurePill(LONG, d, PILL.maxGrow);
    expect(c!.hull.x1 - c!.hull.x0).toBeGreaterThanOrEqual(grown.w + 2 * HULL.radius - 1e-6);
    expect(c!.hull.x1 - c!.hull.x0).toBeGreaterThan(2 * HULL.padX); // wider than the single idea's hull
    const [short] = layoutContainers([{ id: 'g', label: 'Hi', nodeIds: ['half'] }], nodes, [], d);
    expect(short!.hull.x1 - short!.hull.x0).toBe(2 * HULL.padX); // a short name leaves the hull as it was
    if (c!.pill!.side === 'bottom' || c!.pill!.side === 'top') {
      expect(c!.pill!.x - c!.pill!.w / 2).toBeGreaterThanOrEqual(c!.hull.x0);
      expect(c!.pill!.x + c!.pill!.w / 2).toBeLessThanOrEqual(c!.hull.x1);
    }
  });
  it('gives the fit each name\'s pill at 1x', () => {
    const [fit] = withPills([{ id: 'g', label: LONG, nodeIds: ['half'] }, { id: 'h', nodeIds: ['ebb'] }], d);
    const p = measurePill(LONG, d, 1);
    expect(fit!.pill).toEqual({ w: p.w, h: p.h });
    expect(withPills([{ id: 'h', nodeIds: ['ebb'] }], d)[0]!.pill).toBeNull();
  });
  it('draws each line on its own row, centred, inside the pill', () => {
    const p = layoutContainers([{ id: 'g', label: LONG, nodeIds: ['half'] }], nodes, [], d)[0]!.pill!;
    const texts: Array<[string, number, number]> = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, k: string) => (k in t ? t[k] : (k === 'fillText' ? (s: string, x: number, y: number) => { texts.push([s, x, y]); } : () => undefined)),
      set: (t, k: string, v) => { t[k] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
    drawPill(ctx, p, d, 1);
    expect(texts.map((t) => t[0])).toEqual(p.lines);
    expect(texts.every((t) => t[1] === p.x)).toBe(true);
    for (let i = 1; i < texts.length; i++) expect(texts[i]![2]).toBeGreaterThan(texts[i - 1]![2]);
    expect(texts[0]![2]).toBeGreaterThan(p.y - p.h / 2);
    expect(texts[texts.length - 1]![2]).toBeLessThan(p.y + p.h / 2);
  });
});
