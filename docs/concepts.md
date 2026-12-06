# 📖 Concepts

The core mental model of Visualli. The Specification page covers the exact JSONL format; this page explains *what* the pieces are and *why* they exist.

## The Infinite Canvas

Visualli treats information as living on an infinite 2D canvas. Content is not forced into a rigid tree — positions are free-form, but hierarchical relationships between layers and nodes are always preserved.

## Layers and Levels

### Layers

The fundamental unit of organization is the **Layer**. A layer is a self-contained collection of nodes, connections, and containers:

- **Self-contained.** Everything a layer needs to render its content lives inside it.
- **Independent.** Layers can be loaded, shown, or hidden individually — enabling "detail on demand": show the summary first, fetch deeper layers only as the user zooms or expands.
- **Hierarchical.** A layer can be a child of another layer, attached to a specific node in the parent layer.

### Levels

Multiple layers can sit at the same **Level**. Think of a level as a "floor" in a building:

- **Depth.** Level 0 is the root summary, Level 1 is the next drill-down, and so on.
- **Grouping.** Several independent layers can share one level; the user switches between them (like apartments on one floor), but only one is visible at a time.
- **Navigation.** Users progress from lower levels (overview) to higher levels (detail).

### How Layers and Levels relate

```mermaid
graph TD
    %% LEVEL 0: THE FOUNDATION
    subgraph L0 [**LEVEL 0**]
        direction LR
        subgraph LA [Layer A]
            direction LR
            A1((N)) 
            A2((N))
        end
    end

    %% LEVEL 1: LAYER B ON LEFT, LAYER C ON RIGHT
    subgraph L1 [**LEVEL 1**]
        direction LR
        subgraph LB [Layer B]
            direction LR
            B1((N)) --> B2((N)) --> B3((N))
        end
        subgraph LC [Layer C]
            direction LR
            C1((N)) --> C2((N))
        end
    end

    %% LEVEL 2: LAYER D -> LAYER E -> LAYER F
    subgraph L2 [**LEVEL 2**]
        direction LR
        subgraph LD [Layer D]
            direction LR
            D1((N)) --> D2((N)) --> D3((N)) --> D4((N))
        end
        subgraph LE [Layer E]
            direction LR
            E1((N))
        end
        subgraph LF [Layer F]
            direction LR
            F1((N)) --> F2((N))
        end
    end

    %% CONNECTIONS
    A1 -.-> LB
    A2 -.-> LC
    
    B1 -.-> LD
    B2 -.-> LE
    B3 -.-> LF

    %% STYLING
    style L0 stroke-dasharray: 5 5
    style L1 stroke-dasharray: 5 5
    style L2 stroke-dasharray: 5 5
```

## Key Entities

These are the building blocks. See the Specification page for exact JSONL fields and validation rules.

| Entity | Looks like | What it represents | Key properties |
|---|---|---|---|
| **Node** | <svg class="vi-entity" viewBox="0 0 132 64" width="132" height="64" role="img" aria-label="An idea: a soft blob with its label inside" font-family="inherit"><path d="M99.00 27.78Q99.60 32.00 95.70 38.22Q91.80 44.43 85.80 48.65Q79.80 52.87 71.70 54.20Q63.60 55.53 54.60 52.87Q45.60 50.20 41.40 41.99Q37.20 33.78 43.35 23.79Q49.50 13.80 58.35 11.58Q67.20 9.36 77.40 11.80Q87.60 14.24 93.00 18.90Q98.40 23.56 99.00 27.78Z" fill="#ffea94" stroke="#a18600" stroke-width="1.5"/><text x="66" y="36" text-anchor="middle" font-size="11" font-weight="700" fill="#182140">Idea</text></svg> | A single piece of information (an idea, a fact, a term). | ID, position `(x, y)`, payload (`label`, `summary`, `color`, …) |
| **Connection** | <svg class="vi-entity" viewBox="0 0 132 64" width="132" height="64" role="img" aria-label="Two ideas joined by a labelled arrow" font-family="inherit"><path d="M36.50 37.89Q36.80 40.00 34.85 43.11Q32.90 46.22 29.90 48.33Q26.90 50.43 22.85 51.10Q18.80 51.77 14.30 50.43Q9.80 49.10 7.70 44.99Q5.60 40.89 8.68 35.89Q11.75 30.90 16.18 29.79Q20.60 28.68 25.70 29.90Q30.80 31.12 33.50 33.45Q36.20 35.78 36.50 37.89Z" fill="#87f2f8" stroke="#00949c" stroke-width="1.5"/><path d="M128.50 37.89Q128.80 40.00 126.85 43.11Q124.90 46.22 121.90 48.33Q118.90 50.43 114.85 51.10Q110.80 51.77 106.30 50.43Q101.80 49.10 99.70 44.99Q97.60 40.89 100.67 35.89Q103.75 30.90 108.17 29.79Q112.60 28.68 117.70 29.90Q122.80 31.12 125.50 33.45Q128.20 35.78 128.50 37.89Z" fill="#ffc7b2" stroke="#c56741" stroke-width="1.5"/><path d="M37 36 Q66 14 93 34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M87 28 L94 35 L84 37" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="66" y="16" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.75">leads to</text></svg> | A directed relationship between two nodes in the same layer. | `from` → `to` node IDs, label and style (solid / dashed) |
| **Container** | <svg class="vi-entity" viewBox="0 0 132 64" width="132" height="64" role="img" aria-label="A dashed outline grouping two ideas, its name on the edge" font-family="inherit"><rect x="6" y="14" width="120" height="46" rx="12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="5 4" opacity="0.7"/><path d="M56.50 35.89Q56.80 38.00 54.85 41.11Q52.90 44.22 49.90 46.33Q46.90 48.43 42.85 49.10Q38.80 49.77 34.30 48.43Q29.80 47.10 27.70 42.99Q25.60 38.89 28.68 33.89Q31.75 28.90 36.17 27.79Q40.60 26.68 45.70 27.90Q50.80 29.12 53.50 31.45Q56.20 33.78 56.50 35.89Z" fill="#ffbdc4" stroke="#cc5b6d" stroke-width="1.5"/><path d="M108.50 35.89Q108.80 38.00 106.85 41.11Q104.90 44.22 101.90 46.33Q98.90 48.43 94.85 49.10Q90.80 49.77 86.30 48.43Q81.80 47.10 79.70 42.99Q77.60 38.89 80.67 33.89Q83.75 28.90 88.17 27.79Q92.60 26.68 97.70 27.90Q102.80 29.12 105.50 31.45Q108.20 33.78 108.50 35.89Z" fill="#ffbdc4" stroke="#cc5b6d" stroke-width="1.5"/><rect x="40" y="5" width="52" height="17" rx="8.5" fill="var(--md-default-bg-color)" stroke="currentColor" stroke-width="1.2" opacity="0.95"/><text x="66" y="17" text-anchor="middle" font-size="9.5" font-weight="700" fill="currentColor">Group</text></svg> | A visual grouping of nodes in the same layer. | List of node IDs, label, formation (radial / linear / …), border style |
| **Extension** | <svg class="vi-entity" viewBox="0 0 132 64" width="132" height="64" role="img" aria-label="Extra meaning on top of the map, such as a word explained where it appears" font-family="inherit"><rect x="44" y="4" width="84" height="26" rx="5" fill="var(--md-default-bg-color)" stroke="currentColor" stroke-width="1.1" opacity="0.9"/><rect x="51" y="11" width="62" height="3.5" rx="1.75" fill="currentColor" opacity="0.55"/><rect x="51" y="19" width="44" height="3.5" rx="1.75" fill="currentColor" opacity="0.35"/><path d="M64 30 L70 37 L76 30" fill="var(--md-default-bg-color)" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><text x="4" y="52" font-size="11" fill="currentColor">the <tspan font-weight="700" fill="var(--md-typeset-a-color)">lunar module</tspan></text><path d="M24 56 H100" stroke="var(--md-typeset-a-color)" stroke-width="1.4" stroke-dasharray="2 2.5"/></svg> | An optional payload for behavior or metadata that isn't in the core schema. | String ID + free-form `data[]` — examples: semantic anchors, themes, visual effects |

## Inclusive by design

People don't all see, focus or read the same way. So a map never carries meaning in color alone: every idea also has its words, its shape, its place and, with a category, an icon. If one signal is missed, another carries it. That lets the reader pick a palette (four, each in light and dark) without changing the file.

| Palette | Who it helps | What changes |
|---|---|---|
| **Standard** | Most readers | Soft pastels, easy on the eyes for long reading. Dark cuts glare. |
| **Focus** | Readers easily pulled by color, such as many with ADHD | Muted accents. Bright color grabs the eye before we choose to look; softened, the structure leads. |
| **Color-safe** | The 1 in 12 men and 1 in 200 women who see some colors differently | Okabe & Ito colors, which stay distinct for common color blindness; look-alikes are moved apart. |
| **High contrast** | Low vision, bright sunlight, dim screens | Pure white or black canvas and strong outlines. Turns on when the system asks for forced colors. |

### Comfort settings

Three settings that work with any palette and with each other.

<div class="vi-comfort" markdown="0">
<table>
<thead><tr><th>Setting</th><th>What it does</th><th>With it on</th></tr></thead>
<tbody>
<tr><td><strong>Reduced motion</strong></td><td>Nothing moves; layers simply fade. Follows the device's setting.<br>For readers who find motion distracting or dizzying.<br><em>Click Apollo Guidance Computer.</em></td><td><div class="vi-embed vi-comfort__map" data-source="assets/example.visualli" data-layer-path="52e2777a-8805-403e-b9be-11ea69108215,7b738869-dd2e-48a2-bc67-142fee30bab0,35e302f1-9bab-4e13-8347-6b330d475209,9e74d873-c8a1-41e6-8f43-3363ec5bad6e" data-height="440" data-comfort="reduced-motion"></div></td></tr>
<tr><td><strong>Readable type</strong></td><td>Handwriting becomes Atkinson Hyperlegible, where I, l, 1 and O, 0 never look alike.<br>For low vision, or anyone who finds handwriting hard to read.</td><td><div class="vi-embed vi-comfort__map" data-source="assets/example.visualli" data-layer-path="52e2777a-8805-403e-b9be-11ea69108215,7b738869-dd2e-48a2-bc67-142fee30bab0,35e302f1-9bab-4e13-8347-6b330d475209,9e74d873-c8a1-41e6-8f43-3363ec5bad6e" data-height="440" data-comfort="readable-type"></div></td></tr>
<tr><td><strong>Larger text</strong></td><td>Text 15% larger; ideas grow to fit.<br>For anyone who needs bigger text.</td><td><div class="vi-embed vi-comfort__map" data-source="assets/example.visualli" data-layer-path="52e2777a-8805-403e-b9be-11ea69108215,7b738869-dd2e-48a2-bc67-142fee30bab0,35e302f1-9bab-4e13-8347-6b330d475209,9e74d873-c8a1-41e6-8f43-3363ec5bad6e" data-height="440" data-comfort="larger-text"></div></td></tr>
</tbody>
</table>
</div>
