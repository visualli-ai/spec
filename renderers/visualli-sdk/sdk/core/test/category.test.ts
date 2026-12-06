// Idea categories (the design system's geometry/category.ts): a node's optional `data.category` gives the idea its
// category's accent when it has no colour of its own, an icon row above its label (so it is sized taller) and an
// accessible name that leads with the category. A missing or unknown category is no category. The schema, the bindings
// and the design system name the same eight categories.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as DS_CAT from '../../../../../design-system/geometry/category';
import * as DS_IDEA from '../../../../../design-system/geometry/idea';
import {
  CATEGORIES, CATEGORY_HEAD_EM, CATEGORY_ORDER, TOPICS, approximateMeasure, blobProfile, categoryName, convertLayerToFlatNodes,
  ideaColor, ideaSize, parseVisualliFile, shapeOfLevel,
} from '../src/index';

const repo = resolve(__dirname, '../../../../..');
const read = (p: string) => readFileSync(p, 'utf8');

describe('generated category.ts is the design system, verbatim', () => {
  it('is byte-identical', () => {
    expect(read(resolve(__dirname, '../src/generated/geometry/category.ts'))).toBe(read(`${repo}/design-system/geometry/category.ts`));
  });
  it('re-exports the same data', () => {
    expect(CATEGORY_ORDER).toEqual(DS_CAT.CATEGORY_ORDER);
    expect(CATEGORIES).toEqual(DS_CAT.CATEGORIES);
  });
});

describe('the schema and the bindings name the design system\'s categories', () => {
  it('visualli.schema.json: data.category is optional and its enum is CATEGORY_ORDER, in order', () => {
    const schema = JSON.parse(read(`${repo}/visualli.schema.json`));
    const data = schema.definitions.Node.properties.data;
    expect(data.properties.category.enum).toEqual([...DS_CAT.CATEGORY_ORDER]);
    expect(data.required).not.toContain('category');
  });
  it('the schema\'s description names each category\'s accent', () => {
    const text: string = JSON.parse(read(`${repo}/visualli.schema.json`)).definitions.Node.properties.data.properties.category.description;
    for (const id of DS_CAT.CATEGORY_ORDER) expect(text).toContain(`${id} ${DS_CAT.CATEGORIES[id].accent}`);
  });
  it('the TypeScript bindings\' CATEGORIES give the same names and accents', () => {
    const ts = read(`${repo}/bindings/typescript/src/categories.ts`);
    for (const id of DS_CAT.CATEGORY_ORDER) expect(ts).toContain(`${id}: { name: '${DS_CAT.CATEGORIES[id].name}', accent: '${DS_CAT.CATEGORIES[id].accent}' }`);
  });
});

describe('colour: its own colour, else its category\'s accent, else sibling order', () => {
  it('a category with no colour takes its accent, whatever its position', () => {
    for (const id of CATEGORY_ORDER) for (const i of [0, 3, 9]) expect(ideaColor(undefined, i, id)).toEqual({ topic: CATEGORIES[id].accent, custom: null });
  });
  it('the idea\'s own colour always wins', () => {
    expect(ideaColor('teal', 0, 'person').topic).toBe('teal');
    expect(ideaColor('#faada5', 0, 'person')).toEqual({ topic: null, custom: { fill: '#faada5', ring: '#c38781' } });
  });
  it('a missing or unknown category leaves the rule as it was', () => {
    for (const c of [undefined, null, '', 'persons', 'idea']) expect(ideaColor(undefined, 2, c)).toEqual(ideaColor(undefined, 2));
  });
  it('any case and surrounding spaces still name the category', () => {
    expect(ideaColor(undefined, 0, ' Place ').topic).toBe('teal');
  });
});

describe('through the parser', () => {
  const meta = JSON.stringify({ type: 'meta', version: '0.1.1', title: 't', created: 'x', lastModified: 'x' });
  const layer = (nodes: Array<{ id: string; color?: string; category?: string }>) => JSON.stringify({
    type: 'layer', id: 'l0', level: 0, layout: 'radial', connections: [], containers: [],
    nodes: nodes.map(({ id, color, category }) => ({ id, position: { x: 0, y: 0 }, data: { label: 'Mahatma Gandhi', summary: '', ...(color ? { color } : {}), ...(category ? { category } : {}) } })),
  });
  const nodesOf = (...nodes: Array<{ id: string; color?: string; category?: string }>) => {
    const doc = parseVisualliFile([meta, layer(nodes)].join('\n'));
    return convertLayerToFlatNodes(doc.rootLayer!, doc);
  };

  it('keeps a known category on the idea, and drops an unknown one', () => {
    const [a, b, c, d] = nodesOf({ id: 'a' }, { id: 'b', category: 'person' }, { id: 'c', category: 'Event' }, { id: 'd', category: 'persons' });
    expect(a!.category).toBeUndefined();
    expect(b!.category).toBe('person');
    expect(c!.category).toBe('event');
    expect(d!.category).toBeUndefined();
  });
  it('colours: category accent unless the idea has a colour; uncategorized ideas keep sibling order', () => {
    const nodes = nodesOf({ id: 'a', category: 'person' }, { id: 'b', category: 'person', color: 'teal' }, { id: 'c' }, { id: 'd', category: 'nope' });
    expect(nodes.map((n) => n.topic)).toEqual(['coral', 'teal', TOPICS[2], TOPICS[3]]);
  });
  it('sizes a categorized idea with the icon row (idea.ts headEm), exactly as the design system does', () => {
    // The root (first) idea, then two siblings: one plain, one with a category.
    const [, plain, cat] = nodesOf({ id: 'root' }, { id: 'plain' }, { id: 'cat', category: 'place' });
    const profile = blobProfile(shapeOfLevel(0));
    const ds = DS_IDEA.ideaSize('node', 'Mahatma Gandhi', approximateMeasure, 1, profile, CATEGORY_HEAD_EM);
    expect({ width: cat!.width, height: cat!.height }).toEqual({ width: ds.width, height: ds.height });
    expect(ideaSize('node', 'Mahatma Gandhi', approximateMeasure, 1, profile, CATEGORY_HEAD_EM)).toEqual(ds);
    expect(cat!.height).toBeGreaterThan(plain!.height);
  });
});

describe('accessible name', () => {
  it('leads with the category\'s name, or is the label alone', () => {
    expect(categoryName('Mahatma Gandhi', 'person')).toBe('Person: Mahatma Gandhi');
    expect(categoryName('Mahatma Gandhi', undefined)).toBe('Mahatma Gandhi');
    expect(categoryName('Mahatma Gandhi', 'persons')).toBe('Mahatma Gandhi');
  });
});
