# 📐 Visualli Specification

Visualli uses **JSONL (JSON Lines)** as its primary interchange format. Each line in a `.visualli` file is a single JSON object representing exactly one entity: `Meta`, `Extension`, or `Layer`.

> **Single source of truth.** The formal validation rules are defined in [visualli.schema.json](https://github.com/visualli-ai/spec/blob/main/visualli.schema.json#Lvisualli.schema.json).
>
> **Reading the concepts first?** See [Concepts](concepts.md) for the mental model — infinite canvas, layers vs. levels, and the role of each entity.

## File Structure

A valid `.visualli` file is a sequence of JSON objects, separated by newlines (`\n`):

```
Meta        → required, exactly one, first line
Extension   → optional, zero or more, after Meta, before Layers
Layer       → required, one or more, after Meta/Extensions
```

```jsonl
{"type": "meta", ...}
{"type": "extension", ...}
{"type": "layer", ...}
{"type": "layer", ...}
```

### Minimal example

```jsonl
{"type": "meta", "version": "2.0", "title": "Example Map", "created": "2024-05-21T10:00:00Z", "lastModified": "2024-05-22T15:30:00Z"}
{"type": "layer", "id": "layer-1", "level": 0, "nodes": [{"id": "n1", "position": {"x": 0, "y": 0}, "data": {"label": "Root Node", "summary": "The starting point"}}]}
```

## Entity Relationships

How the top-level entities and their embedded components relate:

```mermaid
classDiagram
    %% Meta Information (Line 1)
    class meta {
        +type
        +version
        +title
        +created
    }

    %% Extension Entity (Lines 2..M - Optional)
    class extension {
        +type
        +id
        +data
    }

    %% Layer Entity (Lines M+1..N)
    class layer {
        +type
        +id
        +level
        +parentLayerId [0..1]
        +parentNodeId [0..1]
    }

    %% Node Entity (Embedded in Layer)
    class nodes {
        +id
        +position
        +data
    }

    %% Connection Entity (Embedded in Layer)
    class connections {
        +id
        +from
        +to
        +data
    }

    %% Container Entity (Embedded in Layer)
    class containers {
        +id
        +nodes
        +data
    }

    %% Relationships
    layer "1" *-- "*" nodes : contains
    layer "1" *-- "*" connections : contains
    layer "1" *-- "*" containers : contains
    
    %% Hierarchical Links
    layer ..> layer : parentLayerId (Child Layer -> Parent Layer)
    layer ..> nodes : parentNodeId (Layer attached to Node)
    
    %% Connection Links
    connections ..> nodes : from (references Node ID)
    connections ..> nodes : to (references Node ID)

    %% Container Links
    containers ..> nodes : nodes (groups Node IDs)
```

## Schema Definitions

### 1. Meta Object

Must be the **first line** of the file. Exactly one per file.

```typescript
interface Meta {
  type: "meta";
  version: string;       // e.g. "2.0"
  title: string;         // Project title
  created: string;       // ISO 8601 date
  lastModified: string;  // ISO 8601 date
}
```

### 2. Extension Object

Optional. Appears after `Meta` and before any `Layer` lines. Extensions add metadata or behavior without changes to the core schema (examples: semantic anchors, themes, visual-effects configuration).

```typescript
interface Extension {
  type: "extension";
  id: string;            // e.g. "semantic-anchors"
  data?: any[];          // Extension-specific payload
}
```

Example — a `semantic-anchors` extension that links terms to descriptions:

```json
{
  "type": "extension",
  "id": "semantic-anchors",
  "data": [
    { "word": "atmosphere",
      "description": "The envelope of gases surrounding the earth or another planet.",
      "knowMoreUrl": null },
    { "word": "water circulation",
      "description": "The continuous movement of water on, above and below the surface of the Earth.",
      "knowMoreUrl": null }
  ]
}
```

### 3. Layer Object

The core content unit — each `Layer` line is a self-contained slice of the document.

```typescript
interface Layer {
  type: "layer";
  id: string;                       // Unique layer ID
  level: number;                    // Depth in the hierarchy (0 = root)
  parentLayerId?: string;           // Parent layer ID (absent for root layers)
  parentNodeId?: string;            // Node in the parent layer this layer attaches to
  layout?:
    | "radial"
    | "linear-horizontal"
    | "linear-vertical";
  nodes?: Node[];
  connections?: Connection[];
  containers?: Container[];
}
```

`layout` describes how nodes are positioned across the whole layer. It differs from `Container.data.formation`: layout positions *all* nodes in the layer relative to the parent node, while formation arranges only the nodes inside a specific container.

| `Layer.layout` | When to use |
|---|---|
| `radial` | Peer categories radiating from a parent node — the common default for branches with no inherent order. |
| `linear-horizontal` | Chronological sequences, timelines, ordered progressions, geographic or alphabetical flows. |
| `linear-vertical` | Priority ordering, ranked lists, ranked hierarchy, or steps in a process. |

---

### 3.1 Node Object (embedded in Layer)

A discrete unit of information, positioned at `(x, y)` on the canvas.

```typescript
interface Node {
  id: string;
  position: { x: number; y: number };
  data: {
    label: string;
    summary?: string;
    color?: string;    // an accent ("teal", "sun", …) or any CSS color ("#b7e7f3")
    category?: "concept" | "place" | "person" | "organization" | "event" | "work" | "process" | "claim";
  };
}
```

| Attribute | Value | When to use |
|---|---|---|
| `Node.data.color` | An **accent** - `teal`, `harbor`, `iris`, `berry`, `coral`, `amber`, `sun` or `stone` (any case) - or any other CSS color (`#b7e7f3`, `red`, `hsl(...)`). Omit it to let renderers vary siblings, or to let the idea's category choose. | Visually distinguish sibling ideas. Prefer accents. |
| `Node.data.category` | Optional. What kind of thing the idea is: one of `concept`, `place`, `person`, `organization`, `event`, `work`, `process`, `claim`. Any other value is invalid. | Say what kind of thing an idea is, so readers recognize it at a glance (see *Categories* below). Leave it out when none fits: an idea without one, and every older file, is drawn as ideas always are. |

**Accents or your own colors.** An accent is drawn in the reader's palette and theme: every renderer has a fill and a ring for each accent in Standard, Focus, Color-safe and High contrast, light and dark, so the map stays readable for every eye. Any other color is yours: it's drawn exactly as given, with a slightly darker ring, in every palette - it doesn't change with the reader's settings. With no color, renderers give siblings different accents in turn (by their order in the layer). Generators should write accents; the bindings export them as `ACCENTS` (`from visualli import ACCENTS`, `import { ACCENTS } from '@visualli/bindings'`), read from the design system's color rule.

**Every accent in every theme.** The names `data.color` accepts, each drawn as an idea on that theme's canvas, in the fill and ring renderers use there.

<table>
<thead>
<tr><th rowspan="2">Accent</th><th colspan="2">Standard</th><th colspan="2">Focus</th><th colspan="2">Color-safe</th><th colspan="2">High contrast</th></tr>
<tr><th>Light</th><th>Dark</th><th>Light</th><th>Dark</th><th>Light</th><th>Dark</th><th>Light</th><th>Dark</th></tr>
</thead>
<tbody>
<tr><td><code>teal</code></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="teal, Standard light"><title>teal, Standard light: #87f2f8</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#87f2f8" stroke="#00949c" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="teal, Standard dark"><title>teal, Standard dark: #87f2f8</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#87f2f8" stroke="#0fc5cd" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f4f2ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="teal, Focus light"><title>teal, Focus light: #bce8ea</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bce8ea" stroke="#2c9298" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#12141c"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="teal, Focus dark"><title>teal, Focus dark: #bce8ea</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bce8ea" stroke="#71bdc1" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="teal, Color-safe light"><title>teal, Color-safe light: #bbeec1</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bbeec1" stroke="#389754" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="teal, Color-safe dark"><title>teal, Color-safe dark: #bbeec1</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bbeec1" stroke="#69c27e" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#ffffff"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="teal, High contrast light"><title>teal, High contrast light: #87f2f8</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#87f2f8" stroke="#006b70" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#000000"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="teal, High contrast dark"><title>teal, High contrast dark: #87f2f8</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#87f2f8" stroke="#64eff7" stroke-width="1.5"/></svg></td></tr>
<tr><td><code>harbor</code></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="harbor, Standard light"><title>harbor, Standard light: #bcdbff</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bcdbff" stroke="#4386c5" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="harbor, Standard dark"><title>harbor, Standard dark: #bcdbff</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bcdbff" stroke="#73aceb" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f4f2ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="harbor, Focus light"><title>harbor, Focus light: #c9d9ec</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#c9d9ec" stroke="#5d85af" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#12141c"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="harbor, Focus dark"><title>harbor, Focus dark: #c9d9ec</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#c9d9ec" stroke="#8cabce" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="harbor, Color-safe light"><title>harbor, Color-safe light: #9bc9ef</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#9bc9ef" stroke="#1d84b9" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="harbor, Color-safe dark"><title>harbor, Color-safe dark: #9bc9ef</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#9bc9ef" stroke="#5eade2" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#ffffff"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="harbor, High contrast light"><title>harbor, High contrast light: #bcdbff</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bcdbff" stroke="#0e599d" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#000000"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="harbor, High contrast dark"><title>harbor, High contrast dark: #bcdbff</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bcdbff" stroke="#b0d5fe" stroke-width="1.5"/></svg></td></tr>
<tr><td><code>iris</code></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="iris, Standard light"><title>iris, Standard light: #e0c8fe</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0c8fe" stroke="#9570c1" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="iris, Standard dark"><title>iris, Standard dark: #e0c8fe</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0c8fe" stroke="#b691e1" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f4f2ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="iris, Focus light"><title>iris, Focus light: #d9cfe8</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#d9cfe8" stroke="#8e76aa" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#12141c"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="iris, Focus dark"><title>iris, Focus dark: #d9cfe8</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#d9cfe8" stroke="#ae9bc6" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="iris, Color-safe light"><title>iris, Color-safe light: #d7a9c7</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#d7a9c7" stroke="#ae5d94" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="iris, Color-safe dark"><title>iris, Color-safe dark: #d7a9c7</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#d7a9c7" stroke="#d383b9" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#ffffff"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="iris, High contrast light"><title>iris, High contrast light: #e0c8fe</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0c8fe" stroke="#683b92" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#000000"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="iris, High contrast dark"><title>iris, High contrast dark: #e0c8fe</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0c8fe" stroke="#dcbfff" stroke-width="1.5"/></svg></td></tr>
<tr><td><code>berry</code></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="berry, Standard light"><title>berry, Standard light: #ffbdc4</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffbdc4" stroke="#cc5b6d" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="berry, Standard dark"><title>berry, Standard dark: #ffbdc4</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffbdc4" stroke="#eb798a" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f4f2ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="berry, Focus light"><title>berry, Focus light: #edc6c9</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#edc6c9" stroke="#b26c75" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#12141c"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="berry, Focus dark"><title>berry, Focus dark: #edc6c9</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#edc6c9" stroke="#cc8e95" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="berry, Color-safe light"><title>berry, Color-safe light: #e7a692</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e7a692" stroke="#c05a36" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="berry, Color-safe dark"><title>berry, Color-safe dark: #e7a692</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e7a692" stroke="#e37a55" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#ffffff"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="berry, High contrast light"><title>berry, High contrast light: #ffbdc4</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffbdc4" stroke="#96173a" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#000000"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="berry, High contrast dark"><title>berry, High contrast dark: #ffbdc4</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffbdc4" stroke="#feb3bb" stroke-width="1.5"/></svg></td></tr>
<tr><td><code>coral</code></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="coral, Standard light"><title>coral, Standard light: #ffc7b2</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffc7b2" stroke="#c56741" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="coral, Standard dark"><title>coral, Standard dark: #ffc7b2</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffc7b2" stroke="#ea8962" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f4f2ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="coral, Focus light"><title>coral, Focus light: #eecec1</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#eecec1" stroke="#ae725b" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#12141c"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="coral, Focus dark"><title>coral, Focus dark: #eecec1</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#eecec1" stroke="#cd9884" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="coral, Color-safe light"><title>coral, Color-safe light: #f5c893</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#f5c893" stroke="#b27212" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="coral, Color-safe dark"><title>coral, Color-safe dark: #f5c893</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#f5c893" stroke="#db9840" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#ffffff"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="coral, High contrast light"><title>coral, High contrast light: #ffc7b2</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffc7b2" stroke="#923400" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#000000"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="coral, High contrast dark"><title>coral, High contrast dark: #ffc7b2</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffc7b2" stroke="#ffbea5" stroke-width="1.5"/></svg></td></tr>
<tr><td><code>amber</code></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="amber, Standard light"><title>amber, Standard light: #ffcf9d</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffcf9d" stroke="#b97201" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="amber, Standard dark"><title>amber, Standard dark: #ffcf9d</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffcf9d" stroke="#e29737" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f4f2ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="amber, Focus light"><title>amber, Focus light: #eed4ba</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#eed4ba" stroke="#a67947" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#12141c"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="amber, Focus dark"><title>amber, Focus dark: #eed4ba</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#eed4ba" stroke="#c9a176" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="amber, Color-safe light"><title>amber, Color-safe light: #a6edff</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#a6edff" stroke="#1092af" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="amber, Color-safe dark"><title>amber, Color-safe dark: #a6edff</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#a6edff" stroke="#5bbdda" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#ffffff"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="amber, High contrast light"><title>amber, High contrast light: #ffcf9d</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffcf9d" stroke="#7e4d00" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#000000"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="amber, High contrast dark"><title>amber, High contrast dark: #ffcf9d</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffcf9d" stroke="#ffc78a" stroke-width="1.5"/></svg></td></tr>
<tr><td><code>sun</code></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="sun, Standard light"><title>sun, Standard light: #ffea94</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffea94" stroke="#a18600" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="sun, Standard dark"><title>sun, Standard dark: #ffea94</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffea94" stroke="#d8b70a" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f4f2ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="sun, Focus light"><title>sun, Focus light: #f4eac1</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#f4eac1" stroke="#98883f" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#12141c"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="sun, Focus dark"><title>sun, Focus dark: #f4eac1</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#f4eac1" stroke="#c9b97a" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="sun, Color-safe light"><title>sun, Color-safe light: #fbf494</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#fbf494" stroke="#938e00" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="sun, Color-safe dark"><title>sun, Color-safe dark: #fbf494</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#fbf494" stroke="#c9bf37" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#ffffff"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="sun, High contrast light"><title>sun, High contrast light: #ffea94</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffea94" stroke="#7a6600" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#000000"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="sun, High contrast dark"><title>sun, High contrast dark: #ffea94</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffea94" stroke="#ffe26d" stroke-width="1.5"/></svg></td></tr>
<tr><td><code>stone</code></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="stone, Standard light"><title>stone, Standard light: #e0dacf</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0dacf" stroke="#8b8272" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="stone, Standard dark"><title>stone, Standard dark: #e0dacf</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0dacf" stroke="#b4a999" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f4f2ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="stone, Focus light"><title>stone, Focus light: #dddad5</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#dddad5" stroke="#8b8272" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#12141c"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="stone, Focus dark"><title>stone, Focus dark: #dddad5</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#dddad5" stroke="#b4a999" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#f6f3ee"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="stone, Color-safe light"><title>stone, Color-safe light: #dbdbdb</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#dbdbdb" stroke="#898284" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#0f1220"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="stone, Color-safe dark"><title>stone, Color-safe dark: #dbdbdb</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#dbdbdb" stroke="#b1a8aa" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#ffffff"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="stone, High contrast light"><title>stone, High contrast light: #e0dacf</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0dacf" stroke="#63594b" stroke-width="1.5"/></svg></td><td class="vi-accents__cell" style="background:#000000"><svg viewBox="0 0 28 22" width="28" height="22" role="img" aria-label="stone, High contrast dark"><title>stone, High contrast dark: #e0dacf</title><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0dacf" stroke="#ddd3c2" stroke-width="1.5"/></svg></td></tr>
</tbody>
</table>

**Categories.** `category` says what kind of thing an idea is, so a reader knows it before reading its title, and every person, place or event looks alike in every map. An idea with a category is drawn with that category's icon above its label (the icon alone, centred, when the map is zoomed out too far to read the label), takes the category's accent when it has no `color` of its own, and is announced with the category first ("Person: Neil Armstrong").

| Category | Stands for | Answers | In the example map | Accent | Icon |
|---|---|---|---|---|---|
| `concept` | Concepts & systems | **What is it?** | Lunar geology | <span class="vi-accent"><svg class="vi-accent-swatch" viewBox="0 0 28 22" width="28" height="22" aria-hidden="true"><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffea94" stroke="#a18600" stroke-width="1.5"/></svg> sun</span> | <svg class="vi-category-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="puzzle"><title>puzzle</title><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z"/></svg> |
| `place` | Places & geography | **Where?** | Sea of Tranquility | <span class="vi-accent"><svg class="vi-accent-swatch" viewBox="0 0 28 22" width="28" height="22" aria-hidden="true"><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#87f2f8" stroke="#00949c" stroke-width="1.5"/></svg> teal</span> | <svg class="vi-category-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="map pin"><title>map pin</title><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg> |
| `person` | People & roles | **Who?** | Neil Armstrong | <span class="vi-accent"><svg class="vi-accent-swatch" viewBox="0 0 28 22" width="28" height="22" aria-hidden="true"><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffc7b2" stroke="#c56741" stroke-width="1.5"/></svg> coral</span> | <svg class="vi-category-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="user"><title>user</title><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> |
| `organization` | Organizations & groups | **Who, together?** | NASA, the crew | <span class="vi-accent"><svg class="vi-accent-swatch" viewBox="0 0 28 22" width="28" height="22" aria-hidden="true"><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#bcdbff" stroke="#4386c5" stroke-width="1.5"/></svg> harbor</span> | <svg class="vi-category-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="building"><title>building</title><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg> |
| `event` | Events & eras | **When? What happened?** | The landing, the Space Race | <span class="vi-accent"><svg class="vi-accent-swatch" viewBox="0 0 28 22" width="28" height="22" aria-hidden="true"><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffbdc4" stroke="#cc5b6d" stroke-width="1.5"/></svg> berry</span> | <svg class="vi-category-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="flag"><title>flag</title><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg> |
| `work` | Objects, works & tech | **What was made?** | Saturn V, Kennedy's speech | <span class="vi-accent"><svg class="vi-accent-swatch" viewBox="0 0 28 22" width="28" height="22" aria-hidden="true"><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#ffcf9d" stroke="#b97201" stroke-width="1.5"/></svg> amber</span> | <svg class="vi-category-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="box"><title>box</title><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg> |
| `process` | Processes & methods | **How does it work?** | Lunar orbit rendezvous | <span class="vi-accent"><svg class="vi-accent-swatch" viewBox="0 0 28 22" width="28" height="22" aria-hidden="true"><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0dacf" stroke="#8b8272" stroke-width="1.5"/></svg> stone</span> | <svg class="vi-category-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="route"><title>route</title><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg> |
| `claim` | Claims & decisions | **What is asserted?** | The Moon is drifting away | <span class="vi-accent"><svg class="vi-accent-swatch" viewBox="0 0 28 22" width="28" height="22" aria-hidden="true"><path d="M27.75 9.24Q28.00 11.00 26.38 13.59Q24.75 16.18 22.25 17.94Q19.75 19.70 16.38 20.25Q13.00 20.80 9.25 19.70Q5.50 18.59 3.75 15.16Q2.00 11.74 4.56 7.58Q7.12 3.42 10.81 2.49Q14.50 1.56 18.75 2.58Q23.00 3.60 25.25 5.54Q27.50 7.48 27.75 9.24Z" fill="#e0c8fe" stroke="#9570c1" stroke-width="1.5"/></svg> iris</span> | <svg class="vi-category-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="scale"><title>scale</title><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg> |

**Why these eight.** Between them they answer the questions every explanation is built from: who, where, when, what was made, what it is, how it works and what is claimed. That is the split information architecture has long used to organize knowledge, from the facets of library classification to the people, places, events, things and propositions of museum catalogues and the types the web uses to describe things. Eight are few enough to tell apart at a glance, one accent and one icon each, and broad enough that almost any idea in any subject fits one.

**Choosing one.** Classify what the idea is in this map: a speech is a `work`, the person who gave it a `person`, the city a `place`. A group that acts together is an `organization`, an era an `event`, a decision a `claim`. When none fits, leave `category` out.

An idea's own `color` always wins over its category's accent, so leave `color` out of a categorized idea to show its accent. The icons' geometry, accents and spoken names come from the design system (`design-system/geometry/category.ts`); the bindings export the categories as `CATEGORIES` (`from visualli import CATEGORIES`, `import { CATEGORIES } from '@visualli/bindings'`).

---

### 3.2 Connection Object (embedded in Layer)

A directed relationship between two nodes in the **same layer**.

```typescript
interface Connection {
  id: string;
  from: string;     // source Node ID
  to: string;       // target Node ID
  data: {
    label: string;
    style?: "dashed" | "solid";
  };
}
```

| `Connection.data.style` | When to use | How it looks |
|---|---|---|
| `solid` | Strong, direct, or causal relationship — clear flow or dependency. | ![solid](assets/connection.data.style-solid.png) |
| `dashed` | Indirect or associative link — related but no direct causal chain. | *(placeholder)* |

---

### 3.3 Container Object (embedded in Layer)

A visual grouping of nodes within the same layer. It does not create hierarchy; it communicates that a set of nodes share a role or category.

```typescript
interface Container {
  id: string;
  nodes: string[];   // Node IDs being grouped
  data: {
    label: string;
    formation?:
      | "radial"
      | "linear-horizontal"
      | "linear-vertical";
    style?: "dashed" | "none";
  };
}
```

`Container.data.formation` shares its vocabulary with `Layer.layout` but has a different scope: a formation arranges nodes inside the container grouping, while a layout arranges all nodes in the layer. A container can legitimately use a different formation than its enclosing layer's layout.

| Attribute | Value | When to use | How it looks |
|---|---|---|---|
| `Container.data.formation` | `radial` | Nodes in the group radiate from a shared center; good for peer categories within the grouping. | *(placeholder)* |
| `Container.data.formation` | `linear-horizontal` | Nodes in the group are arranged along a horizontal axis; good for sequences or timelines. | *(placeholder)* |
| `Container.data.formation` | `linear-vertical` | Nodes in the group are arranged along a vertical axis; good for ranked lists or hierarchies. | *(placeholder)* |
| `Container.data.style` | `dashed` | Container boundary is drawn with a dashed stroke. | ![dashed](assets/container.data.style-dashed.png) |
| `Container.data.style` | `none` | Container boundary is hidden; grouping is logical only (used e.g. to target the group via an extension). | ![none](assets/container.data.style-none.png) |
