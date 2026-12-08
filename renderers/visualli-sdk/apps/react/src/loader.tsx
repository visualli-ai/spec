// Docs-site loader: mounts the renderer into #visualli-renderer-root, and a small map into every .vi-embed.
//
// The embed uses the SDK's design system (tokens, fonts, geometry) and follows
// the reader's light/dark choice in the docs (Material for MkDocs sets
// data-md-color-scheme on <body>: "slate" = dark, "default" = light).

import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { VisualliRenderer } from '@visualli/react';

// Resolved at load time: document.currentScript is only set while the script executes.
const scriptSrc = (document.currentScript as HTMLScriptElement | null)?.src;
// The docs build copies the design system's font files next to the loader bundle (docs/assets/fonts).
const fontBaseUrl = scriptSrc ? new URL('../assets/fonts', scriptSrc).href : undefined;

const readerTheme = () => (document.body.getAttribute('data-md-color-scheme') === 'slate' ? 'dark' : 'light');

/** The docs' light or dark choice, kept up to date. */
function useReaderTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(readerTheme);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readerTheme()));
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-md-color-scheme'] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

function Embed({ source }: { source?: string }) {
  const theme = useReaderTheme();
  return (
    <VisualliRenderer
      visualliFile={source || undefined}
      useWorker={true}
      theme={theme}
      comfort={{ reducedMotion: 'system' }}
      fontBaseUrl={fontBaseUrl}
      gestures="cooperative" // a map inside a docs page: one finger keeps scrolling the page
      hints="always" // how to read and step in and out, as every Visualli map shows it to a new reader
      width="100%"
      height="500px"
    />
  );
}

const rootElement = document.getElementById('visualli-renderer-root');

if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <Embed source={rootElement.getAttribute('data-source') ?? undefined} />
    </React.StrictMode>,
  );
}

// Small maps inside a page (for example the comfort settings in Concepts), each set by its attributes:
//   data-source       the .visualli file
//   data-comfort      any of readable-type, larger-text, reduced-motion (comma-separated); the rest are off
//   data-layer-path   layer ids from the root down, to open on a layer
//   data-height       in px (default 220)
function SmallEmbed({ el }: { el: HTMLElement }) {
  const theme = useReaderTheme();
  const comfort = new Set((el.dataset.comfort ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  // layerPath is controlled: the map is kept on it. Follow the reader, so stepping in or out sticks.
  const [layerPath, setLayerPath] = useState(() => (el.dataset.layerPath ? el.dataset.layerPath.split(',') : undefined));
  return (
    <VisualliRenderer
      visualliFile={el.dataset.source || undefined}
      useWorker={true}
      theme={theme}
      comfort={{ readableType: comfort.has('readable-type'), largerText: comfort.has('larger-text'), reducedMotion: comfort.has('reduced-motion') }}
      layerPath={layerPath}
      onLayerPathChange={(path) => setLayerPath(path)}
      fontBaseUrl={fontBaseUrl}
      showControls={false}
      gestures="cooperative"
      hints="always"
      width="100%"
      height={`${Number(el.dataset.height) || 220}px`}
    />
  );
}

for (const el of Array.from(document.querySelectorAll<HTMLElement>('.vi-embed'))) {
  ReactDOM.createRoot(el).render(<SmallEmbed el={el} />);
}
