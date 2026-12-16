/**
 * Round 16 (AE), round 17 (AF): the stylesheet of /hurricane (oc- prefix), in the course slides' style:
 * white ground, Arial, navy #0B2D41 for titles, #1C4254 for text, #506C79 for notes, teal #007976
 * and rust #C54A22 for the currents, #C4DCE1 for rules. No gradients, glows or shadows. Every size
 * is in em of a root size taken from the window, so a projector at 1920 x 1080 and a laptop at
 * 1280 x 720 show the same layout. The top bar never cuts its title or subtitle: where the tabs do
 * not fit beside them they take a second row (at most 860 px: title and tools, then the tabs).
 *
 * Round 18 (AG): the Ekman views are three columns, the variables | the 3D column | the numbers; a
 * column that does not fit its height scrolls by itself, and in a window too low for the picture the
 * page does. At most 860 px: the picture, the variables under it, the numbers, what the symbols mean
 * (so the picture comes early), and the page scrolls.
 * No control changes the picture's size: words that grow or shrink stand in .oc-hold.
 */
export const OC_CSS = `
.oc-root { position: fixed; inset: 0; overflow: auto; background: #ffffff; color: #1C4254; font-family: Arial, "Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; font-size: clamp(12px, min(1.05vw, 1.95vh), 22px); line-height: 1.35; }
.oc-page { box-sizing: border-box; height: 100%; min-height: 34em; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr) auto auto; gap: 0.85em; padding: 0.9em 2.2em 0.6em; }
.oc-top { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5em 1.5em; padding-bottom: 0.55em; border-bottom: 1px solid #DCE7EA; }
.oc-brand { flex: 1 0 auto; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.7em; white-space: nowrap; }
.oc-brand b { color: #0B2D41; }
.oc-brand span { color: #506C79; }
.oc-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25em; }
.oc-group { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.25em; margin-left: 0.5em; padding-left: 0.8em; border-left: 1px solid #DCE7EA; }
.oc-grouplabel { margin-right: 0.3em; font-size: 0.74em; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #7D939D; }
.oc-tab { appearance: none; border: 0; background: none; font: inherit; color: #506C79; padding: 0.32em 0.75em; border-radius: 0.3em; cursor: pointer; white-space: nowrap; }
.oc-tab:hover { color: #0B2D41; background: #F0F5F6; }
.oc-tab[aria-pressed="true"] { color: #ffffff; background: #0B2D41; }
.oc-key { font-size: 0.82em; opacity: 0.65; margin-right: 0.45em; }
.oc-tools { display: flex; gap: 1em; margin-left: auto; }
.oc-link { appearance: none; border: 0; background: none; font: inherit; color: #007976; padding: 0.2em 0; cursor: pointer; white-space: nowrap; }
.oc-link:hover { text-decoration: underline; }
.oc-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 2em; }
.oc-headmain { min-width: 0; }
.oc-head h1 { margin: 0; font-size: 2.15em; line-height: 1.15; font-weight: 700; color: #0B2D41; }
.oc-sub { margin: 0.35em 0 0; font-size: 1.08em; color: #506C79; }
.oc-model { flex: none; text-align: right; line-height: 1.55; white-space: nowrap; }
.oc-model small { display: block; font-size: 0.78em; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #506C79; }
.oc-math { font-size: 1.12em; color: #0B2D41; }
.oc-math + .oc-math { margin-left: 1.4em; }
.oc-symbols { display: block; margin-top: 0.15em; font-size: 0.78em; color: #506C79; }
.oc-narrow { display: none; }
.oc-headstack h1 { margin: 0; font-size: 1.95em; line-height: 1.15; font-weight: 700; color: #0B2D41; }
.oc-headstack .oc-sub { margin-top: 0.2em; }
.oc-model.oc-row { margin-top: 0.35em; white-space: normal; text-align: left; line-height: 1.45; }
.oc-model.oc-row small { display: inline-block; margin-right: 1.4em; }
.oc-model.oc-row .oc-math { display: inline-block; margin: 0 1.8em 0 0; white-space: pre-wrap; }
.oc-model.oc-row .oc-symbols { line-height: 1.35; }
.oc-questions { margin: 0.2em 0 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 0.15em 2.4em; font-size: 1.02em; color: #1C4254; }
.oc-questions b { margin-right: 0.45em; font-size: 0.8em; letter-spacing: 0.05em; text-transform: uppercase; color: #007976; }
.oc-controls { display: flex; flex-direction: column; gap: 0.6em; min-height: 0; overflow-y: auto; }
.oc-field { min-width: 0; }
.oc-field label { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: baseline; gap: 0 0.8em; }
.oc-field label span, .oc-fieldname { font-weight: 700; color: #0B2D41; }
.oc-field output { text-align: right; font-variant-numeric: tabular-nums; color: #0B2D41; }
.oc-field input { grid-column: 1 / -1; box-sizing: border-box; width: 100%; height: 1.2em; margin: 0; accent-color: #007976; }
.oc-field .oc-switch { margin: 0.2em 0 0; }
.oc-field .oc-switch button { flex: 1 1 0; padding: 0 0.4em; }
.oc-field .oc-switch + .oc-aside, .oc-field .oc-switch + .oc-hold { margin-top: 0.3em; }
.oc-hold { display: grid; }
.oc-hold > * { grid-area: 1 / 1; min-width: 0; }
.oc-unseen { visibility: hidden; }
.oc-aside { margin: 0.1em 0 0; font-size: 0.78em; line-height: 1.3; color: #506C79; }
.oc-sliders { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6em 2.5em; margin-top: 0.7em; }
.oc-slider { display: flex; align-items: center; gap: 0.7em; }
.oc-slider span { font-weight: 700; color: #0B2D41; }
.oc-slider input { width: 13em; accent-color: #007976; }
.oc-slider output { min-width: 7.5em; font-variant-numeric: tabular-nums; color: #0B2D41; }
.oc-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 2.6em; min-height: 0; }
.oc-main-3d { grid-template-columns: minmax(0, 17.5em) minmax(0, 1.3fr) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); grid-template-areas: "ctl fig read"; gap: 2em; }
.oc-area-ctl { grid-area: ctl; }
.oc-area-fig { grid-area: fig; }
.oc-area-read { grid-area: read; }
.oc-main-3d > .oc-area-read { overflow-y: auto; }
.oc-main-3d > .oc-area-ctl, .oc-main-3d > .oc-area-read { margin: -4px; padding: 4px; }
.oc-fig { margin: 0; display: flex; flex-direction: column; min-height: 0; }
.oc-right { display: flex; flex-direction: column; gap: 0.6em; min-height: 0; }
.oc-right > .oc-fig { flex: 1 1 auto; }
.oc-area-read > .oc-fig { flex-shrink: 0; }
.oc-area-read .oc-canvas { min-height: 8.5em; }
.oc-cap { height: 1.9em; margin-bottom: 0.2em; display: flex; align-items: center; font-size: 0.82em; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #0B2D41; }
.oc-cap.oc-plain { text-transform: none; font-size: 0.9em; letter-spacing: 0; }
.oc-switch { height: 1.9em; margin-bottom: 0.2em; display: flex; }
.oc-figbar { min-height: 1.9em; margin-bottom: 0.2em; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.3em 1.8em; }
.oc-figbar .oc-switch { margin-bottom: 0; }
.oc-zoom { display: flex; align-items: center; gap: 0.3em; }
.oc-zoomvalue { appearance: none; border: 0; background: none; min-width: 3.6em; font: inherit; font-size: 0.85em; font-variant-numeric: tabular-nums; color: #506C79; cursor: pointer; }
.oc-zoomvalue:hover { color: #0B2D41; }
.oc-switch button { appearance: none; border: 1px solid #C4DCE1; background: #ffffff; color: #506C79; font: inherit; font-size: 0.82em; padding: 0 0.85em; cursor: pointer; white-space: nowrap; }
.oc-switch button + button { border-left: 0; }
.oc-switch button:first-child { border-radius: 0.3em 0 0 0.3em; }
.oc-switch button:last-child { border-radius: 0 0.3em 0.3em 0; }
.oc-switch button:hover { color: #0B2D41; }
.oc-switch button[aria-pressed="true"] { background: #0B2D41; border-color: #0B2D41; color: #ffffff; }
.oc-canvas { position: relative; flex: 1 1 auto; min-height: 10em; }
.oc-canvas canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.oc-orbit { cursor: grab; touch-action: none; }
.oc-orbit:active { cursor: grabbing; }
.oc-cards { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.8em; }
.oc-card { display: flex; flex-direction: column; gap: 0.1em; padding: 0.55em 0.9em; border-radius: 0.4em; background: #EAF3F3; }
.oc-card small { font-size: 0.76em; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #506C79; }
.oc-card b { font-size: 2.1em; line-height: 1.1; }
.oc-card.oc-teal b { color: #007976; }
.oc-card.oc-rust b { color: #C54A22; }
.oc-card span { font-size: 0.86em; color: #1C4254; }
.oc-line { margin: 0; color: #0B2D41; }
.oc-probe { font-weight: 700; }
.oc-note { margin: 0.3em 0 0; font-size: 0.8em; font-style: italic; color: #506C79; }
.oc-table { width: 100%; border-collapse: collapse; font-size: 0.92em; font-variant-numeric: tabular-nums; }
.oc-table caption { caption-side: top; text-align: left; padding-bottom: 0.2em; font-size: 0.85em; color: #506C79; }
.oc-table th { padding: 0.25em 0.55em; text-align: right; font-size: 0.86em; font-weight: 700; color: #0B2D41; border-bottom: 1px solid #C4DCE1; white-space: nowrap; }
.oc-area-read .oc-table thead th { white-space: normal; vertical-align: bottom; }
.oc-table td { padding: 0.3em 0.55em; text-align: right; border-bottom: 1px solid #EDF3F4; white-space: nowrap; }
.oc-table th:first-child, .oc-table td:first-child { text-align: left; padding-left: 0; }
.oc-who { display: inline-flex; align-items: center; gap: 0.5em; font-weight: 700; color: #0B2D41; }
.oc-who svg { width: 1em; height: 1em; flex: none; }
.oc-class { margin: 0; font-weight: 700; color: #0B2D41; }
.oc-answer { padding-top: 0.5em; border-top: 1px solid #C4DCE1; }
.oc-answer h2 { margin: 0 0 0.25em; font-size: 0.8em; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #C54A22; }
.oc-answer p { margin: 0 0 0.35em; font-size: 1.02em; line-height: 1.45; color: #0B2D41; }
.oc-area-read .oc-answer p { font-size: 0.97em; line-height: 1.4; }
.oc-bar { display: flex; align-items: center; gap: 1em; padding-top: 0.55em; border-top: 1px solid #DCE7EA; }
.oc-play { appearance: none; border: 0; background: #0B2D41; color: #ffffff; font: inherit; font-weight: 700; min-width: 7em; padding: 0.45em 1.1em; border-radius: 0.3em; cursor: pointer; white-space: nowrap; }
.oc-play:hover { background: #1C4254; }
.oc-play:disabled { opacity: 0.45; cursor: default; }
.oc-barnote { font-size: 0.8em; color: #506C79; }
.oc-time { min-width: 6.4em; font-size: 1.1em; font-weight: 700; font-variant-numeric: tabular-nums; color: #0B2D41; white-space: nowrap; }
.oc-status { min-width: 8.5em; font-size: 0.85em; color: #C54A22; white-space: nowrap; }
.oc-track { position: relative; flex: 1 1 auto; min-width: 8em; padding-top: 1em; }
.oc-track input { display: block; width: 100%; margin: 0; accent-color: #007976; }
.oc-mark { position: absolute; top: 0; transform: translateX(-50%); font-size: 0.72em; color: #506C79; white-space: nowrap; pointer-events: none; }
.oc-end { font-size: 0.85em; color: #506C79; font-variant-numeric: tabular-nums; white-space: nowrap; }
.oc-rate { display: flex; align-items: center; gap: 0.4em; font-size: 0.85em; color: #506C79; white-space: nowrap; }
.oc-btn { appearance: none; border: 1px solid #C4DCE1; background: #ffffff; color: #0B2D41; font: inherit; padding: 0.4em 0.9em; border-radius: 0.3em; cursor: pointer; white-space: nowrap; }
.oc-btn:hover { border-color: #0B2D41; }
.oc-btn.oc-step { padding: 0.05em 0.55em; }
.oc-keys { margin: 0; display: flex; justify-content: space-between; gap: 1em; font-size: 0.72em; color: #7D939D; }
.oc-keys a { color: #7D939D; }
.oc-root button:focus-visible, .oc-root input:focus-visible, .oc-root a:focus-visible { outline: 2px solid #007976; outline-offset: 2px; }
@media (min-width: 861px) {
  .oc-page-3d { min-height: 46em; }
}
@media (max-width: 1000px) {
  .oc-main-3d { grid-template-columns: minmax(0, 15em) minmax(0, 1.1fr) minmax(0, 1.1fr); gap: 1.4em; }
}
@media (max-width: 860px) {
  .oc-root { font-size: 14px; }
  .oc-page { height: auto; min-height: 0; padding: 0.8em 1em; }
  .oc-brand { flex: 1 1 0; }
  .oc-tabs { order: 1; flex-basis: 100%; }
  .oc-head { flex-direction: column; align-items: flex-start; gap: 0.6em; }
  .oc-model { text-align: left; white-space: normal; }
  .oc-group { margin-left: 0; padding-left: 0; border-left: 0; }
  .oc-main, .oc-main-3d { grid-template-columns: minmax(0, 1fr); gap: 1.4em; }
  .oc-main-3d { grid-template-rows: none; grid-template-areas: "fig" "ctl" "read"; }
  .oc-controls, .oc-main-3d > .oc-area-read { overflow-y: visible; }
  .oc-wide { display: none; }
  .oc-narrow { display: block; margin: 0; }
  .oc-switch { height: 2.3em; }
  .oc-btn.oc-step { min-width: 2.7em; min-height: 2.3em; }
  .oc-zoomvalue { min-height: 2.6em; }
  .oc-sliders { width: 100%; }
  .oc-sliders .oc-slider { flex: 1 1 100%; flex-wrap: wrap; justify-content: space-between; gap: 0 0.7em; }
  .oc-sliders .oc-slider input { order: 1; flex: 1 1 100%; width: 100%; min-width: 0; margin: 0; }
  .oc-sliders .oc-slider output { min-width: 0; }
  .oc-canvas { flex: none; min-height: 0; aspect-ratio: 1 / 0.85; }
  .oc-area-fig .oc-canvas { aspect-ratio: 1 / 1; max-height: 70vh; max-height: 70svh; }
  .oc-bar { flex-wrap: wrap; }
  .oc-track { order: 9; flex-basis: 100%; }
  .oc-table { display: block; overflow-x: auto; font-size: 0.85em; }
}
`;
