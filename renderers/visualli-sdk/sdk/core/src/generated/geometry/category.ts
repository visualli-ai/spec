// Generated from visualli.ai design-system/components/src/category.ts — do not edit here.
/* What kind of thing an idea is: its category. A `.visualli` file's node may carry `data.category`, one of eight
   category ids, written by a generator (Visualli's AI engine classifies each idea from its title and its map); people
   never set it by hand — renaming an idea asks the engine again. Every renderer reads it with these rules:
     - Color: an idea's own `data.color` wins; with none, its category's accent (CATEGORIES[id].accent); with neither,
       the sibling round-robin of color.ts (`categoryColor` returns the color to hand to `topicFor`).
     - Icon: a category's icon is drawn in `node-ink` above the label, centered, larger than the text (CATEGORY_ICON;
       idea.ts makes room for its row with `headEm`), so the kind of idea is seen first and still reads on a phone.
     - Zoomed out until the label is too small to read (detail.ts `labelDetail`), the icon is drawn alone, centred.
     - Its accessible name leads with the category's spoken name: "Person: Mahatma Gandhi".
   A missing or unknown category is no category: no icon, and color as before. Category is a SPEC field.
   Icon geometry is Lucide's (lucide 0.344.0, ISC license) on a 24×24 grid: draw it with stroke = currentColor, no fill,
   round caps and joins. No category icon is one Go deeper already draws (its section icons, Map, retry, arrows), nor a
   look-alike of one, so an icon means one thing on the map and in Go deeper. No dependencies beyond a type, so it can travel alone. */
import type { TopicName } from './color';

/** The eight categories, in a fixed order (the order of the Go deeper category table). */
export const CATEGORY_ORDER = ['concept', 'place', 'person', 'organization', 'event', 'work', 'process', 'claim'] as const;
export type CategoryId = (typeof CATEGORY_ORDER)[number];

export type CategoryInfo = {
  /** Spoken and shown name, in sentence case: leads the idea's accessible name ("Person: …"). */ name: string;
  /** The group it stands for (docs, legends). */ group: string;
  /** Its accent (one of color.ts TOPIC_ORDER): every idea of this category has it unless it names its own color. */ accent: TopicName;
  /** Its icon: a key of CATEGORY_ICONS (the Lucide icon of that name). */ icon: string;
};

/** The static category → accent and icon map. One accent per category, so ideas of one kind look alike across maps. */
export const CATEGORIES: Readonly<Record<CategoryId, CategoryInfo>> = {
  concept: { name: 'Concept', group: 'Concepts & systems', accent: 'sun', icon: 'puzzle' },
  place: { name: 'Place', group: 'Places & geography', accent: 'teal', icon: 'map-pin' },
  person: { name: 'Person', group: 'People & roles', accent: 'coral', icon: 'user' },
  organization: { name: 'Organization', group: 'Organizations & groups', accent: 'harbor', icon: 'building' },
  event: { name: 'Event', group: 'Events & eras', accent: 'berry', icon: 'flag' },
  work: { name: 'Work', group: 'Objects, works & tech', accent: 'amber', icon: 'box' },
  process: { name: 'Process', group: 'Processes & methods', accent: 'stone', icon: 'route' },
  claim: { name: 'Claim', group: 'Claims & decisions', accent: 'iris', icon: 'scale' },
};

/** One SVG element of an icon: its tag and attributes (24×24 grid). */
export type IconPart = [tag: 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon', attrs: Record<string, string>];

/** The category icons' geometry (Lucide 0.344.0, ISC), so a renderer can draw them without an icon library. */
export const CATEGORY_ICONS: Readonly<Record<string, IconPart[]>> = {
  puzzle: [['path', { d: 'M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z' }]],
  'map-pin': [['path', { d: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z' }], ['circle', { cx: '12', cy: '10', r: '3' }]],
  user: [['path', { d: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2' }], ['circle', { cx: '12', cy: '7', r: '4' }]],
  building: [['rect', { width: '16', height: '20', x: '4', y: '2', rx: '2', ry: '2' }], ['path', { d: 'M9 22v-4h6v4' }], ['path', { d: 'M8 6h.01' }], ['path', { d: 'M16 6h.01' }], ['path', { d: 'M12 6h.01' }], ['path', { d: 'M12 10h.01' }], ['path', { d: 'M12 14h.01' }], ['path', { d: 'M16 10h.01' }], ['path', { d: 'M16 14h.01' }], ['path', { d: 'M8 10h.01' }], ['path', { d: 'M8 14h.01' }]],
  flag: [['path', { d: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z' }], ['line', { x1: '4', x2: '4', y1: '22', y2: '15' }]],
  box: [['path', { d: 'M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z' }], ['path', { d: 'm3.3 7 8.7 5 8.7-5' }], ['path', { d: 'M12 22V12' }]],
  route: [['circle', { cx: '6', cy: '19', r: '3' }], ['path', { d: 'M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15' }], ['circle', { cx: '18', cy: '5', r: '3' }]],
  scale: [['path', { d: 'm16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z' }], ['path', { d: 'm2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z' }], ['path', { d: 'M7 21h10' }], ['path', { d: 'M12 3v18' }], ['path', { d: 'M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2' }]],
};

/** How the category icon is drawn. Sizes in em of the label's drawn size, so the icon grows and shrinks with the label. */
export const CATEGORY_ICON = {
  /** The icon's size, above the label: 1.5× the text, so it stays recognizable (≥ 14px) at the zooms a phone shows a
   *  whole map at, where the text is at its smallest readable size. */ sizeEm: 1.5,
  /** The space between the icon and the label's first line. */ gapEm: 0.12,
  /** Stroke width on the 24×24 grid: close to the label's own stroke weight (Kalam bold). */ stroke: 2.25,
  /** Drawn alone (the label too small to read): its size as a share of the idea's height. */ aloneShare: 0.42,
  /** While the title is being renamed, the icon stays above the text field at this opacity (it isn't part of the text). */ editingOpacity: 0.5,
} as const;

/** The height of the icon's row above the label, in em (icon and gap): idea.ts `headEm`. */
export const CATEGORY_HEAD_EM = CATEGORY_ICON.sizeEm + CATEGORY_ICON.gapEm;

/** The category a value names, or null (case and surrounding spaces don't matter; anything else is no category). */
export function categoryFrom(value: string | null | undefined): CategoryId | null {
  if (!value) return null;
  const c = value.trim().toLowerCase();
  return (CATEGORY_ORDER as readonly string[]).includes(c) ? (c as CategoryId) : null;
}

/** The color to resolve with color.ts `topicFor`: the idea's own color if it has one, else its category's accent,
 *  else undefined (the sibling round-robin). */
export function categoryColor(color: string | null | undefined, category: string | null | undefined): string | undefined {
  if (color && color.trim()) return color;
  const c = categoryFrom(category);
  return c ? CATEGORIES[c].accent : undefined;
}

/** The icon row above the label for an idea of this category, in em (0 for none): idea.ts ideaSize / labelLayout `headEm`. */
export function categoryHead(category: string | null | undefined): number {
  return categoryFrom(category) ? CATEGORY_HEAD_EM : 0;
}

/** The idea's accessible name: "Person: Mahatma Gandhi", or the label alone without a category. */
export function categoryName(label: string, category: string | null | undefined): string {
  const c = categoryFrom(category);
  return c ? `${CATEGORIES[c].name}: ${label}` : label;
}
