// Generated from visualli.ai design-system/components/src/interaction.ts — do not edit here.
/* How the canvas answers the pointer and the keyboard — the timing and rules behind the peek (an idea's summary)
   and terms (semantic anchors: an underlined word and its definition card). The look and the pop-in animation live
   in the CSS (.vi-fact, .vi-anchor, .vi-anchor-card); these are the behaviours, as data, so every renderer (VisualMap,
   the spec SDK on a canvas) opens and closes them alike. Times in ms. No dependencies, so it can travel alone. */

/** Terms (semantic anchors) in a peek's text. */
export const TERM = {
  /** Hovering the term this long opens its definition card… */ hoverOpen: 250,
  /** …which closes this long after the pointer leaves both the term and the card (moving between them keeps it open). */ hoverClose: 300,
  /** Only a mouse opens on hover; touch and pen open on tap. */ hoverPointers: ['mouse'] as readonly string[],
  /** A click, tap, Enter or Space pins the card open (hovering away doesn't close it); pressing again unpins and closes. */ clickPins: true,
  /** Escape closes the card and returns focus to the term; a press anywhere outside the term and its card closes it. */ escapeCloses: true, pressOutsideCloses: true,
  /** Opening by click or keyboard moves focus to the card's first link or button. */ focusCardOnOpen: true,
  /** The card is kept this far inside the viewport's left and right edges. */ viewportMargin: 8,
  /** The card's link to a source about the term. */ learnMoreLabel: 'Learn more',
} as const;

/** The peek: an idea's summary card on hover (pointer) or tap (touch). */
export const PEEK = {
  /** Hovering an idea opens its peek at once; it stays this long after the pointer leaves the idea (and while the
   *  pointer is over the peek itself), so the pointer can travel from the idea onto the card. */ hoverClose: 180,
} as const;

/** The touch peek: a bottom sheet with a grip. */
export const SHEET = {
  /** Dragging the grip down this far closes the sheet (or collapses it when expanded); up this far expands it. */ dismissDrag: 80, expandDrag: 40,
  /** Its height: this share of the map, at most `maxHeight` px; the map pans the chosen idea into the space above it. */ heightRatio: 0.42, maxHeight: 300,
} as const;

/** Zoom, pan and fit. */
export const VIEW = {
  /** Each zoom step multiplies or divides the zoom by this. */ zoomStep: 1.2,
  /** Zoom limits (the zoom-min / zoom-max tokens; the build checks they agree). */ zoomMin: 0.3, zoomMax: 5,
  /** Fit to view never enlarges a layer beyond this. */ fitMax: 1.1,
} as const;

/** Touch gestures on the map (any touch input — phones, tablets and touchscreen laptops alike; it follows the pointer
 *  in use, not the device, so a mouse or trackpad on the same laptop isn't affected). */
export const GESTURE = {
  /** Two fingers pinch to zoom the map's contents — ideas, connectors, containers and their labels — around the
   *  point between the fingers, within VIEW's limits. Controls, the depth trail, the peek, chat and the page never scale. */ pinchZoom: true,
  /** Moving both fingers pans the contents. */ twoFingerPan: true,
  /** One finger on the empty canvas pans the contents too, on every surface (VI-040). A host whose map sits inside a
   *  scrolling page can pass `gestures="cooperative"` to give one finger back to the page (two fingers then move the map). */ oneFingerPan: true,
  /** The pointers that pinch (PointerEvent.pointerType). */ pointers: ['touch'] as readonly string[],
  /** The map takes every touch gesture (touch-action: none), so the browser never zooms or scrolls under it. With
   *  `gestures="cooperative"` one finger scrolls the page (touch-action: pan-x pan-y); two fingers move the map. */ appTouchAction: 'none', embeddedTouchAction: 'pan-x pan-y',
  /** Press and move on the empty canvas to pan the contents - mouse, pen and one finger. A press that moves less than
   *  `panSlop` px is a click or a tap. */ dragPan: true,
  panPointers: ['mouse', 'pen', 'touch'] as readonly string[], panSlop: 6,
  /** Moving an idea starts once the press has moved this far (px), by pointerModeFor: a mouse ('hover') sooner, a finger
   *  or pen ('touch') later, so taps still work. */
  ideaDragSlop: { hover: 4, touch: 10 },
} as const;

/** Going back a layer without the trail (VI-040): double-click empty canvas (not while editing - there it adds an idea)
 *  or double-tap it. Never on an idea, a card, the trail or a control. At the top layer the
 *  map gives a small bump instead. A double-tap whose first tap closed a peek doesn't also go back. */
export const BACK = {
  /** Two taps this close in time (ms) and place (px) are a double-tap. */ doubleTapMs: 300, doubleTapPx: 32,
  /** The bump at the top layer (ms). */ bumpMs: 320,
} as const;

/** The zoom buttons (− % +) are for screens with a mouse or trackpad. On a touch-only screen (a phone, a tablet
 *  without a trackpad) people pinch to zoom, so the buttons stay out of the way: the spec CSS hides `.vi-map__ctrls`
 *  under `@media not all and (hover: hover) and (pointer: fine)`, and the design system's VisualMap reads the same query.
 *  A screen with any fine pointer (a touchscreen laptop, a tablet with a trackpad) keeps them. Pinch, wheel and keys
 *  zoom everywhere. */
export const CONTROLS = {
  /** Where the zoom buttons show: a screen whose main pointer is a mouse or trackpad (it hovers and is fine). Not a
   *  tablet with a stylus, which also has a fine pointer but is used by touch: there people pinch. */ zoomButtonsMedia: '(hover: hover) and (pointer: fine)',
} as const;

/** How the map changed layer, reported with onLayerPathChange so a host can keep browser history in step:
 *  'step-in' (an idea's rings or Step inside), 'trail', 'gesture' (double-click, double-tap), 'key' (Escape, Backspace), 'host' (the host set layerPath). */
export type LayerVia = 'step-in' | 'trail' | 'gesture' | 'key' | 'host';

/** The zoom after a pinch: the zoom at the start, scaled by how far the fingers spread, within VIEW's limits. */
export function pinchZoom(startZoom: number, startDistance: number, distance: number): number {
  const z = startZoom * (distance / Math.max(startDistance, 1));
  return Math.min(VIEW.zoomMax, Math.max(VIEW.zoomMin, z));
}

/** Keeps the map point that was under `from` under `to` when the scale changes from `s0` to `s1`: the new
 *  translation, given the old one (screen = world × s + t). Used to zoom around the fingers. */
export function zoomAround(t0: { x: number; y: number }, s0: number, s1: number, from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number } {
  const wx = (from.x - t0.x) / s0, wy = (from.y - t0.y) / s0;
  return { x: to.x - wx * s1, y: to.y - wy * s1 };
}

/** Framing a layer (fit to view): its ideas with room around them, and its container hulls with room for the name pill. */
export const FRAME = {
  /** Room beyond each idea's outermost ring (RINGS[2].scale, 1.3 × its half size): its stroke, hover lift and a little air. */ ring: 0.3, clearX: 16, clearY: 16,
  /** Room beyond each container hull for its dashed line and the name pill straddling it: at least `hullX` / `hullY`
   *  (a one-line pill), more when the pill reaches further (a 2 - 3 line name): half its largest drawn height plus
   *  `pillAir`. A pill on a side edge may reach further sideways; the framing doesn't reserve that. */ hullX: 24, hullY: 40, pillAir: 12,
} as const;
export type FrameBox = { x0: number; y0: number; x1: number; y1: number };

/** The box a layer is framed by: every idea (`rx` / `ry` its half size) and every container hull. A hull's `pillH` is
 *  its name pill's height at the largest drawn size (container.ts pillScaled at PILL.maxGrow). */
export function layerBounds(ideas: ReadonlyArray<{ x: number; y: number; rx: number; ry: number }>, hulls: ReadonlyArray<FrameBox & { pillH?: number }> = []): FrameBox {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of ideas) {
    const px = n.rx * (1 + FRAME.ring) + FRAME.clearX, py = n.ry * (1 + FRAME.ring) + FRAME.clearY;
    x0 = Math.min(x0, n.x - px); x1 = Math.max(x1, n.x + px); y0 = Math.min(y0, n.y - py); y1 = Math.max(y1, n.y + py);
  }
  for (const h of hulls) {
    const hy = Math.max(FRAME.hullY, (h.pillH ?? 0) / 2 + FRAME.pillAir);
    x0 = Math.min(x0, h.x0 - FRAME.hullX); x1 = Math.max(x1, h.x1 + FRAME.hullX); y0 = Math.min(y0, h.y0 - hy); y1 = Math.max(y1, h.y1 + hy);
  }
  if (!Number.isFinite(x0)) return { x0: -150, y0: -120, x1: 150, y1: 120 };
  return { x0, y0, x1, y1 };
}

/** Fit to view: the scale that shows `bounds` in an area of `width` × `height` (never beyond VIEW.fitMax), and the
 *  world point to centre. */
export function fitView(bounds: FrameBox, width: number, height: number): { scale: number; center: { x: number; y: number } } {
  const scale = Math.min(width / Math.max(1, bounds.x1 - bounds.x0), height / Math.max(1, bounds.y1 - bounds.y0), VIEW.fitMax);
  return { scale, center: { x: (bounds.x0 + bounds.x1) / 2, y: (bounds.y0 + bounds.y1) / 2 } };
}

/** Insets: room the host's chrome takes at each edge of the map (a docked Vault, a top bar, the Composer). */
export type FrameInsets = { top?: number; right?: number; bottom?: number; left?: number };
/** The smallest free area a map is ever fitted into, however much the insets take. */
export const FIT_ROOM = { minWidth: 200, minHeight: 160 } as const;

/** Fit to view inside insets. The map's canvas fills its whole frame - so the canvas itself and its chromatic immersion
 *  run behind the host's chrome (a docked Vault floats over the tinted canvas) - while the layer is fitted into the
 *  free area (the frame less the insets, never below FIT_ROOM) and centred in it. `screen`: where on the canvas the
 *  world `center` goes (screen = world × scale + translation); `room`: the free area's size. With no insets this is
 *  fitView, centred on the canvas. */
export function fitViewInset(bounds: FrameBox, width: number, height: number, insets: FrameInsets = {}): { scale: number; center: { x: number; y: number }; screen: { x: number; y: number }; room: { width: number; height: number } } {
  const top = insets.top ?? 0, right = insets.right ?? 0, bottom = insets.bottom ?? 0, left = insets.left ?? 0;
  const w = Math.max(FIT_ROOM.minWidth, width - left - right), h = Math.max(FIT_ROOM.minHeight, height - top - bottom);
  const { scale, center } = fitView(bounds, w, h);
  return { scale, center, screen: { x: left + w / 2, y: top + h / 2 }, room: { width: w, height: h } };
}

/** Where the peek card sits (pointer): beside the idea — right of it if it fits, else left — and level with it. */
export const PEEK_PLACEMENT = {
  /** Gap between the idea's outermost ring and the card. */ gap: 16,
  /** The card's width and the height kept clear below it. */ cardWidth: 300, cardHeight: 220,
  /** The card is raised this much above the idea's centre. */ raise: 70,
  /** Kept this far inside the map's edges. */ margin: 12,
} as const;

/** The peek card's top-left, in map (screen) pixels. `idea`: the idea's centre on screen and its on-screen half
 *  width with its outermost ring (`half`); `box`: the map's size. */
export function peekPosition(idea: { x: number; y: number; half: number }, box: { w: number; h: number }, card: { w: number; h: number } = { w: PEEK_PLACEMENT.cardWidth, h: PEEK_PLACEMENT.cardHeight }) {
  const P = PEEK_PLACEMENT, half = idea.half + P.gap;
  const right = idea.x + half + card.w < box.w - P.margin;
  return { left: right ? idea.x + half : Math.max(P.margin, idea.x - half - card.w), top: Math.min(Math.max(P.margin, idea.y - P.raise), box.h - card.h), side: right ? 'right' as const : 'left' as const };
}

/** The depth trail: each entry shows the idea that was stepped into — its title and a dot in its color (the same
 *  topic or custom color the idea is drawn in, including the sibling-order topic of an uncolored idea). The first
 *  entry is the map itself: a `stone` dot and the home glyph only (`rootLabel: 'icon'`) — no text, since a map's title
 *  usually repeats its centre idea's, which the next entry shows; its accessible name and tooltip are the map's title.
 *  The dot is the idea shape (shapeForLevel). */
export const TRAIL = { rootTopic: 'stone', rootLabel: 'icon', homeIconSize: 12, dotBox: 16, dotRadius: 6.4, stroke: 1.25, currentStroke: 1.75 } as const;

/** How an idea draws while a highlight is on (VisualMap `highlight`, or picking ideas for a group or a connector):
 *  `ids` are the highlighted ideas. A non-empty list: those are 'selected' and every other idea 'dimmed'. An empty list:
 *  every idea 'dimmed' while `picking` (nothing chosen yet), else no highlight (null). No list: null. */
export function ideaHighlight(ids: readonly string[] | null | undefined, picking: boolean, id: string): 'selected' | 'dimmed' | null {
  if (!ids) return null;
  if (ids.length) return ids.includes(id) ? 'selected' : 'dimmed';
  return picking ? 'dimmed' : null;
}

/** How an input answers: a mouse hovers (peeks and terms open on hover); touch and pen tap. Null for unknown pointers. */
export function pointerModeFor(pointerType: string): 'hover' | 'touch' | null {
  return pointerType === 'mouse' ? 'hover' : pointerType === 'touch' || pointerType === 'pen' ? 'touch' : null;
}

/** Whether a pointer of this type opens a term on hover (PointerEvent.pointerType). */
export function hoverOpensTerm(pointerType: string): boolean {
  return TERM.hoverPointers.includes(pointerType);
}

/** Canvas notes that teach the gestures (Canvas language › Navigation): lowercase Caveat, low in the map's free area. Each
 *  note is its phrases and what joins them, on one line when it fits; when it doesn't, it wraps between phrases (the
 *  separator ends the first line), never inside one. `peek`: how to read and enter an idea (the top layer); `back`: how to step back out (any deeper layer). */
export type HintNote = { parts: readonly string[]; sep: string };
export const GESTURE_HINTS: Readonly<Record<'hover' | 'touch', { peek: HintNote; back: HintNote }>> = {
  hover: { peek: { parts: ['hover an idea to read its summary', 'click it to step inside'], sep: ' · ' }, back: { parts: ['double-click the canvas', 'to step outside'], sep: ' ' } },
  touch: { peek: { parts: ['tap an idea to read its summary', 'tap again to step inside'], sep: ' · ' }, back: { parts: ['double-tap the canvas', 'to step outside'], sep: ' ' } },
};
/** narrow: a map this wide or less sets the note smaller (22px), so a phone's widest phrase still fits on one line. above: the gap between the note and
 *  the map's bottom inset (the host's chrome there: a chat dock, a footer), so it always sits just above it. room: how
 *  much the layer's fit keeps free above that inset while the host wants a note at this depth: just what the note takes
 *  (`above` and one 26px line; two 24px lines on a narrow map, where the phrases may wrap), since the layer's frame
 *  already leaves air under its ideas (FRAME) - so the note never lands on an idea and the map loses no more height. Kept while the note steps aside for a peek, so the map never jumps. */
export const HINT = { narrow: 560, above: 16, room: { wide: 42, narrow: 64 } } as const;
/** Which notes the host wants: 'always' (both, everywhere: a shared link), or each one on or off. A host that counts
 *  steps itself passes { top, inner }; one that doesn't gets the notes until learned (LEARN, hintsUntilLearned). */
export type HintsShown = 'always' | { top?: boolean; inner?: boolean };

/** The note to show at this depth (0 = the top layer), or null. Only when the map is idle with nothing open: no peek,
 *  term, panel or editing; the caller checks that. */
export function gestureHint(pointer: 'hover' | 'touch', depth: number, shown: HintsShown): HintNote | null {
  const words = GESTURE_HINTS[pointer];
  if (shown === 'always') return depth > 0 ? words.back : words.peek;
  if (depth > 0) return shown.inner ? words.back : null;
  return shown.top ? words.peek : null;
}

/** Until learned (VI-051): every map shows its notes until the reader has learned the way, unless the host says
 *  otherwise. after: the top note (read a summary, step inside) stops once they have stepped inside this many times,
 *  the inner note (step outside) once they have stepped back out this many times - by the trail, a double-click or
 *  double-tap, or a key. key: where a browser keeps the counts (localStorage), shared by every map on the same site, so
 *  a newcomer meets the notes on their first maps and someone who knows the way never sees them again. */
export const LEARN = { after: 3, key: 'visualli:learned-navigation' } as const;
/** How often the reader has stepped inside and back out. */
export type LearnedSteps = { stepIn: number; stepOut: number };
export const NOT_LEARNED: LearnedSteps = { stepIn: 0, stepOut: 0 };

/** The counts after a change of layer. A change the host made itself ('host': a link, the browser's Back) is not the
 *  reader stepping, so it never counts. */
export function learnedAfter(steps: LearnedSteps, via: LayerVia): LearnedSteps {
  if (via === 'host') return steps;
  return via === 'step-in' ? { ...steps, stepIn: steps.stepIn + 1 } : { ...steps, stepOut: steps.stepOut + 1 };
}

/** The notes still to show for these counts. */
export function hintsUntilLearned(steps: LearnedSteps): { top: boolean; inner: boolean } {
  return { top: steps.stepIn < LEARN.after, inner: steps.stepOut < LEARN.after };
}

/** Counts read back from storage: anything missing or broken is 0, so a reader never loses the notes by mistake. */
export function readLearned(raw: string | null): LearnedSteps {
  try {
    const v = JSON.parse(raw ?? '{}') as Partial<LearnedSteps> | null;
    return { stepIn: Math.max(0, Number(v?.stepIn) || 0), stepOut: Math.max(0, Number(v?.stepOut) || 0) };
  } catch {
    return NOT_LEARNED;
  }
}
