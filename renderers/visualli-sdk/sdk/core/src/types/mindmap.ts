// ─── Mindmap Core Types ────────────────────────────────────────────────────────

import type { TopicName } from '../generated/designSystem.js';
import type { IdeaKind } from '../generated/geometry/idea.js';
import type { CategoryId } from '../generated/geometry/category.js';

export interface MindMapNode {
  id: string;
  title: string;
  level: number;
  x: number;
  y: number;
  children?: MindMapNode[];
  parent?: string;
  color?: string;
  relationshipLabel?: string;
}

/** Flat structure for performance-optimised storage (10K+ nodes). */
export interface FlatNode {
  // Identity
  id: string;
  parentId: string | null;
  /** IDs of child nodes for quick tree traversal */
  childrenIds?: string[];

  // Position (world coordinates)
  x: number;
  y: number;
  /** Alternative position format for compatibility */
  position?: { x: number; y: number };
  /** Depth in tree hierarchy */
  level: number;

  // Content
  title: string;
  description?: string;
  /** Label describing relationship to parent */
  relationshipLabel?: string;

  // Visual
  /** Colour as authored in the document (any CSS colour, or a topic name); empty when the file gives none. */
  color: string;
  /** What kind of thing the idea is (the file's `data.category`, when it names one of the design system's categories,
   *  category.ts): its icon is drawn above the label and its accessible name leads with it. */
  category?: CategoryId;
  /** Design-system topic this idea is drawn with (fill + ring colour per theme): a named or missing colour. */
  topic?: TopicName;
  /** A colour that isn't a topic, drawn as given (the design system's customColor); `ring` null → the `edge` token. */
  custom?: { fill: string; ring: string | null };
  /** The idea's size kind (the design system's idea.ts): 'root' for a radial map's centre, else 'node'. */
  kind?: IdeaKind;
  /** The idea's size for its label (idea.ts ideaSize): the outline's half width is width / 2, half height height / 2. */
  width: number;
  height: number;

  // Expansion state (for hierarchical reveal)
  /** Whether this node's children are visible */
  isExpanded?: boolean;

  // Metadata
  branchCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Map-based node storage for O(1) lookups. */
export type NodeMap = Map<string, FlatNode>;

/** Spatial bounds for RBush indexing. */
export interface SpatialBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  nodeId: string;
}

/** Viewport state for camera position and zoom. */
export interface ViewportState {
  centerX: number;
  centerY: number;
  zoomLevel: number;
  rotation: number;
  visibleBounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
}

/** Single-selection node state. */
export interface NodeSelection {
  selectedId: string | null;
}

/** Render configuration flags. */
export interface RenderConfig {
  renderMode: 'canvas' | 'simplified';
  qualityLevel: 'high' | 'medium' | 'low';
  cullingEnabled: boolean;
  fpsTarget: number;
  memoryLimit: number;
}

export interface MindMapData {
  nodes: MindMapNode[];
  connections: MindMapConnection[];
}

/** Simplified connection type for mindmap rendering (not to be confused with schema Connection) */
export interface MindMapConnection {
  from: string;
  to: string;
  level: number;
  label?: string;
  /** 'dashed' draws the connector dashed (design-system `is-dashed`). */
  style?: 'solid' | 'dashed';
}

export interface TopLevelConnection {
  from: string;
  to: string;
  label: string;
}

/** Complete mindmap configuration schema. */
export interface MindMapConfig {
  metadata: {
    id?: string;
    title: string;
    description?: string;
    version: string;
    created: string;
    lastModified: string;
  };
  nodes: MindMapNode[];
  topLevelConnections: TopLevelConnection[];
  settings?: {
    defaultColors?: {
      level0: string;
      level1: string;
      level2: string;
      level3: string;
      [key: `level${number}`]: string;
    };
    layout?: {
      nodeSpacing: number;
      levelSpacing: number;
    };
  };
}
