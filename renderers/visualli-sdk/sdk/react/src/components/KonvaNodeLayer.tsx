// ─── KonvaNodeLayer ───────────────────────────────────────────────────────────
//
// One Konva <Shape> paints every visible idea. Culling uses the stage's live
// transform at draw time (so panning, which moves the stage directly without
// React state, never shows blank areas) and the idea's centred visual bounds
// (RBush above 200 ideas). Hit testing stays outside Konva (stage-level RBush).

import React, { useRef, useLayoutEffect, useMemo } from 'react';
import { KLayer as Layer, KShape as Shape } from '../konvaCompat';
import type Konva from 'konva';
import { CANVAS_STYLE, RBushSpatialIndex, ideaHighlight, layerBlooms, shadowsShown, intersectsViewport, nodeBounds, type FlatNode } from '@visualli/core';
import { useNodeStore } from '../stores/useNodeStore';
import { DEFAULT_DESIGN, type Design } from '../design/design';
import { useFontsEpoch } from '../design/runtime';
import { IDLE, drawIdea, type IdeaState } from '../design/drawing';
import { HoverTweens, type RevealClock, type Arrival } from '../design/choreography';
import { useFrames } from './useFrames';

const SPATIAL_INDEX_THRESHOLD = 200;
export interface KonvaNodeLayerProps {
  nodes?: FlatNode[];
  isTransitioning?: boolean;
  isDragging?: boolean;
  hoveredNodeId?: string | null;
  pressedNodeId?: string | null;
  selectedNodeId?: string | null;
  /** Idea with keyboard focus (accessible layer). */
  focusedNodeId?: string | null;
  design?: Design;
  /** The layer's arrival timeline (bloom). Omit for no arrival animation. */
  clock?: RevealClock;
  /** Touch layout (`.vi-map.is-touch`): the other ideas fade while one is peeked. */
  touch?: boolean;
  /** Idea whose peek (sheet) is open on touch. */
  peekedNodeId?: string | null;
  /**
   * Highlight mode (the design system's ideaHighlight): these ideas draw selected (ink outline, lift) and every other
   * idea dimmed, to the same opacity on desktop and touch. Omit or null for no highlight; an empty list while
   * `picking` dims every idea.
   */
  highlightedNodeIds?: readonly string[] | null;
  /** The host is picking ideas (for a group, a connector): an empty highlight list then dims every idea. */
  picking?: boolean;
  /** The idea whose title the host is editing in a field of its own: its label (text and category icon) isn't drawn
   *  (IdeaState.editingTitle). */
  editingTitleNodeId?: string | null;
}

const sameIds = (a: readonly string[] | null, b: readonly string[] | null): boolean => a === b || (!!a && !!b && a.length === b.length && a.every((id, i) => id === b[i]));

/** World-space rectangle currently visible in the stage. */
export function stageViewRect(stage: Konva.Stage) {
  const s = stage.scaleX() || 1;
  return { minX: -stage.x() / s, minY: -stage.y() / s, maxX: (stage.width() - stage.x()) / s, maxY: (stage.height() - stage.y()) / s };
}

export default function KonvaNodeLayer({
  nodes: propNodes,
  isDragging = false,
  hoveredNodeId = null,
  pressedNodeId = null,
  selectedNodeId = null,
  focusedNodeId = null,
  design = DEFAULT_DESIGN,
  clock,
  touch = false,
  peekedNodeId = null,
  highlightedNodeIds = null,
  picking = false,
  editingTitleNodeId = null,
}: KonvaNodeLayerProps) {
  const layerRef = useRef<Konva.Layer | null>(null);
  const fonts = useFontsEpoch();
  const storeNodes = useNodeStore((s) => s.nodes);
  const nodes: FlatNode[] = useMemo(() => propNodes ?? Array.from(storeNodes.values()), [propNodes, storeNodes]);

  // Spatial index over visual bounds. Rebuilt only when the node set changes; while dragging we draw everything.
  const index = useMemo(() => {
    if (nodes.length < SPATIAL_INDEX_THRESHOLD || isDragging) return null;
    const idx = new RBushSpatialIndex();
    idx.bulkLoad(nodes.map((n) => ({ nodeId: n.id, bounds: nodeBounds(n) })));
    return idx;
  }, [nodes, isDragging]);
  const byId = useMemo(() => (index ? new Map(nodes.map((n) => [n.id, n])) : null), [index, nodes]);

  // While an idea is peeked the others are dimmed (`.vi-node.is-dimmed`): unchanged by default, faded in the focus
  // themes and on touch — the design system's opacities (CANVAS_STYLE from css/spec.css).
  const highlighted = hoveredNodeId ?? peekedNodeId ?? selectedNodeId;
  const N = CANVAS_STYLE.node;
  const focusTheme = design.theme.startsWith('focus');
  // Highlight mode decides what is dimmed and selected instead, to its own opacity, whatever the theme or the input.
  const hlRef = useRef<readonly string[] | null>(null);
  if (!sameIds(hlRef.current, highlightedNodeIds)) hlRef.current = highlightedNodeIds; // a host's new array with the same ids isn't a change
  const hlIds = hlRef.current;
  const hlOn = ideaHighlight(hlIds, picking, '') !== null;
  const dimOpacity = hlOn ? N.highlightDimmedOpacity : focusTheme ? (touch ? N.dimmedOpacityFocusTouch : N.dimmedOpacityFocus) : touch ? N.dimmedOpacityTouch : N.dimmedOpacity;
  const dimOthers = hlOn || (highlighted !== null && dimOpacity !== 1);

  // Hover / press / select: the design system's lift and ring turn, tweened rather than snapped.
  const tweens = useRef(new HoverTweens()).current;
  const frames = useFrames(layerRef, () => clock?.active() || tweens.active());
  useLayoutEffect(() => {
    const raised = new Set<string>();
    if (hoveredNodeId) raised.add(hoveredNodeId);
    if (pressedNodeId) raised.add(pressedNodeId);
    if (selectedNodeId) raised.add(selectedNodeId);
    if (hlIds) for (const id of hlIds) raised.add(id); // highlighted ideas lift like selected ones
    if (tweens.set(raised, design.comfort.reducedMotion || !layerBlooms(nodes.length))) frames.run();
  }, [hoveredNodeId, pressedNodeId, selectedNodeId, hlIds, design.comfort.reducedMotion, layerBlooms(nodes.length), tweens, frames]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => clock?.subscribe(() => frames.run()), [clock, frames]);

  useLayoutEffect(() => { layerRef.current?.batchDraw(); }, [nodes, index, design, fonts, hoveredNodeId, pressedNodeId, selectedNodeId, focusedNodeId, isDragging, touch, peekedNodeId, hlIds, picking, editingTitleNodeId]);

  const sceneFunc = (ctx: { _context: CanvasRenderingContext2D }, shape: Konva.Shape) => {
    const stage = shape.getStage();
    if (!stage) return;
    const zoom = stage.scaleX() || 1;
    const view = stageViewRect(stage);
    let visible: FlatNode[];
    if (isDragging) visible = nodes;
    else if (index && byId) visible = index.query(view).map((id) => byId.get(id)!).filter(Boolean);
    else visible = nodes.filter((n) => intersectsViewport(n, view));

    const c = ctx._context;
    const m = c.getTransform();
    const opt = { shadows: !isDragging && shadowsShown(visible.length), k: Math.hypot(m.a, m.b), base: m, dimOpacity };
    const st: IdeaState = { ...IDLE };
    const now = performance.now();
    const arrival: Arrival = { alpha: 1, scale: 1, dx: 0, dy: 0 };
    const arriving = clock?.active(now) ?? false;
    for (let i = 0; i < visible.length; i++) {
      const n = visible[i]!;
      st.hovered = n.id === hoveredNodeId;
      st.pressed = n.id === pressedNodeId;
      const hl = hlOn ? ideaHighlight(hlIds, picking, n.id) : null;
      st.selected = n.id === selectedNodeId || hl === 'selected';
      st.focused = n.id === focusedNodeId;
      st.editingTitle = n.id === editingTitleNodeId;
      st.dimmed = hlOn ? hl === 'dimmed' : dimOthers && n.id !== highlighted;
      if (tweens.has(n.id)) { const p = tweens.progress(n.id, now); st.lift = p.lift; st.ring = p.ring; } else { st.lift = undefined; st.ring = undefined; }
      st.arrival = arriving && clock!.node(n.id, n.x, n.y, now, arrival) ? arrival : null;
      drawIdea(c, n, design, zoom, st, opt);
    }
    c.setTransform(m);
    c.globalAlpha = 1;
  };

  return (
    <Layer ref={layerRef} name="nodes" listening={false}>
      <Shape sceneFunc={sceneFunc} listening={false} perfectDrawEnabled={false} />
    </Layer>
  );
}
