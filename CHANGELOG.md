# Changelog

## 0.2.25 — 2026-12-12

**Conforms to design system 0.3.13** (the sync that brings the spec subset from 0.3.11 to 0.3.13).

### Changed
- **Nothing a map shows or does.** The 0.3.13 sync changed only the version the generated design-system files name (`DESIGN_SYSTEM_VERSION` in `@visualli/core`, `SPEC_DESIGN_SYSTEM_VERSION` and the CSS headers in `@visualli/react`); the tokens and the spec CSS are the same as 0.3.11's. This release carries that version, so Visualli's clients that take the SDK's version (its browser extension among them) can ship a new one.

## 0.2.24 — 2026-12-08

**Conforms to design system 0.3.11** (the sync that brings `LEARN`, `learnedAfter`, `hintsUntilLearned`, `readLearned` and `LearnedSteps` to `geometry/interaction.ts`).

### Changed
- **Navigation notes are on by default, until learned** (`hints`, VisualliCanvas and VisualliRenderer): every map shows how to move around it - *hover an idea to read its summary · click it to step inside* on the top layer, *double-click the canvas to step outside* inside one (tap words on touch) - until the reader has stepped inside 3 times and back out 3 times. The counts are kept per browser (`localStorage` `visualli:learned-navigation`, shared by every map on the site), so a newcomer meets the notes on their first maps and someone who knows the way never sees them again; a change the host makes through `layerPath` never counts. **`hints={false}` turns them off** (before, leaving `hints` out did); `'always'` and `{ top, inner }` work as before.
- **The navigation note is centred under the map, not on the whole canvas** (`GestureHintNote`, VisualliCanvas): it sits between the host's left and right `insets` (beside a docked panel or sidebar), and its narrow size follows that room's width.
- **The navigation note reads well on every screen** (the 0.3.11 spec CSS): its lines are centred with the bulb leading the first, and on a narrow map its size follows the width, so each phrase stays whole on its own line down to a 320px phone. A host whose own chrome floats over the map's foot can hide it with `.vi-map__hint--tip` (the design system's `AppShell` does while open chat turns reach it).
- **Zoom controls are off by default** (`showControls`, VisualliCanvas and VisualliRenderer): the wheel, the trackpad, a pinch and ⌘ / Ctrl + − / + / 0 zoom anyway, so the − % + strip only took room from the map (no Visualli app shows it). **`showControls` (true) brings it back**, top-right or where `controlsPosition` puts it; `showControls={false}` still works and changes nothing.
- **`@visualli/core` exports** `LEARN`, `NOT_LEARNED`, `learnedAfter`, `hintsUntilLearned`, `readLearned` and the type `LearnedSteps` (the design system's rule, verbatim), for hosts that count steps themselves.

### Fixed
- **`VisualliRenderer` takes `hints` and `reveal`**, as its props documentation always said, and hands them to the canvas. Before, a map drawn through the renderer (an embed, a page loading a `.visualli` file) could never show the navigation note or arrive instantly. A test now checks that every prop the documentation lists is one the renderer takes.
- **The docs site's maps show the navigation note** (the default, until learned), the Try it out map and the small maps inside pages alike.

## 0.2.23 — 2026-12-07

**Conforms to design system 0.3.11** (the syncs that bring the navigation note's words and placement, `geometry/interaction.ts`, and its one-line layout, `.vi-map__hint--tip`).

### Fixed
- **`onLayerChange` once per step out**: stepping back out reported the change from inside a state updater, which React may run twice (it always does in development), so a host counting steps heard each step out twice. It is now reported once, like a step inside.

### Added
- **`hints`** (VisualliCanvas): a quiet note on how to move around the map, above the bottom inset, drawn as the design system's `.vi-map__hint--tip` (lightbulb, annotation face). On the top layer it says how to read an idea's summary and step inside; inside a layer, how to step outside, in the words of the reader's input (*hover an idea to read its summary · click it to step inside*, *double-click the canvas to step outside*; the touch words say tap and double-tap). `{ top, inner }` picks which of the two notes show, so a host can stop showing each once the reader has learned it; `'always'` shows both. Left out, there is no note, as before.
  - **Placement**: `HINT.above` (16px) over the bottom inset; one line beside the bulb when it fits, wrapping between its phrases (never inside one) when it doesn't; at `HINT.narrow` (560px) or less it is set at 22px. While a note is wanted at that depth, the fit keeps `HINT.room` free under the ideas - just what the note takes (42px wide, 64px narrow), since the layer's frame already leaves air under its ideas - so the note never covers an idea and the map loses no more height.
  - **Only when idle**: hidden while a peek, the touch sheet, the canvas menu or a change of layer is on screen.
- **`@visualli/core` exports** `GESTURE_HINTS`, `HINT`, `gestureHint` and the types `HintNote`, `HintsShown` (`geometry/interaction.ts`, verbatim); **`@visualli/react` exports** `GestureHintNote` for hosts that draw their own map.

## 0.2.22 — 2026-12-06

**Conforms to design system 0.3.8** (the sync that brings idea categories, `geometry/category.ts`, #85).

### Added
- **Idea categories: `data.category`.** A node may now say what kind of thing it is: one of `concept`, `place`, `person`, `organization`, `event`, `work`, `process`, `claim`. It is optional (every older file has none) and any other value is invalid (`visualli.schema.json`). How a file's categories are chosen is up to whoever writes it.
  - **Drawn as the design system draws it** (`geometry/category.ts`, verbatim): the category's icon in `node-ink` above the label, 1.5x the text, the idea sized to hold the row (`ideaSize` / `labelLayout` `headEm`); zoomed out until the label would be under 9px on screen, the icon alone, centred (`labelDetail`), unless the idea is hovered, selected or focused.
  - **Color**: an idea's own `color` still wins; with none, its category's accent (concept sun, place teal, person coral, organization harbor, event berry, work amber, process stone, claim iris); with neither, sibling order as before. The canvas, the immersion color and the depth trail follow it (`ideaColor(color, siblingIndex, category)`).
  - **Accessible name** leads with the category: "Person: Mahatma Gandhi".
  - A missing or unknown category is no category: the idea looks exactly as before.
- **`@visualli/core` exports** `CATEGORY_ORDER`, `CATEGORIES`, `CATEGORY_ICONS`, `CATEGORY_ICON`, `CATEGORY_HEAD_EM`, `categoryFrom`, `categoryColor`, `categoryHead`, `categoryName`, `labelDetail` and their types; `FlatNode.category`; `ideaColor` takes the category as an optional third argument.
- **`editingTitleNodeId`** (VisualliCanvas, VisualliRenderer): the idea whose title the host is editing. The canvas doesn't draw that idea's label, text or icon, so it never shows twice; the host's field shows the category's icon above it, muted (`CATEGORY_ICON.editingOpacity`), and sizes the idea with `categoryHead`.
- **The example map is now Apollo 11** (`examples/example.visualli`, shown on the docs home page): 43 ideas, five levels deep, every idea with a category and all eight used, with connectors and groups on every layer below the top. It replaces The Water Cycle. The smoke tests follow it.
- **Docs**: *Categories* in the specification says what each category stands for and the question it answers, why these eight, and how to choose one.
- **Bindings**: `data.category` in the TypeScript and Python models, and `CATEGORIES` / `categoryOf` (`category_of`) read from the design system. `make generate` fails if the schema's list and the design system's ever differ.

### Fixed
- **Several maps on one page no longer move each other.** Each map keeps its view, ideas, selection and render quality in stores of its own (`createCanvasStores()`, `useCanvasStores()`), and everything it renders reads them. `VisualliRenderer` gives every map its own; `VisualliCanvas` keeps the page-wide stores unless given `stores`, so a host that reads or seeds `useNodeStore` / `useViewportStore` with `getState` / `setState` works as before.
- **Ideas stay clear of the depth trail.** A map is framed centred as before; only when an idea would sit under the trail does the fit make room beside or below it (whichever keeps ideas larger), and only if every label stays readable. The trail is measured as it grows.

## 0.2.21 — 2026-12-05

**Conforms to design system 0.3.7** (no design-system change: an SDK-only fix).

### Fixed
- **A term in a peek's bullet is shown once, never repeated.** `PeekMarkdown` handed what `renderText` returned (the term buttons and the text around them, keyed 0, 1, ...) to markdown-to-jsx as-is, where it sits beside the bullet's other children (its **bold** text, also keyed 0, 1, ...). React warned of children with the same key and, on a re-render (hovering, panning), repeated or dropped them: a peek in the browser extension, on Chrome and Edge, showed *ChlorophyllChlorophyllChlorophyll...* in place of *Chlorophyll absorbs red and blue light, reflects green*. Each text node's decoration is now one element keyed by markdown-to-jsx's own `state.key`, so any host's `renderText` is safe. No API change; the test checks the element tree itself (`test/peekMarkdown.test.tsx`), which static HTML can't show.

## 0.2.20 — 2026-12-03

**Conforms to design system 0.3.7** (the sync that sets the Eraser's ring cursor through `--vi-eraser-cursor`, #82).

### Fixed
- **A press in a field on the map keeps the field's focus.** The map takes the keyboard focus on a press (for its keys) and left only buttons, links and inputs alone, so a press in a `textarea` (or a `select`, or editable text) a host puts on the map moved the focus to the map. On a phone each tap in such a field dropped the keyboard and the next brought it back, and no word in it could be selected (the Visualli web app's Summary sheet in edit mode). Fields keep their focus now (`input`, `textarea`, `select`, editable text, and what is inside them); a press anywhere else still focuses the map. The design system's rule (*Canvas language*, SPEC).

## 0.2.19 — 2026-12-01

**Conforms to design system 0.3.7** (the sync that draws a group name's lines one per line, #80).

### Fixed
- **A group's name is measured and drawn in the same face, and its pill always holds the text** (e.g. "this is a long name that i want to enter in this group"). The canvas pill now follows the design system's fix: in readable type the name is measured with the letter-spacing it is drawn with (`CANVAS_STYLE.group.readableLetterSpacing`, from `css/spec.css`; it was drawn and measured without, so the lines and the pill differed from the design system's), the face it is drawn in is asked for so the bold weight loads and every name is measured again when it arrives (the fit's pills too, which only waited for the first load), and the pill is as wide as its widest line really is at the size drawn, rounded up to whole pixels (a browser that rounds glyph advances makes text at a zoom a little wider than the same text at 100% scaled). It draws exactly the lines `pillLayout` decided, one `fillText` each, never wrapped again at any zoom. A name's spot is now chosen for the pill's largest drawn size (`PILL.maxGrow`), the size the hull is widened for, so at any zoom the pill stays on the straight part of its edge and clear of the ideas and connectors it was placed clear of.
## 0.2.18 — 2026-11-30

**Conforms to design system 0.3.7** (the sync that splits a group name's long word across lines, #78).

### Fixed
- **A group's name no longer runs out of its pill when it holds a word wider than a line** (a long URL, a name with no spaces, CJK text). The design system's `pillLayout` now splits such a word across lines - each line filled with as many characters as fit, never inside a character (an emoji, a combining mark) - so every line fits the pill, the pill is at most 420px wide, and past three lines the last line ends in an ellipsis. The canvas follows: `measurePill` / `drawPill` use the new lines (`PlacedPill.text` now has a space only where a line broke at one, none inside a split word), the hull widens to the pill and *Fit map to view* leaves its room, as before; the breaks never change while zooming. The DOM pill breaks long words with `overflow-wrap: anywhere`.
## 0.2.17 — 2026-11-30

**Conforms to design system 0.3.7** (the sync that brings highlight mode and the growing group name, #76).

### Added
- **Highlight mode: `highlightedNodeIds` and `picking` on `VisualliCanvas`** (and `VisualliRenderer`). Pass a list of idea ids and those ideas draw selected (ink outline, lift) while every other idea is dimmed to the spec's 0.35 (`.vi-map.has-highlight`), on desktop and touch alike, in every theme - the design system's `ideaHighlight`. `null` or omitted is off. While `picking` is true the canvas and its ideas show a crosshair cursor, set by the SDK on its own container (a host no longer needs `!important`), and an empty list dims every idea (nothing chosen yet). The map also carries `.has-highlight` and `.is-crosshair`. Hover and peek don't dim while a highlight is on. New exports from `@visualli/core`: `ideaHighlight`, `CANVAS_STYLE.node.highlightDimmedOpacity`.
- **Core exports** for the group name: `PILL`, `PILL_CHROME`, `pillLayout`, `pillScaled`, `PillSize`, and `FitContainer` (a container for the fit: its members and its name's pill at 1x).

### Changed
- **A group's name grows instead of being cut.** The pill grows with the name up to 420px, then wraps to at most three lines, with an ellipsis only past that (it was one line, cut at 420px). The hull widens so the pill stays inside it (symmetrically, enough for the pill at its largest drawn size, so hull and pill never change while zooming), the name is placed with the new size, and *Fit map to view* leaves the room a tall pill needs above and below the hull. Names of roughly 13 or more characters give a slightly wider hull than before. `measurePill` and `drawPill` follow it (`PlacedPill` gains `lines`); `calculateFitView` / `layerFrame` accept containers with a `pill`, which `VisualliCanvas` supplies. A name placed on a side edge (every top and bottom spot taken) can still reach past the hull and the framing, as before.
- **Ideas with a word too long for the widest idea** are sized better (design system `idea.ts`): the idea widens up to twice the widest when that fits the label and is not taller, instead of growing tall and lopsided.
## 0.2.16 — 2026-11-15

**Conforms to design system 0.3.7** (no design-system change: the peek's Markdown styles arrive with the next design-system sync; until then lists and bold use the browser's defaults inside the peek).

### Added
- **The peek renders Markdown.** A description that holds Markdown (bullets, bold, ...) now shows as such in the peek card and in the touch sheet, on every surface that draws the SDK's peek. One line of plain text renders as plain text, as before, and semantic-anchor terms still work, inside bullets and bold text too. The file format is unchanged: a description is still a string. Untrusted text is safe: raw HTML is shown as text, images are dropped, a `javascript:` link loses its href and links open in a new tab with `rel="noopener noreferrer nofollow"`. A host that passes `renderNodeContent` still replaces the whole body.
- **`PeekMarkdown`** is exported from `@visualli/react` (`<PeekMarkdown text renderText? />`; `renderText` is called for each text node, which is how the peek places its terms).

### Dependencies
- New: `markdown-to-jsx` (MIT, React elements, no `innerHTML`).

## 0.2.15 — 2026-11-13

**Conforms to design system 0.3.7** (no design-system change: the design system's map already turns the gesture off while editing).

### Added
- **`backGestures` on `VisualliCanvas` and `VisualliRenderer`.** `true` by default. Pass `false` while the host gives double-click or double-tap another meaning, such as an edit mode: then neither goes back a layer and the top layer doesn't bump, as the design system's map behaves while editing. The trail, Escape, Backspace and the canvas's Back menu still go back. Covers mouse, pen and touch alike (a host can't stop the touch double-tap from outside without blocking taps on the canvas).

## 0.2.14 — 2026-11-09

**Conforms to design system 0.3.7** (sync #61: `BACK`, the new `GESTURE` and the spec CSS for one-finger pan and the top-layer bump).

### Added
- **Go back a layer by double-click or double-tap (VI-040).** On the empty canvas, a **double-click** (mouse, pen) or a **double-tap** (touch) goes back one layer, as the trail, Escape and Backspace do. Never on an idea, the peek, the trail or the controls. A double-tap whose first tap closed the touch sheet doesn't also go back. At the top layer the map gives a small bump instead (none with reduced motion). Thresholds come from the design system's `BACK` (two taps within 300ms and 32px; 320ms bump), now exported from `@visualli/core` with `LayerVia`. Zooming still never changes layer.
- **`layerPath` and `onLayerPathChange` on `VisualliCanvas` and `VisualliRenderer`.** `layerPath` (layer ids from the root down) sets the layer: the map opens there and follows it when it changes - one step with the usual motion, otherwise straight there; a stale path stops at the deepest layer that still exists. `onLayerPathChange(path, via)` reports every change of layer (not the one the map opens on) with how it happened: `'step-in'`, `'trail'`, `'gesture'`, `'key'` or `'host'`. Together they let a host keep the browser's history in step with the map.
- **`gestures: 'page' | 'cooperative'` on `VisualliCanvas` and `VisualliRenderer`.** `'cooperative'` gives one finger back to a scrolling page (two fingers move and pinch the map).

### Changed
- **One finger pans every map by default (behaviour change for embeds).** From design system 0.3.7 the map takes every touch gesture (`touch-action: none`) unless it's `gestures="cooperative"`. Before, one finger scrolled the page unless `app` was set. **A map inside a scrolling page (an article, a docs page) should now pass `gestures="cooperative"`.** `app` is deprecated: `app={false}` still means `cooperative`, `app` (true) changes nothing. The docs embed and the loader use `cooperative`.
- **The zoom controls are − and + only.** The *Fit map to view* button is gone: people read its corner frame as full screen. Every layer still opens fitted, and ⌘ / Ctrl + 0 still fits. `ZoomControls` still draws Fit when it's given `onFit`; `VisualliCanvas` no longer passes it.

## 0.2.13 — 2026-11-06

**Conforms to design system 0.3.6** (no design-system change: its `VisualMap` already has `showControls`).

### Added
- **`showControls` on `VisualliCanvas` and `VisualliRenderer`.** `true` by default; `false` hides only the zoom / fit controls strip (`.vi-map__ctrls`), for small embeds where it takes too much room, such as the design system's inline MCP card. Wheel, pinch and keyboard zoom (⌘/Ctrl + = − 0) keep working. The playground takes `?controls=hidden`, and `npm run smoke` checks the strip is gone while the wheel and ⌘/Ctrl + 0 still work.

## 0.2.12 — 2026-11-02

**Conforms to design system 0.3.6** (the fit change below arrived with sync #56).

### Changed
- **Fit to view leaves no excess space.** An idea is framed by its outermost ring plus 16px (`FRAME.ring`, `clearX`, `clearY`) instead of a fixed 50/46px beyond its outline with a 150/120px minimum from its centre, so layers fill more of the canvas. Container hulls keep their room for the dashed line and the name pill; `fitMax` and `FIT_ROOM` are unchanged.

## 0.2.11 — 2026-10-23

**Conforms to design system 0.3.6.**

### Fixed
- **`VisualliCanvas` keeps the reader's place when the document changes.** Reloading the same map with new content (for example, ideas added under a node) no longer throws the reader back to the root layer. If every layer in the current trail still exists in the new document, the trail is rebuilt from the same layer ids (new layer objects, same labels and colours), the current layer stays, and the view refits once to frame the new content; `onLayerChange` isn't called. If any layer is missing, or on the first load, the canvas starts at the root as before. No new props.

## 0.2.10 — 2026-10-14

**Conforms to design system 0.3.6.**

### Added
- **`VisualliCanvas` `insets`.** Room the host's chrome takes at each edge (a docked panel, a top bar, a composer). The canvas - and its chromatic immersion - fills the whole frame, so the chrome floats over the map; fitting and centring use the free area: the first fit, the resize refit, *Fit map to view*, the view a layer returns to and the step-inside zoom. The canvas refits when the insets change (a panel docked or folded). Give it instead of starting the canvas after your chrome.
- **`calculateFitView(nodes, width, height, containers, insets)`** and `fitViewInset`, `FIT_ROOM`, `FrameInsets` from `@visualli/core`: the design system's fit inside insets. Without insets the fit is unchanged.

## 0.2.9 — 2026-10-14

**Conforms to design system 0.3.6.**

### Changed
- **Design system 0.3.6** (sync #52): the spec design system and the generated geometry now include `fitViewInset` and `FIT_ROOM` (interaction.ts). The SDK uses them from 0.2.10.

## 0.2.8 — 2026-10-11

### Added
- **Accents in the format and the bindings.** The eight named colors a node's `data.color` may name - teal, harbor, iris, berry, coral, amber, sun, stone - are now called **accents**, documented in `visualli.schema.json` and the spec page, and exported by both bindings: `ACCENTS`, the `Accent` type and `accent_of` / `accentOf` (`from visualli import ACCENTS`, `import { ACCENTS } from '@visualli/bindings'`). They're generated by `make generate` (`scripts/gen-bindings-accents.mjs`) from the design system's color rule (`design-system/geometry/color.ts`), never typed out; a test fails if the bindings or the schema drift from it. `data.color` stays a free string: an accent is drawn in the reader's palette and theme, any other color (e.g. a hex) exactly as given in every palette - generators should write accents. The SDK and design-system names (`topic-*` tokens, `TOPIC_ORDER`, `TopicName`) are unchanged for now; they move to *accent* in a later release.

### Fixed
- **Docs: custom colors aren't matched to an accent.** The React props page said free-form colors were "matched to the nearest" topic; they're drawn exactly as given (since 0.2.0). It also listed `chromaticImmersion` as off by default; it's on (since 0.2.4).

## 0.2.7 — 2026-10-11

**Conforms to design system 0.3.3.**

### Fixed
- **Fit to view follows the canvas when it changes size.** The fit was taken only when a layer opened, so after the canvas changed size (a window narrowed to phone width, a phone rotated, the host's layout around the map changing) the view kept the old size's fit. On a phone, ideas spilled off both edges, the zoom read 100% and "Fit map to view" stayed disabled. The view now behaves as the design system's VisualMap keeps it when its canvas resizes: the reader's zoom stays relative to the fit and their pan stays put on screen, so a fitted view stays fitted. SDK viewport plumbing only; nothing new from the design system. Tests: `layer.test.ts`, `refit.test.ts`; smoke test: `smoke:mobile` (a stepped-into layer fitted on desktop has the phone fit after the canvas narrows).

## 0.2.6 — 2026-10-11

**Conforms to design system 0.3.2** (inclusive palettes).

### Changed
- **Depth rings read at 3:1.** Each ring's halo is drawn at `RINGS[i].opacity` and its outline at the new `RINGS[i].strokeOpacity` (full strength); the SDK drew the whole ring at `opacity`, so in the light themes the "there is more inside" cue rendered at 1.1–1.4:1. Test: `rings.test.ts`.
- **Design-system tokens from 0.3.2**: Color-safe topic fills and Color-safe / High contrast statuses stay distinct for every color vision (7.5+ apart, CIEDE2000, with simulated protanopia, deuteranopia and tritanopia); the light themes' `topic-*-ring` colors are 3:1+ on the canvas.

## 0.2.5 — 2026-10-11

**Conforms to the design system's shape-aware labels** (geometry/idea.ts `labelLayout`, `wrapInShape`; geometry/blob.ts `blobProfile`).

### Added
- **One browser-support list, checked.** The oldest browsers with the full experience are Chrome 88, Edge 88, Firefox 85, Safari 16, Safari on iOS 16, Opera 75 and Samsung Internet 15 (`package.json` → `browserslist`; readable type's canvas letter spacing needs Chrome 99 / Firefox 115 / Safari 18.4). The getting-started page and the SDK README had two different tables (Chrome 80 vs 90, Safari 13.1 vs 14); both now show the same one. `npm run check:browsers` (in CI, after the build) fails if the CSS the SDK injects or its JavaScript (and Konva, react-konva, zustand) needs more than those browsers, or if the tables disagree.

### Fixed
- **The canvas could stay at 1920 × 1080 instead of its container's size** (on a phone: a 1920-wide stage, most of the map off-screen, no compact layout). Two causes, both fixed: with `visualliFile` the size observer was set up while the canvas showed its placeholder, before the container existed (it now attaches once the document is there); and every measurement waited for `requestAnimationFrame`, which a browser can delay or skip (a tab or frame it isn't painting), so the first size could be lost for good. It now measures right after layout and in the ResizeObserver callback itself. Smoke test: a map loaded from a file fits its container and follows it when the container resizes.
- **Themes reach the map's controls, peek and trail on browsers without `:where()`.** The design system's map-scoped tokens combined plain and `:where()` selectors in one rule, which older browsers drop whole (0.2.4). They now come as separate rules.
- **No container-query units in the SDK's layout rules**: the compact trail and term card use `--vi-map-w`, the map's width, which the canvas sets.
- **Idea labels never cross the outline.** The SDK wrapped a label at its normal size and then enlarged it for the zoom-out growth, so lines that just fit spilled past the blob. Labels now follow the design system's `labelLayout`: grown first, then wrapped inside the idea's own outline, each line as wide as the blob is at that line's height (`blobProfile`). Ideas are sized the same way (`ideaSize` with the blob's profile), so the SDK and the design system break every label identically.

## 0.2.4 — 2026-10-10

**Conforms to design system 0.3.0.**

### Changed
- **`konva` and `react-konva` are peer dependencies of `@visualli/react`** (`^9.3.6`, `^18.2.10`), like React. The app and the SDK now share one Konva: before, an app with its own Konva at another version got two copies, and Konva warned ("Several Konva instances detected") or drew wrongly. Install them with the SDK: `npm install @visualli/react konva react-konva` (npm 7+ adds missing peers by itself).
- **The SDK packages require each other at exactly their own version** (`@visualli/core`, `@visualli/bindings` were `"*"`, which could pair a react package with a different core). `scripts/update_version.py` keeps them in step on every release.
- **The SDK's tokens no longer reach the page either.** It injected `tokens.css`, whose variables sit on `:root` and bare `[data-theme]`, so on a host page that uses the same names (or its own `data-theme`) the SDK overrode them - on visualli.ai, the display font. It now injects `tokens/tokens.embed.css` from the design system: every rule on `.vi-map`, with the theme from `data-theme` on the map or any ancestor (the map's own wins). A test fails if anything injected selects outside `.vi-*`.
- **Chromatic immersion is on by default**, from the design system's `IMMERSION.defaultOn` (`chromaticImmersion` was `false`). Pass `chromaticImmersion={false}` to turn it off.
- **Gesture thresholds come from the design system**: tap vs pan uses `GESTURE.panSlop` (6px, unchanged); moving an idea starts at `GESTURE.ideaDragSlop` (4px mouse, 10px touch; was 5px for both).
- **The SDK no longer restyles the page around a map.** The design-system CSS it injects (`tokens.css` + `css/spec.css`) now styles `.vi-*` elements only: the focus ring, reduced motion and the dark `color-scheme` apply to the map's own elements, not to every element on the host page, and the type styles are prefixed (`.vi-text-body-sm`, `.vi-text-label`, …) so they can't collide with the host's class names. The SDK's empty-state and error messages use the prefixed classes. `TYPE_STYLES` keys are unchanged (`node-label`, `edge-label`, …).

## 0.2.0 — Visualli design system rendering

`@visualli/core` and `@visualli/react` 0.2.0 render a `.visualli` map exactly like the Visualli design system.
**Conforms to design system 0.2.0** (`design-system/manifest.json`; the version is exported as `DESIGN_SYSTEM_VERSION`).

### Added
- All 8 design-system themes (`light`, `dark`, `focus-*`, `colorsafe-*`, `contrast-*`) via the `theme` prop; family names (`focus`, `colorsafe`, `contrast`) and `'auto'` follow the reader. Forced-colors switches to the high-contrast theme (`respectForcedColors`).
- Comfort settings: `comfort={{ readableType, largerText, reducedMotion }}` (`reducedMotion: 'system'` follows the OS).
- Ideas are drawn with their topic's fill and ring colour, 3px stroke and the design system's rings (1.1 / 1.2 / 1.3); connectors use the design system's cubic curve, open arrowhead and `edge-gap`, with endpoints outside the real outline.
- Kalam (ideas), Caveat (connector labels) and Atkinson Hyperlegible Next (UI); the first draw waits for `document.fonts`.
- `controlsPosition` (`'top-right'` default, the design system's `.vi-map__ctrls` placement, opposite the depth trail; `'bottom-right'` moves the controls to the bottom corner, above the touch sheet while it's open).
- Peek, term definitions (the `semantic-anchors` extension), depth trail and canvas controls as DOM styled with the design system's CSS.
- Accessible DOM mirror of the visible ideas (Tab, Enter / Space), `Esc` to step out, `+` / `-` / `0` to zoom and fit.
- `@visualli/core`: `theme`, `rendering/nodeGeometry` and the design system's geometry (`blobPath`, `blobRadius`, `RINGS`, `edgePath`, `arrowPath`, `shapeForLevel`), `getSemanticAnchors`, `FlatNode.topic`, `MindMapConnection.style`.
- The design system's `LICENSE` and `NOTICE.md` ship inside both packages (`licenses/visualli-design-system/`); `@visualli/react` also ships `fonts/Caveat-Variable.ttf`.
- `npm run bench:compare` (`scripts/bench-compare.mjs`: this branch against `origin/main`, back to back on the same machine, a before / after table for the PR; `bench/results/README.md` explains the numbers), `npm run bench` / `scripts/bench.mjs`, `scripts/screenshots.mjs`, `scripts/smoke.mjs`; CI checks that generated files are current and that no colour, font or blob literal exists outside `src/generated/`.

- Choreography from the design system's `geometry/motion.ts` (copied verbatim into `@visualli/core`: `MOTION`, `EASE`, `revealDelay`, `connectorDelay`, `revealTotal`, `bloomOffset`, `swapDelay`, `cssEase`, `easeBezier`, `motionVars`), run on the canvas:
  - a layer arrives with ideas blooming in one by one in sibling order (scale from .55, starting half-way toward the layer's centre, ease-bloom), then connectors drawing from source to target (dashed ones fade in), while the layer settles from scale .94;
  - Step inside zooms the current layer toward the idea (scale 3.2, ease-zoom 500 ms) and fades it; Back out shrinks it toward the centre (scale .6, 220 ms); the layers swap at the design system's swap times (320 / 220 ms);
  - ideas lift (ease-bloom) and their rings turn and grow (ease-standard) over `duration-base` on hover, press and select, instead of snapping;
  - reduced motion: no zoom, the layers swap at once and the new one fades in together (120 ms). New `reveal="instant"` prop gives the same arrival without turning motion off. The map root carries `data-reveal` and `data-vi-reveal="running" | "idle"`.
  - For performance, layers of more than 30 ideas compress the stagger (ideas and connectors share slots), and layers of more than 150 ideas fade in together; hover lifts snap on layers of more than 150 ideas.
- `@visualli/core`: the design system's `geometry/container.ts`, copied verbatim (`HULL`, `containerHull`, `labelCandidates`, `placeContainerLabel`, `connectorSamples`; types `Hull`, `LabelBox`, `LabelPlacement`, `LabelSide`), with conformance tests against `design-system/`. `@visualli/react`: `KonvaContainerLabelLayer` (container names above ideas), `layoutContainers`, `measurePill`, `drawHull`, `drawPill`; `KonvaContainerLayer` takes the layer's `connections` so names avoid them. The generator reads the pill's size, box, colours and contrast border from `.vi-map__group-label` in `css/spec.css` (the label size now comes from its `font-size`, 26px, not the 22px `font` shorthand it overrides).
- Every rule module in `design-system/geometry/` is copied verbatim into `@visualli/core` (`scripts/gen-design-system.mjs` copies the whole folder, so new modules come along), with a byte-for-byte test per file. New from the design system: `geometry/interaction.ts` (`TERM`, `PEEK`, `SHEET`, `VIEW`, `pointerModeFor`, `hoverOpensTerm`) and `geometry/color.ts` (`TOPIC_ORDER`, `topicFor`, `topicFromName`), exported from `@visualli/core`.
- Terms (semantic anchors) in the peek behave as in the design system (`TERM`, new `TermAnchor`): a mouse opens a term's definition card after 250ms and it closes 300ms after the pointer leaves the term and its card; a click, Enter or Space pins it (pressing again closes); Escape closes it without stepping out of the layer and returns focus to the term; a press outside closes it; opening by click or keyboard moves focus into the card; the card stays 8px inside the viewport. Terms used to open on click only. The card's link reads *Learn more* (was *Know more*).
- The peek stays `PEEK.hoverClose` (180ms) after the pointer leaves an idea or the peek (was 150 / 100ms). The touch sheet follows `SHEET`: swipe the grip 80px down to close (or collapse), 40px up to expand (was 24px both ways); collapsed height 42% of the map, at most 300px (was half the map). Zoom steps by `VIEW.zoomStep` (×1.2) and stays within `VIEW` (0.3–5; the floor was 0.05); fit to view never enlarges a layer beyond `VIEW.fitMax` (1.1×), and zoom limits apply relative to the fit.
- `npm run smoke` checks the term rules in a real browser against `design-system/geometry/interaction.ts` (hover delay, close delay, pinning, Escape, *Learn more*), that zooming far in or out never changes layer and stops at `VIEW`'s limits, Backspace backing out, and ⌘ / Ctrl + = / 0.
- `scripts/smoke-motion.mjs` (`npm run smoke:motion`) checks the choreography in a real browser against the numbers in `design-system/geometry/motion.ts`.

### Fixed
- Touch: tapping an idea no longer shows the peek for a moment and closes it. Touch events were treated as non-primary presses (they carry no `button`), so a tap only reached the idea through the browser's compatibility mouse events, which also cleared the peek. Touch is now handled directly, compatibility mouse events after a tap are ignored, and the peek is pinned until dismissed.

### Added (responsive)
- Touch layout (`layout="auto" | "touch" | "pointer"`): the peek is the design system's bottom sheet (`.vi-fact--sheet`) with grip (tap or swipe to expand / collapse / close), close button, Step inside and an in-sheet term definition with Back. It stays open until dismissed (close, swipe down, tap on empty canvas, Esc, layer change) and the map scrolls so the tapped idea stays above it. Tapping the idea whose sheet is open steps inside (like the sheet's Step inside button).
- Container-width classes on the map root: `is-touch`, `is-compact` (< 560px), `is-medium` (< 900px). Compact collapses the depth trail to first / previous / current and caps label width; touch uses larger controls and lifts them above the sheet. Pointer devices keep the floating peek on hover. The layout follows input and size live (resize, rotate, switching between touch and mouse).

### Changed
- Colours, fonts, radii, motion and geometry are generated from `design-system/` at build time (`scripts/gen-design-system.mjs`); a token-only design-system change re-renders after `npm run build` with no code edits.
- Culling uses the idea's centred visual bounds (ideas were culled as if `x, y` were a top-left corner); the node layer culls from the live stage transform, so panning never shows blank areas.
- Ideas, connectors and container hulls are painted by one Konva shape per layer with cached `Path2D` outlines.
- The canvas follows `devicePixelRatio` (including changes while running). The old `pixelRatio={1}` prop had no effect on Konva's stage and is removed.
- Idea colours follow the design system's colour rule (`geometry/color.ts` → `topicFor`, copied verbatim): a topic name (`teal`, `Harbor`, any case) draws that topic (names were not recognised and fell back to a pseudo-random topic); an idea with no colour takes the topics in order by its position among its siblings, so siblings differ (was a pick hashed from the node id); any other colour is a custom colour, drawn as given (see *Design system 0.1.6* below). `topicFromName` and `topicFor` come from the design system.
- Containers follow the design system's `geometry/container.ts` (design system 0.1.1): the dashed hull is a fixed 150 / 125 beyond the member ideas' centres with radius-48 corners (was padding around the ideas' outlines with `radius-md`), and the group's name is a pill straddling the hull's edge — `topic-stone` fill, `topic-stone-ring` border (the contrast themes: `line-strong`, 2px), `node-ink` text in the note face at 26px × label scale, growing up to 1.3× when zoomed out like idea labels, one line with an ellipsis past 420px (was muted text at the frame's top-left corner). Its spot comes from `placeContainerLabel`: bottom centre when clear, else the candidate along the four edges that best avoids every idea (with its rings), every connector curve and the names placed before it. Names are painted on a layer above connectors and ideas, so nothing runs over them; placement uses the size at 100% so names don't hop while zooming, and follows dragged ideas.

- **No SDK-only effects**: the canvas does only what the design system defines.
  - Zooming no longer navigates: the wheel / trackpad / pinch zoom past 2.7× no longer steps into the nearest idea, and below 0.4× no longer steps out (with its 1s cooldown). Stepping inside and backing out are the design system's explicit actions — the idea, its peek, the depth trail, Escape or Backspace.
  - Every layer fits the same way, the root included (was a fixed 100% on the root, and 85% when coming back to it), with the design system's fit (see *Design system 0.1.6* below).
  - The peek shows at any zoom (it was hidden beyond 3× and below 0.3×).
  - Keyboard as the design system's canvas language: Escape or **Backspace** steps back out; **⌘ / Ctrl + = / − / 0** zoom in, out and fit (were plain + / − / 0).
  - The zoom / fit controls follow the design system's `.vi-map__ctrls`: **top-right**, opposite the depth trail (design system 0.2.0 settled its placement; the SDK has no placement rule of its own). `controlsPosition="bottom-right"` moves them to the bottom corner.
- Large layers and level of detail follow the design system (0.1.5): `geometry/motion.ts` → `largeLayer` / `layerReveal` (above 30 ideas the stagger shares 30 slots; above 150 the layer fades in together and hover lifts snap) and `geometry/detail.ts` (`ideaDetail`: body only under 24px on screen, a speck under 12px; `shadowsShown`: no shadows above 150 visible ideas). These were the SDK's own constants; they now come from the design system, with the same results.
- **Pinch to zoom** (the design system's `GESTURE`, `pinchZoom`, `zoomAround`): on any touch input, two fingers zoom the map's contents around the point between them, within `VIEW` (0.3–5), and pan as they move together; the depth trail, controls, peek and sheet never scale. A pinch never navigates and never ends as a tap, a pan or an idea drag. New prop `app` (on `VisualliRenderer` and `VisualliCanvas`): the map is the page and takes every touch gesture (the design system's `.vi-map.is-app`, `touch-action: none`); without it the map is embedded and one finger still scrolls the page. The Visualli web app should pass `app`. `npm run smoke:mobile` checks the pinch against `VIEW`.

- **Design system 0.1.6 / 0.1.7** — everything below is the design system's rule, copied verbatim (`geometry/idea.ts`, `color.ts`, `interaction.ts`, `container.ts`); the SDK only measures text and draws:
  - **Ideas fit their whole label** (`idea.ts` → `IDEA`, `ideaSize`): an idea starts at its base width (200; 240 for the centre of the root radial layer), widens in 20px steps until its label fits in 3 lines (up to 360 / 400), then grows taller — labels are never cut with an ellipsis. Sizes are measured with the real label face (Kalam bold, or the UI face with its tracking in readable type) at its largest drawn size, so an idea never changes size while zooming; larger text (Comfort) grows ideas. Was a width of `max(200, characters × 8 + 40)`, a fixed 148/200 aspect and a 3-line clamp with an ellipsis. `FlatNode` gains `kind`; `width` / `height` are the idea's size. `getNodesForLayer` / `convertLayerToFlatNodes` / `convertVisualliToFlatNodes` take `{ measure, labelScale }` (`@visualli/react` passes its canvas measurement, `ideaMeasure`).
  - **Labels grow when zoomed out** (`labelGrowth`): idea labels and container names up to 1.3×, connector labels up to 1.6×, never below their size. Connector labels used to keep about 18px on screen at any zoom (up to 32px world), which made them huge on a zoomed-out map.
  - **Custom colours are drawn as given** (`color.ts` → `customColor`): a colour that isn't a topic name is the idea's fill, with the fill × 0.78 as its ring (the `edge` token when it isn't 6-digit hex), in every theme. Was snapped to the nearest topic. `FlatNode.custom`; `ideaColor`, `ideaStyle`.
  - **Positions from the file**: ideas are placed where the file puts them (`node.position`); the SDK's radial / linear layouts and container formations apply only when a layer's ideas carry no positions (or all sit on one spot). Missing colours still take the topics in sibling order.
  - **Fit to view** (`interaction.ts` → `layerBounds`, `fitView`): every idea at its real size with room around it and every container hull with room for its name, never beyond 110%. Was the ideas' boxes with 15% padding, then × 0.8, and a 600 × 400 box for a single idea. `calculateFitView(nodes, w, h, containers?)`.
  - **Zoom relative to the fit**, as in the design system's map: the controls read 100% at fit, zoom stays within 30%–500% of the fit (buttons, keys, wheel and pinch), and Fit is disabled while the layer is already fitted. A layer whose fit is below 30% (a very large map) can now be fitted. The controls' labels are the design system's (*Fit map to view*, toolbar *Canvas*); − / + are no longer disabled at the limits.
  - **Peek placement** (`peekPosition`): beside the idea — right of it if it fits, else left — raised 70px, inside the map. Was centred above the idea.
  - **Depth trail** (`TRAIL`): the first entry is the map itself — its stone dot and the home glyph only, with the map's title as its accessible name and tooltip (design system 0.1.8, `TRAIL.rootLabel: 'icon'`; a map's title usually repeats its centre idea's, which read *⌂ The Water Cycle › The Water Cycle*); each next entry is the idea stepped into — its title and a dot in its own colour (its topic, its sibling-order topic, or its custom colour), the dot on the trail's dashed line. The canvas tint (`chromaticImmersion`) takes the same colour. Was 'Home' and a colour derived from a hash of the layer id when the idea had none.
  - **One shape for every idea** (design system 0.1.9, `blob.ts` → `SHAPE`, `shapeForLevel`): every idea at every depth has the map centre's outline, and the depth trail's dots take it too (deeper layers used to switch to other outlines). The other outlines stay in `BLOB_SHAPES`; `SHAPE` is exported from `@visualli/core`.
  - **Container hulls** grow for large ideas (`containerHull` with each member's half size, `HULL_CLEAR`); containers with `style: "none"` draw no hull or name.
  - **Dimming**: while an idea is peeked the others fade only in the focus themes (.4) and on touch (.6), as the design system's `.vi-node.is-dimmed`; elsewhere they stay as they are (was focus themes only).
  - **Cursors**: an idea shows the pointer; the canvas keeps the default cursor (was grab / grabbing).
  - The touch sheet's height is `SHEET` (42% of the map, at most 300px) when it scrolls the map to keep the idea in view (that step still used half the map).
  - Loading, empty and error screens are a still note: an idea's blob in a topic colour, a title and a line of text (the loading screen had its own pulsing animation).
- `examples/example.visualli` is re-spaced for full-size ideas (its positions were set for the old 200 × 80 boxes and overlapped once ideas fit their labels): the water cycle runs around its ring with every connector and label visible, and a few connections show how water moves between the stores (*melts into*, *flow into*, *springs feed*) and what drives evaporation (*heats*). It carries no colours, so every idea takes the design system's default: the topics in sibling order.

- `npm run lint` works again: `@visualli/core`, `@visualli/react` and the playground use the shared ESLint 9 flat config (`@visualli/eslint-config`), any finding fails (`--max-warnings 0`), CI runs it, and the existing findings are fixed (unused code, stale suppressions; the stage's hover handler reads `onNodeHover` through a ref, so it stays stable and always calls the latest callback). The generated design-system files are not linted.

### Removed
- SDK-only rules the design system now defines, or that nothing used: `topicForColor` (use `ideaColor`), `computeNodeTextWorldScale`, `computeNodeTextScreenScale`, `computeOverlayScale`, `computeEdgeLabelScale`, `NODE_LABEL_PADDING_X`, the `*_FONT_PX` constants (use `IDEA`, `labelGrowth`), `NODE_MIN_WIDTH`, `NODE_HEIGHT`, `NODE_PADDING`, `CHAR_WIDTH`, `TITLE_MAX_LENGTH`, `ZOOM_STEP`, `ZOOM_WHEEL_SENSITIVITY`, `ZOOM_NAV_IN_THRESHOLD`, `ZOOM_NAV_OUT_THRESHOLD`, `TEXT_LABEL_HIDE_BELOW_ZOOM` (labels follow the design system's level of detail), the pre-0.2 transition animator with its own timings and easings (`KonvaLayerTransitionAnimator`, `useKonvaLayerTransition`, `ANIMATION_DURATION`, `ANIMATION_PHASES`, `ZOOM_THRESHOLDS`, `COOLDOWN`, `OPACITY`, `TARGET_ZOOM`, `VIEWPORT_FRAMING`, the `easeIn*` / `easeOut*` / `createCubicBezier` easings — the design system's `MOTION` / `easeBezier` drive every animation), `CANVAS_STYLE.node.labelMaxLines`, `CANVAS_STYLE.node.dimmedOpacityHighlight` and `CANVAS_STYLE.edge.selectedStrokeWidth` (connector hover and selection exist only in the design system's editing mode). `nodeRadii` takes the idea (`{ width, height }`), not a width. `PeekCard` / `PeekSheet` take the idea's colour from the node (no `topic` prop); `NavStackEntry.topic` / `TrailEntry.topic` are now `paint` (`{ topic } | { custom }`).

### Deprecated
- `isDark` (use `theme`); `'light' | 'dark' | 'auto'` remain valid `theme` values for this release.

### Deprecated (animation)
- `useKonvaLayerTransition`, `KonvaLayerTransitionAnimator` / `konvaLayerTransitionAnimator`: no longer used by `VisualliCanvas` (its transitions now follow the design system's choreography); kept exported for one release.

### Removed
- `SketchyBoxKonva`; `DS_COLORS`, `DS_TYPOGRAPHY`, `DS_RADII`, `BRAND_COLORS`, `LEVEL_COLORS`, `SEMANTIC_COLORS`, `THEME_COLORS`, `CANVAS_COLORS`, `FONTS`, `FONT_SIZES`, `SPACING`, `getThemeBackground/Text/Border`, `darkenHexColor`, `getColorForLevel`, `COLOR_*` and `BORDER_WIDTH_*` / `CORNER_RADIUS` constants; `ALL_BLOB_SHAPES`, `ACTIVE_BLOB_TYPES`, `BLOB_LAYER_CONFIG`, `NODE_LAYER_CONFIG`, `BLOB_TEXT_OFFSETS`, `getBlobTypeForLayer`, `drawBlobPath`, `buildBlobPathData` (use the design system's `blobPath`, `RINGS`, `shapeForLevel`).
- Story Script, Playpen Sans, Nunito and Inter are no longer loaded by the SDK.

## 0.1.7
- `onNodeHover` on `VisualliCanvas`, exports for shapes and their functions.
