// Two maps on one page keep their own view, ideas and selection: moving, stepping into or selecting in one never moves
// or redraws the other. Each map's stores (createCanvasStores) reach everything it renders through CanvasStoresContext;
// outside any map, and through getState / setState, the exported hooks act on the page-wide stores.
// Rendered to static HTML in node (no browser): the public hooks are the seam, nothing is mocked.

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { FlatNode, NodeMap } from '@visualli/core';
import {
  CanvasStoresContext, createCanvasStores, pageStores, useCanvasStores,
  useNodeStore, useViewportStore,
} from '../src/stores/stores';

// The hooks pick their store with useCanvasStores(); static rendering shows a store's initial state through zustand's
// hook, so the reader reads the picked stores directly.
function Reader() {
  const { viewport, nodes, selection } = useCanvasStores();
  return <i>{`${viewport.getState().zoomLevel}|${nodes.getState().nodes.size}|${selection.getState().selectedId}`}</i>;
}
const inMap = (stores: ReturnType<typeof createCanvasStores>) =>
  renderToStaticMarkup(<CanvasStoresContext.Provider value={stores}><Reader /></CanvasStoresContext.Provider>);
const ideas = (n: number): NodeMap => new Map(Array.from({ length: n }, (_, i) => [`n${i}`, { id: `n${i}` } as FlatNode]));

describe('each map keeps its own stores', () => {
  it('zooming, loading ideas and selecting in one map leaves another as it was', () => {
    const a = createCanvasStores(), b = createCanvasStores();
    const before = inMap(b);
    a.viewport.getState().setFit(1, 0, 0);
    a.viewport.getState().setZoom(2);
    a.nodes.getState().setNodes(ideas(3));
    a.selection.getState().select('n1');
    expect(inMap(a)).toBe('<i>2|3|n1</i>');
    expect(inMap(b)).toBe(before);
  });

  it("a map's stores never touch the page-wide stores, and the hooks' getState is the page-wide one", () => {
    const pageZoom = pageStores.viewport.getState().zoomLevel;
    const a = createCanvasStores();
    a.viewport.getState().setFit(1, 0, 0);
    a.viewport.getState().setZoom(3);
    expect(pageStores.viewport.getState().zoomLevel).toBe(pageZoom);
    expect(useViewportStore.getState()).toBe(pageStores.viewport.getState());
    expect(useNodeStore.getState()).toBe(pageStores.nodes.getState());
  });

  it('outside any map the hooks read the page-wide stores (a host seeding them with setState still works)', () => {
    useNodeStore.setState({ nodes: ideas(2) });
    expect(renderToStaticMarkup(<Reader />)).toContain('|2|');
    useNodeStore.setState({ nodes: new Map() });
  });
});
