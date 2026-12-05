// The peek is a Markdown renderer: a description that holds Markdown (bullets, bold, ...) renders as such, on the
// card and on the touch sheet, while plain text renders as it always did and term anchors keep working inside it.
// Rendered to static HTML in node (no browser): the public components are the seam, nothing is mocked.

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { FlatNode, SemanticAnchor } from '@visualli/core';
import { compiler } from 'markdown-to-jsx/react';
import { PeekMarkdown, peekMarkdownOptions } from '../src/components/PeekMarkdown';
import { PeekCard, PeekSheet } from '../src/components/Overlays';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const qubits: SemanticAnchor = { word: 'Qubits', description: 'Quantum bits.' };
const node = (description: string) => ({ id: 'n1', title: 'Quantum', description, topic: 'blue' }) as unknown as FlatNode;

describe('PeekMarkdown', () => {
  it('renders bullets and bold as a list with bold text', () => {
    const out = html(<PeekMarkdown text={'- **Physics-based** departure\n- **Qubits** as superpositions'} />);
    expect(out).toBe('<ul><li><strong>Physics-based</strong> departure</li><li><strong>Qubits</strong> as superpositions</li></ul>');
  });

  it('renders one line of plain text as it always did: just the text', () => {
    expect(html(<PeekMarkdown text="A plain sentence, no Markdown." />)).toBe('A plain sentence, no Markdown.');
  });

  it('hands every text node to renderText, not the markers', () => {
    const runs: string[] = [];
    html(<PeekMarkdown text={'- **Qubits** as superpositions'} renderText={(run) => { runs.push(run); return run; }} />);
    expect(runs).toEqual(['Qubits', ' as superpositions']);
  });

  it('renders what renderText returns in place of the text', () => {
    const out = html(<PeekMarkdown text="**a** b" renderText={(run) => <mark>{run}</mark>} />);
    expect(out).toBe('<strong><mark>a</mark></strong><mark> b</mark>');
  });

  it('never runs or loads what untrusted text carries', () => {
    const out = html(<PeekMarkdown text={'<script>alert(1)</script> <img src=x onerror=alert(1)>\n\n[go](javascript:alert(1)) ![pixel](http://t.example/p.png)'} />);
    expect(out).not.toContain('<script');
    expect(out).not.toContain('<img');
    expect(out).toContain('&lt;script&gt;'); // shown as text, not parsed
    expect(out).toContain('&lt;img');
    expect(out).not.toContain('javascript:');
    expect(out).not.toContain('t.example');
  });

  it('opens a link in a new tab without handing the page to it', () => {
    const out = html(<PeekMarkdown text="[docs](https://example.com/docs)" />);
    expect(out).toContain('href="https://example.com/docs"');
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
  });

  it('does not throw on malformed Markdown or empty text', () => {
    for (const text of ['**unclosed bold', '- \n-\n- **', '*', '[x](', '```', '', '   ']) {
      expect(() => html(<PeekMarkdown text={text} />)).not.toThrow();
    }
  });
});

describe('the peek card and sheet', () => {
  const bullets = '- **Qubits** as superpositions\n- Measurement collapses the state';

  it('card: bullets render with no literal markers, and an anchor works inside bold text', () => {
    const out = html(<PeekCard node={node(bullets)} anchors={[qubits]} />);
    expect(out).toContain('<ul><li><strong>');
    expect(out).not.toContain('**');
    expect(out).toMatch(/<strong><span class="vi-anchor"[^>]*>.*Qubits.*<\/span><\/strong>/);
  });

  it('sheet: bullets render and an anchor is a term button inside the bullet', () => {
    const out = html(<PeekSheet node={node(bullets)} anchors={[qubits]} onClose={() => {}} expanded={false} onToggleExpanded={() => {}} height={300} />);
    expect(out).toContain('<ul><li><strong>');
    expect(out).toContain('class="vi-term"');
    expect(out).not.toContain('**');
  });

  it('a plain-text description still shows its anchors as before', () => {
    const out = html(<PeekCard node={node('Qubits are fragile.')} anchors={[qubits]} />);
    expect(out).toContain('class="vi-anchor"');
    expect(out).not.toContain('<ul>');
  });

  // A term at the start of a bullet followed by bold text: renderText's pieces used to sit beside the bullet's own
  // children with the same keys (0, 1, ...), and React then repeated or dropped children on each re-render: a peek
  // in the browser extension showed "ChlorophyllChlorophyllChlorophyll..." in place of the bullet. Static HTML
  // can't show that (keys don't reach it), so the element tree itself is checked: no two siblings share a key.
  it('gives every piece of a bullet its own key, so a re-render never repeats a term', () => {
    const text = '- Two stages: **light reactions** then Calvin cycle\n- Chlorophyll absorbs **red and blue** light, reflects green';
    const pieces = (run: string) => run.split(/(Chlorophyll|Calvin cycle)/).filter(Boolean).map((p, i) =>
      /^(Chlorophyll|Calvin cycle)$/.test(p) ? <button key={i}>{p}</button> : <React.Fragment key={i}>{p}</React.Fragment>);
    const clashes: string[] = [];
    const walk = (n: React.ReactNode): void => {
      if (Array.isArray(n)) {
        const seen = new Set<string>();
        for (const c of n) {
          if (React.isValidElement(c) && c.key != null) { if (seen.has(c.key)) clashes.push(c.key); seen.add(c.key); }
          walk(c);
        }
      } else if (React.isValidElement(n)) walk((n.props as { children?: React.ReactNode }).children);
    };
    walk(compiler(text, peekMarkdownOptions(pieces)));
    expect(clashes).toEqual([]);
    const card = html(<PeekCard node={node(text)} anchors={[{ word: 'Chlorophyll', description: 'The green pigment.' }]} />);
    expect(card.match(/Chlorophyll/g)).toHaveLength(1);
    expect(card).toContain(' absorbs <strong>red and blue</strong> light, reflects green');
  });

  it('a host that passes renderContent still replaces the body', () => {
    const out = html(<PeekCard node={node(bullets)} anchors={[]} renderContent={() => <b>host</b>} />);
    expect(out).toContain('<b>host</b>');
    expect(out).not.toContain('<ul>');
  });
});
