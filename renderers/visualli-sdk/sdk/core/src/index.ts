// ─── @visualli/core — Main Barrel Export ────────────────────────────────────
//
// Import from sub-paths for tree-shaking (e.g. `@visualli/core/layout`),
// or use the main barrel for convenience.

export * from './types/index.js';
export * from './layout/index.js';
export * from './parser/index.js';
export * from './constants/index.js';
export * from './viewport/index.js';
export * from './performance/index.js';
export * from './spatial/index.js';
export * from './stores/index.js';
export * from './utils/navigation.js';
export * from './rendering/culling.js';
export * from './config/index.js';
export * from './theme/index.js';

// The design system's choreography (layer reveal, step inside, back out, hover, reduced motion), verbatim.
export { MOTION, EASE, revealDelay, connectorDelay, revealTotal, bloomOffset, swapDelay, cssEase, ease as easeBezier, motionVars, revealSlot, layerBlooms, layerReveal } from './generated/geometry/motion.js';
export type { Bezier } from './generated/geometry/motion.js';
// Containers: the dashed hull around a group's ideas and where its name goes (a pill on the hull, placed clear of
// ideas, connectors and other names), verbatim from the design system's geometry/container.ts.
export { HULL, HULL_CLEAR, PILL, PILL_CHROME, pillLayout, pillScaled, containerHull, labelCandidates, placeContainerLabel, connectorSamples } from './generated/geometry/container.js';
export type { Hull, Box as LabelBox, LabelPlacement, LabelSide, Pt, PillSize } from './generated/geometry/container.js';
// How terms, the peek, the touch sheet, zoom, fit, the depth trail and going back a layer by gesture behave, and which colour an idea gets: the design
// system's geometry/interaction.ts and geometry/color.ts, verbatim. (Idea size and label growth, geometry/idea.ts, come
// through rendering/ideaSize.)
export { TERM, PEEK, SHEET, VIEW, GESTURE, BACK, FRAME, PEEK_PLACEMENT, TRAIL, pointerModeFor, hoverOpensTerm, pinchZoom, zoomAround, layerBounds, ideaHighlight, fitView, fitViewInset, FIT_ROOM, peekPosition, GESTURE_HINTS, HINT, gestureHint, LEARN, NOT_LEARNED, learnedAfter, hintsUntilLearned, readLearned } from './generated/geometry/interaction.js';
export type { FrameBox, FrameInsets, LayerVia, HintNote, HintsShown, LearnedSteps } from './generated/geometry/interaction.js';
// Level of detail: what an idea draws at the size it's seen, and when shadows are skipped (geometry/detail.ts, verbatim).
export { DETAIL, ideaDetail, shadowsShown, labelDetail } from './generated/geometry/detail.js';
export type { IdeaDetail, LabelDetail } from './generated/geometry/detail.js';
// Idea categories: what kind of thing an idea is (`data.category`), its accent, icon and accessible name (geometry/category.ts, verbatim).
export { CATEGORY_ORDER, CATEGORIES, CATEGORY_ICONS, CATEGORY_ICON, CATEGORY_HEAD_EM, categoryFrom, categoryColor, categoryHead, categoryName } from './generated/geometry/category.js';
export type { CategoryId, CategoryInfo, IconPart } from './generated/geometry/category.js';
export { TOPIC_ORDER, CUSTOM, IMMERSION, topicFor } from './generated/geometry/color.js';
