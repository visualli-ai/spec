// VisualliRenderer takes every prop its documentation lists (docs/visualli-sdk/react/props.md), and hands the canvas's
// own ones on to VisualliCanvas: a prop the docs promise but the renderer drops (as `hints` once was) fails here.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../../../../..');
const source = readFileSync(resolve(__dirname, '../src/VisualliRenderer.tsx'), 'utf8');
const docs = readFileSync(resolve(root, 'docs/visualli-sdk/react/props.md'), 'utf8');

const start = source.indexOf('export interface VisualliRendererProps');
const interfaceBody = source.slice(start, source.indexOf('\n}\n', start));
const declared = new Set([...interfaceBody.matchAll(/^ {2}(\w+)\??:/gm)].map((m) => m[1]));
const documented = [...docs.matchAll(/^\| `(\w+)` \|/gm)].map((m) => m[1]!);

describe('VisualliRenderer props', () => {
  it('takes every prop its documentation lists', () => {
    expect(documented.length).toBeGreaterThan(10);
    expect(documented.filter((p) => !declared.has(p))).toEqual([]);
  });

  it.each(['hints', 'reveal'])('hands %s on to the canvas', (prop) => {
    expect(source).toMatch(new RegExp(`<VisualliCanvas[\\s\\S]*\\b${prop}=\\{${prop}\\}`));
  });

  it('draws the zoom controls only when asked (showControls, off by default)', () => {
    const canvas = readFileSync(resolve(__dirname, '../src/VisualliCanvas.tsx'), 'utf8');
    expect(canvas).toContain('props.showControls === true && (');
    expect(canvas).not.toContain('props.showControls !== false');
    expect(docs).toMatch(/^\| `showControls` \| `boolean` \| `false` \|/m);
  });
});
