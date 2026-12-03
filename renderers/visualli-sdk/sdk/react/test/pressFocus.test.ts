// A press on the map gives it the keyboard focus, except on a control or a field, which keep their own: a field a host
// puts on the map (an editor while editing) must keep the focus on a press, or a phone's keyboard drops on every tap.
// Node has no DOM: a small element tree with `closest` stands in, matching the selector parts KEEPS_FOCUS is made of.

import { describe, expect, it } from 'vitest';
import { KEEPS_FOCUS, pressTakesMapFocus } from '../src/pressFocus';

type El = { tag: string; attrs?: Record<string, string>; parent?: El; closest?: (s: string) => El | null };
const matches = (el: El, part: string) => {
  const p = part.trim();
  if (p.startsWith('[contenteditable]')) return el.attrs?.contenteditable !== undefined && el.attrs.contenteditable !== 'false';
  return el.tag === p;
};
const el = (tag: string, parent?: El, attrs?: Record<string, string>): El => {
  const e: El = { tag, parent, attrs };
  e.closest = (s) => { for (let c: El | undefined = e; c; c = c.parent) if (s.split(',').some((p) => matches(c!, p))) return c; return null; };
  return e;
};

describe('pressTakesMapFocus', () => {
  const map = el('div');
  it('takes the focus on the map itself and its canvas', () => {
    expect(pressTakesMapFocus(map as unknown as EventTarget)).toBe(true);
    expect(pressTakesMapFocus(el('canvas', map) as unknown as EventTarget)).toBe(true);
  });
  it('leaves a field alone: input, textarea, select, editable text (and what is inside it)', () => {
    for (const tag of ['input', 'textarea', 'select']) expect(pressTakesMapFocus(el(tag, map) as unknown as EventTarget), tag).toBe(false);
    const editable = el('div', map, { contenteditable: 'true' });
    expect(pressTakesMapFocus(editable as unknown as EventTarget)).toBe(false);
    expect(pressTakesMapFocus(el('span', editable) as unknown as EventTarget), 'a word inside editable text').toBe(false);
    expect(pressTakesMapFocus(el('div', map, { contenteditable: 'false' }) as unknown as EventTarget), 'contenteditable="false"').toBe(true);
  });
  it('leaves a control alone: a button, a link (and what is inside them), as before', () => {
    expect(pressTakesMapFocus(el('svg', el('button', map)) as unknown as EventTarget)).toBe(false);
    expect(pressTakesMapFocus(el('a', map) as unknown as EventTarget)).toBe(false);
  });
  it('lists every kind of field', () => {
    for (const k of ['input', 'textarea', 'select', '[contenteditable]']) expect(KEEPS_FOCUS).toContain(k);
  });
  it('takes the focus when there is no target', () => {
    expect(pressTakesMapFocus(null)).toBe(true);
  });
});
