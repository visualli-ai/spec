// Container conformance: hulls and name placement must be exactly the design
// system's (geometry/container.ts), compared against the vendored design-system/
// copy so drift on either side fails here.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as DS from '../../../../../design-system/geometry/container';
import { CANVAS_STYLE, HULL, PILL, PILL_CHROME, containerHull, labelCandidates, pillLayout, pillScaled, placeContainerLabel, connectorSamples, connectorGeometry, edgePath } from '../src/index';

const repo = resolve(__dirname, '../../../../..');
const read = (p: string) => readFileSync(p, 'utf8');

describe('container.ts is the design system, verbatim', () => {
  it('is byte-identical', () => {
    expect(read(resolve(__dirname, '../src/generated/geometry/container.ts'))).toBe(read(`${repo}/design-system/geometry/container.ts`));
  });
  it('re-exports the same constants', () => { expect(HULL).toEqual(DS.HULL); });
});

const centers = [{ x: -435, y: -30 }, { x: -145, y: 30 }, { x: 145, y: -30 }];
const ideaBoxes = [[-435, -30], [-145, 30], [145, -30], [435, 30]].map(([x, y]) => ({ x0: x - 100, x1: x + 100, y0: y - 74, y1: y + 74 }));

describe('hull', () => {
  it('pads the member centres by 150 / 125 with radius 48', () => {
    expect(containerHull(centers)).toEqual({ x0: -585, x1: 295, y0: -155, y1: 155, radius: 48 });
    expect(containerHull(centers)).toEqual(DS.containerHull(centers));
    expect(containerHull([])).toBeNull();
  });
});

describe('name placement', () => {
  const hull = containerHull(centers)!;
  const size = { w: 220, h: 46 };
  it('prefers bottom centre when it is clear', () => {
    expect(placeContainerLabel(hull, size, { ideas: ideaBoxes })).toMatchObject({ x: -145, y: 155, side: 'bottom' });
  });
  it('moves off an edge a connector crosses', () => {
    const crossing = [connectorSamples({ x: -145, y: 110 }, { x: -140, y: 300 }, { x: -135, y: 500 })];
    expect(placeContainerLabel(hull, size, { ideas: ideaBoxes, connectors: crossing }).side).toBe('top');
  });
  it('avoids names placed before it', () => {
    const first = placeContainerLabel(hull, size, { ideas: ideaBoxes });
    const box = { x0: first.x - 110, x1: first.x + 110, y0: first.y - 23, y1: first.y + 23 };
    const second = placeContainerLabel(hull, size, { ideas: ideaBoxes, labels: [box] });
    expect([second.x, second.y]).not.toEqual([first.x, first.y]);
  });
  it('matches the design system for every candidate set and obstacle mix', () => {
    for (const w of [120, 220, 400]) for (const h of [40, 56]) {
      expect(labelCandidates(hull, w, h)).toEqual(DS.labelCandidates(hull, w, h));
      const conn = [connectorSamples({ x: -500, y: 0 }, { x: 0, y: 200 }, { x: 500, y: 0 })];
      expect(placeContainerLabel(hull, { w, h }, { ideas: ideaBoxes, connectors: conn })).toEqual(DS.placeContainerLabel(hull, { w, h }, { ideas: ideaBoxes, connectors: conn }));
    }
  });
  it('samples the same cubic the connector draws (its ends and its bowed midpoint at t = .5 sit on the curve)', () => {
    const a = { x: 0, y: 0 }, b = { x: 400, y: 0 }, e = edgePath(a, b);
    const pts = connectorSamples(a, e.mid, b, 16);
    expect(pts[0]).toEqual(a); expect(pts[16]!.x).toBeCloseTo(b.x, 6);
    // the connector geometry's sample points equal the design system's
    const g = connectorGeometry({ x: 0, y: 0, width: 200, level: 1 } as never, { x: 500, y: 100, width: 200, level: 1 } as never);
    expect(connectorSamples(g.a, g.mid, g.b)).toEqual(DS.connectorSamples(g.a, g.mid, g.b));
  });
});

describe('every design-system rule module is carried verbatim', () => {
  const { readdirSync } = require('node:fs') as typeof import('node:fs');
  const files = readdirSync(`${repo}/design-system/geometry`).filter((f: string) => f.endsWith('.ts'));
  it.each(files)('%s', (f) => {
    expect(read(resolve(__dirname, '../src/generated/geometry', f))).toBe(read(`${repo}/design-system/geometry/${f}`));
  });
});

// The name's pill: grows with the name up to PILL.maxWidth, then wraps to PILL.maxLines lines (an ellipsis only past
// that); the hull widens so the pill, at its largest drawn size, sits on the straight part of an edge.
describe('the name pill', () => {
  const measure = (t: string, px: number) => t.length * px * 0.5; // a stand-in face: half an em per character
  it('is the design system\'s, constant for constant and result for result', () => {
    expect(PILL).toEqual(DS.PILL);
    expect(PILL_CHROME).toEqual(DS.PILL_CHROME);
    for (const name of ['A', 'Beating the curve', 'this is a test test very long group name that keeps going and going well past the old limit to see how it wraps', 'x'.repeat(80)]) {
      expect(pillLayout(name, measure)).toEqual(DS.pillLayout(name, measure));
      expect(pillLayout(name, measure, 1.15)).toEqual(DS.pillLayout(name, measure, 1.15));
    }
    expect(pillScaled({ w: 200, h: 46 }, 1.3)).toEqual(DS.pillScaled({ w: 200, h: 46 }, 1.3));
  });
  it('splits a word wider than a line, like the design system, and every line fits the pill', () => {
    const room = PILL.maxWidth - PILL_CHROME.w;
    const em = (t: string, px: number) => Array.from(t).length * px; // an em per character: CJK and emoji
    const names: Array<[string, (t: string, px: number) => number]> = [
      ['Supercalifragilisticexpialidocious_and_more_and_more_and_more_and_more', measure],
      ['x'.repeat(60), measure], ['x'.repeat(400), measure], ['hello ' + 'y'.repeat(70) + ' world again', measure],
      ['这是一个非常长的群组名称没有空格这是一个非常长的群组名称没有空格这是一个非常长的群组名称没有空格', em],
      ['👨\u200d👩\u200d👧\u200d👦'.repeat(40), em], ['e\u0301'.repeat(80), measure],
    ];
    for (const [name, m] of names) {
      const mine = pillLayout(name, m), ds = DS.pillLayout(name, m);
      expect(mine).toEqual(ds);
      expect(mine.lines.length).toBeLessThanOrEqual(PILL.maxLines);
      for (const l of mine.lines) expect(m(l, PILL.fontPx)).toBeLessThanOrEqual(room + 1e-6);
      expect(mine.w).toBeLessThanOrEqual(PILL.maxWidth);
    }
  });
  it('stays on one line while it fits, then wraps to at most three lines, then ends in an ellipsis', () => {
    expect(pillLayout('Short', measure).lines).toEqual(['Short']);
    const wrapped = pillLayout('the quick brown fox jumps over the lazy dog again and again', measure);
    expect(wrapped.lines.length).toBeGreaterThan(1);
    expect(wrapped.lines.length).toBeLessThanOrEqual(PILL.maxLines);
    expect(wrapped.w).toBeLessThanOrEqual(PILL.maxWidth);
    const cut = pillLayout(Array.from({ length: 60 }, () => 'word').join(' '), measure);
    expect(cut.lines).toHaveLength(PILL.maxLines);
    expect(cut.lines[PILL.maxLines - 1]!.endsWith('\u2026')).toBe(true);
    expect(cut.h).toBeCloseTo(PILL.maxLines * PILL.fontPx * PILL.lineHeight + PILL_CHROME.h, 6);
  });
  it('widens the hull symmetrically so the pill fits its straight edge, and only then', () => {
    const one = [{ x: 0, y: 0 }];
    expect(containerHull(one, { w: 100, h: 46 })).toEqual(containerHull(one)); // a short name: the hull as before
    const wide = pillLayout('this is a test test very long group name', measure);
    const hull = containerHull(one, wide)!;
    expect(hull).toEqual(DS.containerHull(one, wide));
    expect(hull.x1 - hull.x0).toBeCloseTo(pillScaled(wide, PILL.maxGrow).w + 2 * HULL.radius, 6);
    expect((hull.x0 + hull.x1) / 2).toBeCloseTo(0, 6);
  });
});

describe('the pill\'s letter-spacing in readable type', () => {
  it('is what css/spec.css gives .vi-map__group-label', () => {
    const css = read(`${repo}/design-system/css/spec.css`);
    const em = +css.match(/\[data-type="readable"\][^{]*\.vi-map__group-label \{[^}]*letter-spacing: ([\d.]+)em/)![1]!;
    expect(CANVAS_STYLE.group.readableLetterSpacing).toBe(em);
  });
});
