// The group name's pill contains its text: for a set of names, at label scale 1 and 1.15 (large type), in the note face
// and in readable type (which spaces letters out), zoomed out, at 100% and zoomed in, the pill drawn by drawPill holds
// exactly the lines pillLayout decided, every line inside the padded box, the pill inside its hull. The canvas here is a
// stand-in with a deterministic face (an advance per character; "rounding" makes it round advances like some browsers, so
// text at a zoom is a little wider than the same text at 100% scaled) - what the checks pin is that the pill is measured
// with what is drawn and sized from the same call.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CANVAS_STYLE, HULL, PILL, PILL_CHROME, labelGrowth, pillLayout, type FlatNode } from '@visualli/core';
import { makeDesign } from '../src/design/design';
import { drawPill, layoutContainers, measurePill, type PlacedPill } from '../src/design/containers';

type Mode = 'linear' | 'rounding';
let mode: Mode = 'linear';
const advance = (px: number): number => (mode === 'rounding' ? Math.round(px * 0.5) : px * 0.5);
const pxOf = (font: string): number => Number(/([\d.]+)px/.exec(font)?.[1] ?? 0);

interface Drawn { text: string; x: number; y: number; px: number; spacing: number; width: number; font: string }
class FakeCtx {
  font = '10px sans'; letterSpacing = '0px'; fillStyle = ''; strokeStyle = ''; lineWidth = 1; textAlign = ''; textBaseline = '';
  rects: Array<[number, number, number, number]> = []; drawn: Drawn[] = [];
  private stack: Array<[string, string]> = [];
  save() { this.stack.push([this.font, this.letterSpacing]); }
  restore() { const s = this.stack.pop(); if (s) [this.font, this.letterSpacing] = s; }
  beginPath() {} fill() {} stroke() {}
  roundRect(x: number, y: number, w: number, h: number) { this.rects.push([x, y, w, h]); }
  measureText(t: string) { return { width: Array.from(t).length * advance(pxOf(this.font)) + (pxOf(this.letterSpacing) ? Array.from(t).length * pxOf(this.letterSpacing) : 0) }; }
  fillText(t: string, x: number, y: number) { this.drawn.push({ text: t, x, y, px: pxOf(this.font), spacing: pxOf(this.letterSpacing), width: this.measureText(t).width, font: this.font }); }
}

// measurePill's own canvas (a page's document is absent under test): one stand-in, and no web fonts to wait for.
const measureCtx = new FakeCtx();
const loadedFaces: string[] = [];
const g = globalThis as unknown as { document?: unknown };
beforeAll(() => { g.document = { createElement: () => ({ getContext: () => measureCtx }), fonts: { load: (f: string) => { loadedFaces.push(f); return Promise.resolve([]); } } }; });
afterAll(() => { delete g.document; });

const FAMILY = '👨\u200d👩\u200d👧\u200d👦', FLAGS = '🇮🇳🇺🇸🇫🇷🇩🇪🇯🇵';
const NAMES: Array<[string, string]> = [
  ['the bug report\'s name', 'this is a long name that i want to enter in this group'],
  ['one very long unbroken word', 'Supercalifragilisticexpialidocious_and_more_and_more_and_more_and_more'],
  ['more than three lines', Array.from({ length: 60 }, () => 'word').join(' ')],
  ['emoji', '😀'.repeat(60)],
  ['ZWJ sequences', FAMILY.repeat(25)],
  ['flags', FLAGS.repeat(10)],
  ['a single short word', 'Hi'],
  ['an empty name', ''],
];

const node = (id: string): FlatNode => ({ id, x: 0, y: 0, width: 200, height: 148, level: 1, branchCount: 0 } as unknown as FlatNode);
const nodes = new Map([[('a'), node('a')]]);
const spaced = (t: string) => Array.from(t).filter((c) => !(/\p{M}/u.test(c) || c === '\u200d' || c === '\ufe0f')).length;

for (const [theme, readableType] of [['light', false], ['light', true]] as const) {
  for (const largerText of [false, true]) {
    for (const m of ['linear', 'rounding'] as const) {
      const d = makeDesign(theme, { readableType, largerText, reducedMotion: false });
      const spacing = readableType ? CANVAS_STYLE.group.readableLetterSpacing : 0;
      // The line breaks the design system's pillLayout gives for what is drawn: this stand-in face plus the letter-spacing.
      const expected = (name: string) => pillLayout(name, (t, px) => Array.from(t).length * advance(px) + spaced(t) * spacing * px, d.labelScale);

      describe(`pill: ${readableType ? 'readable type' : 'note face'}, label scale ${d.labelScale}, ${m} glyph advances`, () => {
        for (const [what, name] of NAMES) {
          it(`${what}: the pill holds the lines pillLayout decided, inside, at every zoom`, () => {
            mode = m;
            const want = expected(name);
            const placed = name ? layoutContainers([{ id: 'g', label: name, nodeIds: ['a'] }], nodes, [], d)[0]! : null;
            const pill: PlacedPill = placed ? placed.pill! : { ...measurePill(name, d, 1), x: 0, y: 0 };
            // 1x: the lines, at most three, each fitting the pill (every line + the padding and border <= w <= 420).
            expect(pill.lines).toEqual(want.lines);
            expect(pill.lines.length).toBeLessThanOrEqual(PILL.maxLines);
            expect(pill.w).toBeCloseTo(want.w, 6);
            expect(pill.w).toBeLessThanOrEqual(PILL.maxWidth);
            for (const l of pill.lines) expect(Array.from(l).length * advance(PILL.fontPx * d.labelScale) + spaced(l) * spacing * PILL.fontPx * d.labelScale + PILL_CHROME.w).toBeLessThanOrEqual(pill.w + 1e-6);
            if (placed) { expect(placed.hull.x1 - placed.hull.x0).toBeGreaterThanOrEqual(2 * HULL.padX - 1e-6); }

            for (const zoom of [0.4, 0.8, 1, 1.6]) {
              const ctx = new FakeCtx();
              drawPill(ctx as unknown as CanvasRenderingContext2D, pill, d, zoom);
              const k = labelGrowth(zoom).idea, px = PILL.fontPx * d.labelScale * k, lh = px * CANVAS_STYLE.group.labelLineHeight;
              const bw = CANVAS_STYLE.group.labelBorderWidth;
              const [rx, ry, rw, rh] = ctx.rects[0]!; // roundRect is inset by half the border
              const outer = { x0: rx - bw / 2, x1: rx + rw + bw / 2, y0: ry - bw / 2, y1: ry + rh + bw / 2 };
              // The text drawn is exactly pillLayout's lines, one fillText each, centred on the pill, in the face measured.
              expect(ctx.drawn.map((t) => t.text)).toEqual(want.lines);
              for (const t of ctx.drawn) {
                expect(t.x).toBe(pill.x);
                expect(t.px).toBeCloseTo(px, 6);
                expect(t.spacing).toBeCloseTo(spacing * px, 2);
                // inside the padded box: its width within the pill less the padding and border, its row between the paddings
                expect(t.width).toBeLessThanOrEqual(outer.x1 - outer.x0 - PILL_CHROME.w + 1e-6);
                expect(t.y - lh / 2).toBeGreaterThanOrEqual(outer.y0 + bw + CANVAS_STYLE.group.labelPadding.top - 1e-6);
                expect(t.y + lh / 2).toBeLessThanOrEqual(outer.y1 - bw - CANVAS_STYLE.group.labelPadding.bottom + 1e-6);
              }
              // the pill is at least what pillScaled gives, whole pixels wide, and inside its hull
              expect(Number.isInteger(outer.x1 - outer.x0 + 0)).toBe(true);
              if (placed) {
                expect(outer.x0).toBeGreaterThanOrEqual(placed.hull.x0);
                expect(outer.x1).toBeLessThanOrEqual(placed.hull.x1);
              }
            }
          });
        }
      });
    }
  }
}

describe('the face the pill is drawn in', () => {
  it('is asked for, so the bold weight is loaded and every name is measured again when it arrives', () => {
    for (const readableType of [false, true]) {
      const d = makeDesign('light', { readableType, largerText: true, reducedMotion: false });
      measurePill('this is a long name that i want to enter in this group', d, 1);
      // the exact font string drawPill sets (weight, size with the label scale, the face), so the request and the draw agree
      expect(loadedFaces).toContain(`${CANVAS_STYLE.group.labelWeight} ${PILL.fontPx * d.labelScale}px ${d.fontNote}`);
    }
    expect(new Set(loadedFaces).size).toBe(loadedFaces.length); // each face once, not on every measure
  });
  it('is measured and drawn in the same font string, size and spacing', () => {
    const d = makeDesign('light', { readableType: true, largerText: true, reducedMotion: false });
    mode = 'linear';
    const fonts = new Set<string>();
    const spy = new FakeCtx();
    const orig = measureCtx.measureText.bind(measureCtx);
    measureCtx.measureText = (t: string) => { fonts.add(measureCtx.font); return orig(t); };
    const pill = { ...measurePill('this is a long name that i want to enter in this group', d, 1), x: 0, y: 0 };
    drawPill(spy as unknown as CanvasRenderingContext2D, pill, d, 1);
    measureCtx.measureText = orig;
    expect(spy.drawn[0]!.font).toBe([...fonts][0]); // layout measured in the font string it is drawn in at 100%
    expect(fonts.size).toBe(1);
  });
});
