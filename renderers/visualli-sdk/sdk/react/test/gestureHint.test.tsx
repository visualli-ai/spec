// The navigation note: how to move around a map, in the reader's input's words, chosen by the design system's
// gestureHint and drawn as its `.vi-map__hint--tip`. Rendered to static HTML in node: the public pieces are the seam.

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GESTURE_HINTS, HINT, gestureHint } from '@visualli/core';
import { GestureHintNote } from '../src/components/Overlays';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("gestureHint (the design system's rule, as core exports it)", () => {
  it('on the top layer tells how to peek and step inside; inside a layer, how to step outside', () => {
    expect(gestureHint('hover', 0, 'always')).toBe(GESTURE_HINTS.hover.peek);
    expect(gestureHint('hover', 2, 'always')).toBe(GESTURE_HINTS.hover.back);
    expect(gestureHint('touch', 0, 'always')).toBe(GESTURE_HINTS.touch.peek);
  });

  it('shows only the notes the host still wants (until learned)', () => {
    expect(gestureHint('hover', 0, { top: false, inner: true })).toBeNull();
    expect(gestureHint('hover', 1, { top: false, inner: true })).toBe(GESTURE_HINTS.hover.back);
    expect(gestureHint('hover', 1, {})).toBeNull();
  });
});

describe('GestureHintNote', () => {
  it('sits HINT.above px over the bottom inset, its parts joined by the separator', () => {
    const out = html(<GestureHintNote note={GESTURE_HINTS.hover.peek} bottom={80} width={900} />);
    expect(out).toContain(`bottom:${80 + HINT.above}px`);
    expect(out).toContain('class="vi-map__hint vi-map__hint--tip vi-text-annotation"');
    expect(out).toContain('role="note"');
    expect(out).toContain('hover an idea to read its summary');
    expect(out).toContain('<span class="vi-map__hint-part">hover an idea to read its summary<span class="vi-map__hint-sep"> ·</span></span> <span class="vi-map__hint-part">click it to step inside</span>');
    expect(out).toContain('vi-icon vi-map__hint-icon');
  });

  it('stacks its parts on a narrow canvas', () => {
    expect(html(<GestureHintNote note={GESTURE_HINTS.touch.back} bottom={0} width={HINT.narrow} />)).toContain('is-narrow');
    expect(html(<GestureHintNote note={GESTURE_HINTS.touch.back} bottom={0} width={HINT.narrow + 1} />)).not.toContain('is-narrow');
  });
});
