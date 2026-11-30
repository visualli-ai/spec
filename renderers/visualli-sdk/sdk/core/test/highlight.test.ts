// Highlight mode: how an idea draws while a highlight is on is the design system's ideaHighlight (geometry/interaction.ts,
// verbatim), and the others' opacity is the one css/spec.css gives under .vi-map.has-highlight.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as DS from '../../../../../design-system/geometry/interaction';
import { CANVAS_STYLE, ideaHighlight } from '../src/index';

const repo = resolve(__dirname, '../../../../..');

describe('ideaHighlight', () => {
  it('is the design system\'s', () => {
    for (const ids of [null, undefined, [], ['a'], ['a', 'b']] as const) {
      for (const picking of [false, true]) for (const id of ['a', 'z', '']) expect(ideaHighlight(ids, picking, id)).toBe(DS.ideaHighlight(ids, picking, id));
    }
  });
  it('draws the listed ideas selected and every other idea dimmed', () => {
    expect(ideaHighlight(['a', 'b'], false, 'a')).toBe('selected');
    expect(ideaHighlight(['a', 'b'], false, 'c')).toBe('dimmed');
    expect(ideaHighlight(['a'], true, 'c')).toBe('dimmed');
  });
  it('dims every idea for an empty list while picking, and is off otherwise', () => {
    expect(ideaHighlight([], true, 'a')).toBe('dimmed');
    expect(ideaHighlight([], false, 'a')).toBeNull();
    expect(ideaHighlight(null, true, 'a')).toBeNull();
    expect(ideaHighlight(undefined, false, 'a')).toBeNull();
  });
});

describe('the others\' opacity while a highlight is on', () => {
  it('is what css/spec.css gives .vi-map.has-highlight, the same on desktop and touch', () => {
    const css = readFileSync(`${repo}/design-system/css/spec.css`, 'utf8');
    const want = +css.match(/\.vi-map\.has-highlight \.vi-node\.is-dimmed \{ opacity: ([\d.]+)/)![1]!;
    expect(CANVAS_STYLE.node.highlightDimmedOpacity).toBe(want);
    // It beats the touch and focus opacities (higher specificity in the CSS), so one value serves every case.
    expect(CANVAS_STYLE.node.highlightDimmedOpacity).toBeLessThan(CANVAS_STYLE.node.dimmedOpacityTouch);
  });
});
