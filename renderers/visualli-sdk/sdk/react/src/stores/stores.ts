// ─── A map's stores ───────────────────────────────────────────────────────────
// Every map keeps its view, its ideas, its selection and its render quality in stores of its own (CanvasStores), so
// two maps on one page never move or redraw each other. VisualliCanvas uses the page-wide stores unless it is given
// `stores` (VisualliRenderer gives each map its own). The hooks below read the stores of the map they are used inside
// (VisualliCanvas provides them to everything it renders, overlays included); outside any map they read the
// page-wide stores, and their getState / setState / subscribe always act on the page-wide stores.

import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import { createSelectionStore, createRenderConfigStore, selectionStore, renderConfigStore } from '@visualli/core';
import type { ISelectionStore, IRenderConfigStore } from '@visualli/core';
import { createViewportStore, type IViewportStore } from './useViewportStore';
import { createNodeStore, type INodeStore } from './useNodeStore';

export interface CanvasStores {
  viewport: StoreApi<IViewportStore>;
  nodes: StoreApi<INodeStore>;
  selection: StoreApi<ISelectionStore>;
  renderConfig: StoreApi<IRenderConfigStore>;
}

/** A new set of stores for one map: pass it to VisualliCanvas `stores` when a page shows more than one map. */
export function createCanvasStores(): CanvasStores {
  return { viewport: createViewportStore(), nodes: createNodeStore(), selection: createSelectionStore(), renderConfig: createRenderConfigStore() };
}

/** The page-wide stores: what VisualliCanvas uses without `stores`, and what the hooks read outside any map. */
export const pageStores: CanvasStores = { viewport: createViewportStore(), nodes: createNodeStore(), selection: selectionStore, renderConfig: renderConfigStore };

export const CanvasStoresContext = createContext<CanvasStores | null>(null);

/** The stores of the map this is used inside (the page-wide ones outside any map). */
export function useCanvasStores(): CanvasStores {
  return useContext(CanvasStoresContext) ?? pageStores;
}

type BoundHook<T> = {
  (): T;
  <U>(selector: (state: T) => U, equalityFn?: (a: U, b: U) => boolean): U;
} & StoreApi<T>;

function bind<K extends keyof CanvasStores>(key: K): BoundHook<CanvasStores[K] extends StoreApi<infer T> ? T : never> {
  type T = CanvasStores[K] extends StoreApi<infer S> ? S : never;
  const api = pageStores[key] as unknown as StoreApi<T>;
  const useBound = <U,>(selector?: (state: T) => U, equalityFn?: (a: U, b: U) => boolean) => {
    const store = useCanvasStores()[key] as unknown as StoreApi<T>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (useStore as any)(store, selector ?? ((s: T) => s), equalityFn);
  };
  return Object.assign(useBound, { getState: api.getState, setState: api.setState, subscribe: api.subscribe, getInitialState: (api as { getInitialState?: () => T }).getInitialState, destroy: (api as { destroy?: () => void }).destroy }) as unknown as BoundHook<T>;
}

export const useViewportStore = bind('viewport');
export const useNodeStore = bind('nodes');
export const useSelectionStore = bind('selection');
export const useRenderConfigStore = bind('renderConfig');
