// An idea's category as drawn (the design system's category.ts): its icon above the label; the icon alone when the
// label would be too small to read; and, while the host edits the title (editingTitleNodeId), no label at all.
import { describe, expect, it, vi } from 'vitest';
import { type FlatNode } from '@visualli/core';
import { makeDesign } from '../src/design/design';
import { categoryIconPath, drawIdea, IDLE, type IdeaState } from '../src/design/drawing';

vi.stubGlobal('Path2D', class { parts: unknown[] = []; constructor(public d?: string) {} addPath(p: unknown) { this.parts.push(p); } });

/** A 2D context that records text and the icon's strokes (with their opacity and where they are). */
function recorder() {
  const texts: { text: string; y: number }[] = [];
  const icons: { alpha: number; y: number }[] = [];
  let state: Record<string, unknown> = { globalAlpha: 1, ty: 0 };
  const stack: Record<string, unknown>[] = [];
  const ctx = new Proxy({}, {
    get(_t, k: string) {
      if (k in state) return state[k];
      if (k === 'save') return () => { stack.push({ ...state }); };
      if (k === 'restore') return () => { state = stack.pop() ?? state; };
      if (k === 'translate') return (_x: number, y: number) => { state.ty = (state.ty as number) + y; };
      if (k === 'fillText') return (text: string, _x: number, y: number) => { texts.push({ text, y }); };
      if (k === 'stroke') return (p?: { parts?: unknown[] }) => { if (p && p.parts && p.parts.length) icons.push({ alpha: state.globalAlpha as number, y: state.ty as number }); };
      if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (k === 'measureText') return (s: string) => ({ width: s.length * 10 });
      return () => {};
    },
    set(_t, k: string, v) { state[k] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts, icons };
}

const d = makeDesign('light', { readableType: false, largerText: false, reducedMotion: false });
const idea = (o: Partial<FlatNode> = {}) => ({ id: 'a', parentId: null, x: 0, y: 0, level: 1, title: 'Mahatma Gandhi', color: '', topic: 'coral', width: 260, height: 210, branchCount: 0, kind: 'node', category: 'person', ...o }) as unknown as FlatNode;
const draw = (n: FlatNode, zoom: number, st: Partial<IdeaState> = {}) => {
  const r = recorder();
  drawIdea(r.ctx, n, d, zoom, { ...IDLE, ...st }, { shadows: false });
  return r;
};

describe('category icon', () => {
  it('every category has an icon path', () => {
    for (const c of ['concept', 'place', 'person', 'organization', 'event', 'work', 'process', 'claim'] as const) expect(categoryIconPath(c)).toBeTruthy();
  });
  it('is drawn above the label, at full strength', () => {
    const { texts, icons } = draw(idea(), 1);
    expect(icons).toHaveLength(1);
    expect(icons[0]!.alpha).toBe(1);
    expect(texts.length).toBeGreaterThan(0);
    expect(icons[0]!.y).toBeLessThan(texts[0]!.y);
  });
  it('is not drawn for an idea without a category', () => {
    const { texts, icons } = draw(idea({ category: undefined }), 1);
    expect(icons).toHaveLength(0);
    expect(texts.length).toBeGreaterThan(0);
  });
  it('is drawn alone, centred, when the label would be too small to read; hovering shows the label again', () => {
    const far = draw(idea(), 0.2);
    expect(far.texts).toHaveLength(0);
    expect(far.icons).toHaveLength(1);
    const hovered = draw(idea(), 0.2, { hovered: true });
    expect(hovered.texts.length).toBeGreaterThan(0);
  });
});

describe('while the host edits the title (editingTitle)', () => {
  it('the label is not drawn at all: no text, no icon (the host\'s field shows both)', () => {
    for (const category of ['person', undefined] as const) for (const zoom of [1, 0.2]) {
      const { texts, icons } = draw(idea({ category }), zoom, { editingTitle: true });
      expect(texts).toHaveLength(0);
      expect(icons).toHaveLength(0);
    }
  });
});
