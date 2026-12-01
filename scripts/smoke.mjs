// End-to-end smoke test of the read-only viewer behaviours, in a real browser:
// peek, term definitions, step inside, depth trail, zoom/fit, keyboard + the
// accessible DOM mirror, theme attributes. Uses docs/assets/example.visualli.
//
//   node scripts/smoke.mjs            (builds the playground first unless --no-build)

import { startPreview } from './lib/preview.mjs';
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// The design system's interaction rules (term hover delays), read from the vendored module.
const { TERM } = await import(pathToFileURL(resolve(root, 'design-system/geometry/interaction.ts')).href);
const appDir = resolve(root, 'renderers/visualli-sdk/apps/react');
const run = (cmd, a, o = {}) => new Promise((res, rej) => spawn(cmd, a, { stdio: 'inherit', ...o }).on('exit', c => (c ? rej(new Error(`${cmd} ${c}`)) : res())));
const sleep = ms => new Promise(r => setTimeout(r, ms));

if (!process.argv.includes('--no-build')) { await run('npm', ['run', 'build'], { cwd: root }); }
await run('npx', ['vite', 'build', '--outDir', 'dist-bench'], { cwd: appDir, stdio: 'ignore' });
// A free port and a check that the server serves this tree's build (scripts/lib/preview.mjs).
const server = await startPreview(appDir);
const { port } = server;

let failures = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); if (!ok) failures++; };

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/bench.html?doc=example&theme=light`);
  await page.evaluate(() => window.__bench.ready);
  await page.waitForSelector('canvas', { timeout: 8000 }); // the first draw waits for the fonts
  await page.waitForTimeout(800);
  // Hover an idea by title: two moves (the canvas throttles hover checks to one per 50 ms) and wait for its peek.
  const hover = async (title) => {
    const pos = await page.evaluate((t) => window.__bench.nodeScreen(t), title);
    await page.mouse.move(pos.x - 25, pos.y - 25);
    await page.waitForTimeout(80);
    await page.mouse.move(pos.x, pos.y);
    await page.waitForFunction((t) => document.querySelector('.vi-peek .vi-fact__title')?.textContent === t, title, { timeout: 4000 });
  };
  const layerChange = () => page.evaluate(() => { window.__bench.changed = window.__bench.nextLayerChange(); });
  const awaitLayer = async () => {
    await Promise.race([page.evaluate(() => window.__bench.changed), new Promise((_, rej) => setTimeout(() => rej(new Error('layer did not change')), 8000))]);
    await page.waitForTimeout(1800);
  };

  // ── theme attributes + design-system CSS ──
  check('map carries data-theme', await page.getAttribute('.vi-map', 'data-theme') === 'light');
  check('tokens reach the DOM', (await page.evaluate(() => getComputedStyle(document.querySelector('.vi-map')).getPropertyValue('--topic-teal').trim())) === '#87f2f8');
  check('canvas follows devicePixelRatio', await page.evaluate(() => { const c = document.querySelector('canvas'); return c.width === Math.round(c.getBoundingClientRect().width * devicePixelRatio); }));

  // ── accessible mirror ──
  const rootBtn = page.locator('.vi-sr button[data-node-id]').first();
  check('root idea is mirrored for screen readers', (await page.locator('.vi-sr button[data-node-id]').count()) === 1);
  const label = await rootBtn.getAttribute('aria-label');
  check('mirror exposes label, depth and "has more inside"', /The Water Cycle\. Depth 1\. Has more inside/.test(label ?? ''), label ?? '');
  await page.keyboard.press('Tab'); // first focusable: the mirrored idea
  check('Tab reaches the idea', await page.evaluate(() => document.activeElement?.getAttribute('data-node-id') !== null));

  // ── step inside with the keyboard ──
  await layerChange();
  await page.keyboard.press('Enter');
  await awaitLayer();
  check('Enter steps inside', (await page.locator('.vi-trail li').count()) === 2);
  // The trail starts with the map (TRAIL.rootLabel 'icon': the home glyph only, the map's title as its accessible name
  // and tooltip); each next entry is the idea stepped into — its title, its dot in that idea's own colour.
  const trail = await page.locator('.vi-trail li').allTextContents();
  const home = page.locator('.vi-trail li:first-child button');
  check('depth trail shows the path', trail.length === 2 && trail[0].trim() === '' && /The Water Cycle/.test(trail[1]), trail.join(' › '));
  check('the map entry is the home glyph, named by the map title', await home.getAttribute('aria-label') === 'The Water Cycle' && await home.getAttribute('title') === 'The Water Cycle' && (await home.locator('svg').count()) === 2);
  const dots = await page.$$eval('.vi-trail li > button > svg > path', (ps) => ps.map((p) => p.getAttribute('fill')));
  // The example has no colours: each idea takes the topics in sibling order (the design system's topicFor); the
  // root is the first idea of its layer, so teal.
  check('trail dots: the map in stone, then the clicked idea in its own colour', dots[0] === 'var(--topic-stone)' && dots[1] === 'var(--topic-teal)', dots.join(', '));
  check('mirror lists the new layer', (await page.locator('.vi-sr button[data-node-id]').count()) >= 5);

  // ── peek on hover, with Step inside ──
  await hover('Evaporation');
  check('hover opens the peek card', /Evaporation/.test(await page.textContent('.vi-peek .vi-fact__title') ?? ''));
  check('peek has Step inside for ideas with a layer', (await page.locator('.vi-peek .vi-fact__step').count()) === 1);
  // Evaporation has no colour in the file and is the first idea of its layer: the first topic in sibling order, teal.
  check('peek takes the idea\'s own colour', /--vi-fact-fill:\s*var\(--topic-teal\)/.test(await page.getAttribute('.vi-peek', 'style') ?? ''), await page.getAttribute('.vi-peek', 'style') ?? '');

  // ── the peek renders Markdown: bullets and bold, and plain text as before ──
  await page.evaluate(() => window.__bench.setDescription('Evaporation', '- **Sun** heats oceans, lakes and rivers\n- Liquid water turns to **vapour**\n- Vapour **rises** into the atmosphere'));
  await page.mouse.move(5, 5);
  await sleep(200);
  await hover('Evaporation');
  check('a Markdown description shows as a list in the peek', (await page.locator('.vi-peek .vi-fact__body ul > li').count()) === 3);
  check('…with its bold words in <strong>', (await page.locator('.vi-peek .vi-fact__body li > strong').count()) === 3);
  check('…and no literal markers', !/\*\*|^- /m.test(await page.innerText('.vi-peek .vi-fact__body')));
  await page.mouse.move(5, 5);
  await sleep(200);

  // ── step inside via the peek button, find a term ──
  await hover('Condensation');
  await layerChange();
  await page.click('.vi-peek .vi-fact__step');
  await awaitLayer();
  check('Step inside navigates', (await page.locator('.vi-trail li').count()) === 3);
  await hover('Cloud Formation');
  await page.waitForSelector('.vi-peek .vi-term', { timeout: 3000 });
  // Terms follow the design system's TERM rules (geometry/interaction.ts).
  const cards = () => page.locator('.vi-anchor-card').count();
  await page.hover('.vi-peek .vi-term');
  await sleep(TERM.hoverOpen / 2);
  check('a hovered term waits before opening', (await cards()) === 0);
  await sleep(TERM.hoverOpen + 150);
  check('hovering a term opens its definition card', (await cards()) === 1, `after ${TERM.hoverOpen}ms`);
  const link = page.locator('.vi-anchor-card .vi-fact__link');
  check('the term card says "Learn more", never "Know more"', !/Know more/.test(await page.textContent('.vi-anchor-card') ?? '') && ((await link.count()) === 0 || ((await link.textContent()) ?? '').includes(TERM.learnMoreLabel)));
  await page.hover('.vi-peek .vi-fact__title');
  await sleep(TERM.hoverClose + 150);
  check('leaving the term closes its card', (await cards()) === 0, `after ${TERM.hoverClose}ms`);
  await page.click('.vi-peek .vi-term');
  await page.hover('.vi-peek .vi-fact__title');
  await sleep(TERM.hoverClose + 150);
  check('a clicked term stays open when the pointer leaves (pinned)', (await cards()) === 1);
  await page.keyboard.press('Escape');
  await sleep(100);
  check('Escape closes the term card', (await cards()) === 0);
  check('…without stepping out of the layer', (await page.locator('.vi-trail li').count()) === 3);
  await page.hover('.vi-peek .vi-term');
  await page.click('.vi-peek .vi-term');
  check('clicking a term opens its definition card', /Water Vapor/i.test(await page.textContent('.vi-anchor-card') ?? ''));
  check('term card shows the definition', (await page.textContent('.vi-anchor-card__desc'))?.length > 20);

  // ── controls ──
  await page.mouse.move(5, 5);
  const pct0 = parseInt(await page.textContent('.vi-ctrls__pct'));
  // As the design system's controls: − and + only (no Fit button), zoom shown relative to the layer's fit.
  check('a fitted layer reads 100%', pct0 === 100 && await page.evaluate(() => window.__bench.fitted()), `${pct0}%`);
  check('the controls are − and + only (no Fit button)', (await page.locator('.vi-ctrls button').count()) === 2 && (await page.locator('button[aria-label="Fit map to view"]').count()) === 0);
  const fitByKey = async () => { await page.focus('.vi-map'); await page.keyboard.press('ControlOrMeta+0'); };
  await page.click('button[aria-label="Zoom in"]');
  await page.waitForTimeout(200);
  const pct1 = parseInt(await page.textContent('.vi-ctrls__pct'));
  check('zoom in raises the percentage', pct1 > pct0, `${pct0}% -> ${pct1}%`);
  await page.click('button[aria-label="Zoom out"]'); await page.click('button[aria-label="Zoom out"]');
  await page.waitForTimeout(200);
  const pct2 = parseInt(await page.textContent('.vi-ctrls__pct'));
  check('zoom out lowers it', pct2 < pct1, `${pct1}% -> ${pct2}%`);
  await fitByKey();
  await page.waitForTimeout(300);
  const pctFit = parseInt(await page.textContent('.vi-ctrls__pct'));
  check('fit returns to 100%', pctFit === 100, `${pct2}% -> ${pctFit}%`);

  // ── zooming never navigates (the design system has no zoom-to-step rule) ──
  const depth = () => page.locator('.vi-trail li').count();
  const before = await depth();
  await page.mouse.move(640, 420);
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 600); await sleep(40); }
  await sleep(1200);
  check('zooming far out stays on the layer', (await depth()) === before, `${parseInt(await page.textContent('.vi-ctrls__pct'))}%`);
  check('…and stops at the design system\'s zoom floor (VIEW.zoomMin of the fit)', parseInt(await page.textContent('.vi-ctrls__pct')) === 30);
  for (let i = 0; i < 16; i++) { await page.mouse.wheel(0, -600); await sleep(40); }
  await sleep(1200);
  check('zooming far in stays on the layer', (await depth()) === before, `${parseInt(await page.textContent('.vi-ctrls__pct'))}%`);
  check('…and stops at the design system\'s zoom ceiling (VIEW.zoomMax of the fit)', parseInt(await page.textContent('.vi-ctrls__pct')) === 500);
  await fitByKey();
  await sleep(300);

  // ⌘ / Ctrl + = zooms in, ⌘ / Ctrl + 0 fits (the design system's keyboard zoom)
  await page.mouse.click(30, 400);
  const pk0 = parseInt(await page.textContent('.vi-ctrls__pct'));
  await page.keyboard.press('ControlOrMeta+=');
  await sleep(250);
  const pk1 = parseInt(await page.textContent('.vi-ctrls__pct'));
  check('⌘/Ctrl + = zooms in', pk1 > pk0, `${pk0}% -> ${pk1}%`);
  await page.keyboard.press('ControlOrMeta+0');
  await sleep(300);
  check('⌘/Ctrl + 0 fits', parseInt(await page.textContent('.vi-ctrls__pct')) === pk0, `${parseInt(await page.textContent('.vi-ctrls__pct'))}%`);

  // ── go back up: trail click and Escape ──
  await layerChange();
  await page.click('.vi-trail li:nth-child(2) button');
  await awaitLayer();
  check('trail click steps back out', (await page.locator('.vi-trail li').count()) === 2);
  await layerChange();
  await page.mouse.click(30, 400); // focus the map by clicking empty canvas
  await page.keyboard.press('Escape');
  await awaitLayer();
  check('Escape steps back out', (await page.locator('.vi-trail li').count()) === 1);
  await layerChange();
  await page.locator('.vi-sr button[data-node-id]').first().focus();
  await page.keyboard.press('Enter'); // back into The Water Cycle
  await awaitLayer();
  await layerChange();
  await page.mouse.click(30, 400);
  await page.keyboard.press('Backspace');
  await awaitLayer();
  check('Backspace steps back out', (await page.locator('.vi-trail li').count()) === 1);

  // ── go back by gesture (VI-040, the design system's BACK) ──
  await layerChange();
  await page.locator('.vi-sr button[data-node-id]').first().focus();
  await page.keyboard.press('Enter');
  await awaitLayer();
  check('(stepped back inside for the gesture checks)', (await page.locator('.vi-trail li').count()) === 2);
  check('the empty canvas point is the canvas itself', await page.evaluate(() => document.elementFromPoint(30, 400)?.tagName === 'CANVAS'));
  await layerChange();
  await page.mouse.dblclick(30, 400);
  await awaitLayer();
  check('double-clicking the empty canvas goes back a layer', (await page.locator('.vi-trail li').count()) === 1);
  await page.mouse.dblclick(30, 400);
  const bumped = await page.evaluate(() => document.querySelector('.vi-map').classList.contains('is-bump'));
  await sleep(600);
  check('…and at the top layer it bumps instead', bumped && (await page.locator('.vi-trail li').count()) === 1 && !(await page.evaluate(() => document.querySelector('.vi-map').classList.contains('is-bump'))));
  const paths = await page.evaluate(() => window.__bench.paths);
  const vias = paths.map((p) => p.via);
  check('onLayerPathChange reports each change with how it happened', ['step-in', 'trail', 'key', 'gesture'].every((v) => vias.includes(v)) && paths[paths.length - 1].via === 'gesture' && paths[paths.length - 1].path.length === 1, vias.join(','));
  check('…but not the layer the map opened on', paths.length > 0 && paths[0].path.length > 1, JSON.stringify(paths[0]));

  // ── read-only: none of the product features exist ──
  const text = (await page.textContent('body')) ?? '';
  check('no product features in the UI', !/Go deeper|Map it|Export|Sources|Chat/i.test(text));
  check('no console / page errors', errors.length === 0, errors.join(' | ').slice(0, 300));

  // showControls={false} hides the zoom / fit strip only: wheel and keyboard zoom still change the view.
  const bare = await ctx.newPage();
  await bare.goto(`http://127.0.0.1:${port}/bench.html?doc=example&theme=light&controls=hidden`);
  await bare.evaluate(() => window.__bench.ready);
  await bare.waitForTimeout(800);
  check('showControls={false} draws no zoom controls', (await bare.locator('.vi-map__ctrls, .vi-ctrls').count()) === 0);
  // Zoom without the strip's percentage: zooming about the pointer scales the root idea's distance from it.
  const AT = { x: 300, y: 300 };
  const spread = () => bare.evaluate(([x, y]) => { const h = window.__bench.hubScreen(); return Math.hypot(h.x - x, h.y - y); }, [AT.x, AT.y]);
  const sp0 = await spread();
  await bare.mouse.move(AT.x, AT.y);
  for (let i = 0; i < 3; i++) { await bare.mouse.wheel(0, -400); await sleep(60); }
  await sleep(600);
  const sp1 = await spread();
  check('…and the wheel still zooms', sp1 > sp0 * 1.1, `${sp0.toFixed(0)}px -> ${sp1.toFixed(0)}px from the pointer`);
  await bare.mouse.click(30, 400);
  await bare.keyboard.press('ControlOrMeta+0');
  await sleep(400);
  const sp2 = await spread();
  check('…and ⌘/Ctrl + 0 still fits', Math.abs(sp2 - sp0) < 2, `${sp2.toFixed(0)}px (fitted ${sp0.toFixed(0)}px)`);
  await bare.close();

  // backGestures={false} (a host's edit mode): double-click doesn't go back or bump; the keys still go back.
  const editing = await ctx.newPage();
  await editing.goto(`http://127.0.0.1:${port}/bench.html?doc=example&theme=light&backGestures=off`);
  await editing.evaluate(() => window.__bench.ready);
  await editing.waitForSelector('canvas', { timeout: 8000 });
  await editing.waitForTimeout(800);
  const trailOf = () => editing.locator('.vi-trail li').count();
  await editing.evaluate(() => { window.__bench.changed = window.__bench.nextLayerChange(); });
  await editing.locator('.vi-sr button[data-node-id]').first().focus();
  await editing.keyboard.press('Enter');
  await editing.evaluate(() => window.__bench.changed);
  await editing.waitForTimeout(1800);
  await editing.mouse.dblclick(30, 400);
  await editing.waitForTimeout(1500);
  check('backGestures={false}: double-clicking the empty canvas stays on the layer', (await trailOf()) === 2, `trail ${await trailOf()}`);
  await editing.evaluate(() => { window.__bench.changed = window.__bench.nextLayerChange(); });
  await editing.focus('.vi-map');
  await editing.keyboard.press('Escape');
  await editing.evaluate(() => window.__bench.changed);
  await editing.waitForTimeout(1800);
  check('…while Escape still goes back', (await trailOf()) === 1);
  await editing.mouse.dblclick(30, 400);
  check('…and the top layer doesn\'t bump', !(await editing.evaluate(() => document.querySelector('.vi-map').classList.contains('is-bump'))));
  await editing.close();

  // A map loaded from a URL (visualliFile) renders a placeholder until the file arrives; its canvas must still follow
  // its container afterwards (it used to stay at the 1920 × 1080 default), including the compact phone layout.
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 1 })).newPage();
  await phone.goto(`http://127.0.0.1:${port}/bench.html?doc=file&theme=light`);
  await phone.waitForSelector('.konvajs-content', { timeout: 8000 });
  await phone.waitForTimeout(1200);
  const fitOf = () => phone.evaluate(() => {
    const map = document.querySelector('.vi-map'), stage = document.querySelector('.konvajs-content');
    return { map: map.clientWidth, stage: parseFloat(stage.style.width), compact: map.classList.contains('is-compact') };
  });
  const fit = await fitOf();
  check('a map loaded from a file sizes its canvas to its container', Math.abs(fit.stage - fit.map) <= 1 && fit.compact, JSON.stringify(fit));
  // Its container (not the window) changes size: the canvas follows (the container is observed once the map is there).
  await phone.evaluate(() => { document.querySelector('.vi-map').style.width = '300px'; });
  await phone.waitForTimeout(400);
  const narrower = await fitOf();
  check('…and follows its container when the container resizes', narrower.map === 300 && Math.abs(narrower.stage - 300) <= 1, JSON.stringify(narrower));

  // Highlight mode (ideaHighlight): listed ideas draw selected, every other idea dimmed to the spec opacity; picking
  // shows a crosshair on the canvas and its ideas without the host's CSS. The nodes layer is the canvas where an idea's
  // body is painted: a pixel's alpha is 1 at full strength; dimmed, the idea (its body and the rings stacked under it) is drawn at
  // .35 (css/spec.css .vi-map.has-highlight), so the pixel lands well below 1 - about .48 where the halo rings overlap it.
  const alphaAt = (pg, title) => pg.evaluate((t) => {
    const pos = window.__bench.nodeScreen(t); let best = 0;
    for (const c of document.querySelectorAll('canvas')) {
      const r = c.getBoundingClientRect(), k = c.width / r.width;
      const px = c.getContext('2d').getImageData(Math.round((pos.x - r.left) * k), Math.round((pos.y - r.top + 40) * k), 1, 1).data[3];
      best = Math.max(best, px);
    }
    return best;
  }, title);
  const hl = await ctx.newPage();
  await hl.goto(`http://127.0.0.1:${port}/bench.html?doc=noparent&theme=light&reveal=instant`);
  await hl.evaluate(() => window.__bench.ready); await hl.waitForTimeout(900);
  const plain = [await alphaAt(hl, 'Alpha'), await alphaAt(hl, 'Beta')];
  check('no highlight: every idea is drawn at full strength', plain.every((a) => a >= 250), plain.join(' / '));
  const hl2 = await ctx.newPage();
  await hl2.goto(`http://127.0.0.1:${port}/bench.html?doc=noparent&theme=light&reveal=instant&highlight=Alpha`);
  await hl2.evaluate(() => window.__bench.ready); await hl2.waitForTimeout(900);
  const lit = [await alphaAt(hl2, 'Alpha'), await alphaAt(hl2, 'Beta')];
  check('highlight mode: the listed idea stays at full strength', lit[0] >= 250, String(lit[0]));
  check('…and every other idea is dimmed (about .35 of full, rings stacked: between .3 and .6)', lit[1] / 255 > 0.3 && lit[1] / 255 < 0.6, String(lit[1]));
  check('…the map carries .has-highlight', await hl2.evaluate(() => document.querySelector('.vi-map').classList.contains('has-highlight')));
  const pk = await ctx.newPage();
  await pk.goto(`http://127.0.0.1:${port}/bench.html?doc=noparent&theme=light&reveal=instant&highlight=&picking=1`);
  await pk.evaluate(() => window.__bench.ready); await pk.waitForTimeout(900);
  const none = [await alphaAt(pk, 'Alpha'), await alphaAt(pk, 'Beta')];
  check('picking with an empty list dims every idea', none.every((a) => a / 255 > 0.3 && a / 255 < 0.6), none.join(' / '));
  const cursorOf = () => pk.evaluate(() => document.querySelector('canvas').parentElement.parentElement.style.cursor || [...document.querySelectorAll('.konvajs-content')].map((e) => e.style.cursor).find(Boolean) || '');
  await pk.mouse.move(20, 400); await pk.waitForTimeout(120); await pk.mouse.move(30, 410); await pk.waitForTimeout(150);
  check('picking: a crosshair over the empty canvas', await cursorOf() === 'crosshair', await cursorOf());
  const ap = await pk.evaluate(() => window.__bench.nodeScreen('Alpha'));
  await pk.mouse.move(ap.x - 20, ap.y - 20); await pk.waitForTimeout(120); await pk.mouse.move(ap.x, ap.y); await pk.waitForTimeout(150);
  check('…and over an idea (not the pointer), with no host CSS', await cursorOf() === 'crosshair', await cursorOf());
  check('no page errors in highlight mode', errors.length === 0, errors.slice(0, 2).join(' | '));

  // A group's long name: its pill wraps to three lines instead of being cut, the hull widens for it, and it is framed
  // (inside the view). The pill is the one thing painted in topic-stone #e0dacf with a 1.5px ring, so its box is the
  // bounding box of those pixels across the canvases.
  const pillBox = (pg) => pg.evaluate(() => {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (const c of document.querySelectorAll('canvas')) {
      const g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, k = c.width / c.getBoundingClientRect().width;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i] === 224 && d[i + 1] === 218 && d[i + 2] === 207 && d[i + 3] === 255) { x0 = Math.min(x0, x / k); x1 = Math.max(x1, x / k); y0 = Math.min(y0, y / k); y1 = Math.max(y1, y / k); } }
    }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, vw: innerWidth, vh: innerHeight };
  });
  const pl = await ctx.newPage();
  await pl.goto(`http://127.0.0.1:${port}/bench.html?doc=pill&theme=light&reveal=instant&controls=hidden`);
  await pl.evaluate(() => window.__bench.ready); await pl.waitForTimeout(1200);
  const pb = await pillBox(pl);
  check('a long group name: the pill is drawn, whole, inside the view', pb.x1 > 0 && pb.x0 >= 0 && pb.y0 >= 0 && pb.x1 <= pb.vw && pb.y1 <= pb.vh, JSON.stringify(pb));
  check('…and it wraps (three lines: much taller than a one-line pill, which is about a third of its width)', pb.h > 70 && pb.h / pb.w > 0.12, `${Math.round(pb.w)} x ${Math.round(pb.h)}`);

  // One long word with no spaces is split across the lines instead of running out of the pill: no label ink (#182140)
  // outside the pill's box on the rows it spans, and the pill is still wrapped (tall) and in view.
  const inkOutside = (pg, box) => pg.evaluate((b) => {
    let n = 0;
    for (const c of document.querySelectorAll('canvas')) {
      const g = c.getContext('2d'), w = c.width, k = c.width / c.getBoundingClientRect().width;
      const y0 = Math.max(0, Math.floor((b.y0 + 6) * k)), y1 = Math.min(c.height - 1, Math.floor((b.y1 - 6) * k));
      if (y1 < y0) continue;
      const d = g.getImageData(0, y0, w, y1 - y0 + 1).data;
      for (let y = 0; y <= y1 - y0; y++) for (let x = 0; x < w; x++) {
        const px = x / k; if (px >= b.x0 - 3 && px <= b.x1 + 3) continue;
        const i = (y * w + x) * 4; if (d[i + 3] === 255 && Math.abs(d[i] - 24) < 6 && Math.abs(d[i + 1] - 33) < 6 && Math.abs(d[i + 2] - 64) < 6) n++;
      }
    }
    return n;
  }, box);
  const ns = await ctx.newPage();
  await ns.goto(`http://127.0.0.1:${port}/bench.html?doc=pill&pillname=nospace&theme=light&reveal=instant&controls=hidden`);
  await ns.evaluate(() => window.__bench.ready); await ns.waitForTimeout(1200);
  const nb = await pillBox(ns);
  check('a long name with no spaces: the pill wraps (three lines) and is in view', nb.h > 70 && nb.x0 >= 0 && nb.x1 <= nb.vw && nb.y1 <= nb.vh, `${Math.round(nb.w)} x ${Math.round(nb.h)}`);
  const stray = await inkOutside(ns, nb);
  check('…and its text stays inside the pill (no label ink beside it on its rows)', stray === 0, `${stray} px`);

  // A name that wraps in every face the canvas draws it in (note face, readable type, large type): the pill is drawn whole,
  // in view, and no label ink falls outside it on its rows.
  for (const comfort of ['', 'readable', 'large', 'readable,large']) {
    const cp = await ctx.newPage();
    await cp.goto(`http://127.0.0.1:${port}/bench.html?doc=pill&pillname=report&theme=light&reveal=instant&controls=hidden${comfort ? `&comfort=${comfort}` : ''}`);
    await cp.evaluate(() => window.__bench.ready); await cp.waitForTimeout(1200);
    const cb = await pillBox(cp), cs = await inkOutside(cp, cb);
    check(`a name that wraps (${comfort || 'note face'}): the pill is in view and holds its text`, cb.x0 >= 0 && cb.x1 <= cb.vw && cb.y1 <= cb.vh && cb.w > 100 && cs === 0, `${Math.round(cb.w)} x ${Math.round(cb.h)}, ${cs} stray px`);
    await cp.close();
  }
} finally {
  await browser.close();
  await server.stop();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
