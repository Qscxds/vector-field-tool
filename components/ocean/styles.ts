/**
 * Round 14 (AC): the simulator's stylesheet (hs- prefix). The stage is a 16:9 box fitted to the
 * window; its font-size is set from the stage width, so every size below in em scales with it.
 * Palette: ocean navy, white text, cyan trajectories, orange buoy / velocity, coral wind push.
 */
export const HS_CSS = `
.hs-root { position: fixed; inset: 0; background: #02080f; display: flex; align-items: center; justify-content: center; overflow: hidden; color: #f1f6fb; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.hs-stage { position: relative; background: radial-gradient(ellipse at 30% 20%, #0b2a48 0%, #061a2e 55%, #041222 100%); display: grid; grid-template-rows: 3.1em minmax(0, 1fr) auto; grid-template-columns: minmax(0, 1fr); overflow: hidden; box-shadow: 0 0 40px rgba(0,0,0,0.6); }
.hs-top { display: flex; align-items: center; gap: 1em; padding: 0 1.1em; border-bottom: 1px solid rgba(120,170,215,0.18); background: rgba(3, 14, 26, 0.65); }
.hs-brand { font-weight: 750; letter-spacing: 0.02em; font-size: 1.05em; white-space: nowrap; }
.hs-brand span { color: #3fd0e8; }
.hs-scene-title { flex: 1; text-align: center; min-width: 0; }
.hs-scene-title b { font-size: 1.12em; }
.hs-scene-title small { display: block; color: #8fb3d1; font-size: 0.78em; margin-top: 0.1em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hs-top-actions { display: flex; gap: 0.5em; align-items: center; flex: none; }
.hs-btn { appearance: none; border: 1px solid rgba(120,170,215,0.35); background: rgba(16, 44, 72, 0.75); color: #f1f6fb; border-radius: 0.45em; padding: 0.32em 0.7em; font: inherit; font-size: 0.8em; cursor: pointer; white-space: nowrap; }
.hs-btn:hover { border-color: #3fd0e8; }
.hs-btn[aria-pressed="true"] { background: #0f5d7a; border-color: #3fd0e8; }
.hs-btn.hs-primary { background: #ff9f1c; color: #1b0f00; border-color: #ff9f1c; font-weight: 700; }
.hs-link { color: #8fb3d1; font-size: 0.78em; text-decoration: none; }
.hs-link:hover { color: #3fd0e8; }
.hs-main { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); min-height: 0; }
.hs-left { position: relative; min-height: 0; border-right: 1px solid rgba(120,170,215,0.18); display: flex; flex-direction: column; }
.hs-right { position: relative; min-height: 0; display: flex; flex-direction: column; gap: 0.45em; padding: 0.45em 0.6em 0.45em 0.6em; overflow: hidden; }
.hs-panel-label { position: absolute; top: 0.45em; left: 0.7em; z-index: 3; font-size: 0.68em; letter-spacing: 0.14em; text-transform: uppercase; color: #8fb3d1; font-weight: 700; pointer-events: none; }
.hs-right-label { font-size: 0.68em; letter-spacing: 0.14em; text-transform: uppercase; color: #8fb3d1; font-weight: 700; }
.hs-windows { flex: 1; display: grid; min-height: 0; }
.hs-window { position: relative; min-height: 0; overflow: hidden; background: radial-gradient(ellipse at 50% 40%, rgba(16, 58, 96, 0.55) 0%, rgba(4, 18, 34, 0.2) 75%); }
.hs-window + .hs-window { border-left: 1px solid rgba(120,170,215,0.22); }
.hs-window canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.hs-phase-tag { position: absolute; top: 1.8em; left: 0.8em; z-index: 3; pointer-events: none; max-width: 15.5em; }
.hs-phase-tag b { display: inline-block; font-size: 1.25em; padding: 0.15em 0.6em; border-radius: 0.4em; background: rgba(3, 14, 26, 0.7); border: 1px solid rgba(120,170,215,0.3); }
.hs-phase-tag b.hs-during { border-color: #ff5d73; color: #ffd0d6; }
.hs-phase-tag b.hs-after { border-color: #3fd0e8; color: #c9f5fc; }
.hs-phase-tag .hs-clock { margin-top: 0.35em; font-size: 1.5em; font-weight: 750; font-variant-numeric: tabular-nums; text-shadow: 0 1px 6px rgba(0,0,0,0.8); }
.hs-phase-tag .hs-note { font-size: 0.75em; color: #b7d3ea; text-shadow: 0 1px 4px rgba(0,0,0,0.9); }
.hs-paused { display: inline-block; margin-top: 0.4em; font-size: 0.72em; color: #ffd9a8; background: rgba(3,14,26,0.7); border-radius: 0.3em; padding: 0.1em 0.45em; }
.hs-readout { position: absolute; left: 0.8em; bottom: 0.8em; z-index: 3; background: rgba(3, 14, 26, 0.78); border: 1px solid rgba(120,170,215,0.28); border-radius: 0.6em; padding: 0.55em 0.75em; font-size: 0.82em; min-width: 17em; backdrop-filter: blur(3px); }
.hs-readout table { border-collapse: collapse; width: 100%; }
.hs-readout td { padding: 0.12em 0; }
.hs-readout td + td { text-align: right; padding-left: 1em; font-variant-numeric: tabular-nums; font-weight: 700; }
.hs-readout .hs-sub { color: #8fb3d1; font-size: 0.85em; padding-top: 0.35em; }
.hs-readout .hs-u { color: #3fd0e8; }
.hs-readout .hs-v { color: #c58bff; }
.hs-readout .hs-s { color: #ff9f1c; }
.hs-readout .hs-f { color: #ff5d73; }
.hs-legend { position: absolute; right: 0.8em; bottom: 0.8em; z-index: 3; background: rgba(3, 14, 26, 0.72); border: 1px solid rgba(120,170,215,0.25); border-radius: 0.6em; padding: 0.5em 0.7em; font-size: 0.72em; width: 15em; }
.hs-ramp { height: 0.55em; border-radius: 0.3em; background: linear-gradient(90deg, rgb(38,84,124), rgb(32,140,178) 25%, rgb(48,200,228) 50%, rgb(150,236,246) 75%, rgb(250,253,255)); margin: 0.3em 0 0.15em; }
.hs-ramp-ticks { display: flex; justify-content: space-between; color: #8fb3d1; font-variant-numeric: tabular-nums; }
.hs-legend-row { display: flex; align-items: center; gap: 0.5em; margin-top: 0.25em; }
.hs-swatch { width: 1.8em; height: 0.22em; border-radius: 0.1em; flex: none; }
.hs-globe { position: absolute; top: 0.6em; right: 0.6em; z-index: 4; width: 11.5em; height: 12.5em; cursor: crosshair; touch-action: none; }
.hs-globe canvas { width: 100%; height: 100%; display: block; }
.hs-globe small { position: absolute; bottom: -0.2em; left: 0; right: 0; text-align: center; font-size: 0.62em; color: #8fb3d1; pointer-events: none; }
.hs-win-head { position: absolute; top: 1.7em; left: 0; right: 0; z-index: 3; text-align: center; pointer-events: none; }
.hs-win-head b { font-size: 1.15em; padding: 0.12em 0.6em; border-radius: 0.4em; background: rgba(3, 14, 26, 0.72); border: 1px solid currentColor; }
.hs-win-head div { margin-top: 0.3em; font-size: 0.8em; color: #d5e6f5; text-shadow: 0 1px 4px rgba(0,0,0,0.9); }
.hs-win-foot { position: absolute; left: 0.5em; right: 0.5em; bottom: 0.6em; z-index: 3; display: flex; justify-content: center; gap: 0.9em; font-size: 0.85em; font-variant-numeric: tabular-nums; pointer-events: none; }
.hs-win-foot span { background: rgba(3, 14, 26, 0.75); border-radius: 0.35em; padding: 0.15em 0.5em; }
.hs-card { background: rgba(8, 30, 52, 0.72); border: 1px solid rgba(120,170,215,0.22); border-radius: 0.65em; padding: 0.5em 0.75em; }
.hs-card h3 { margin: 0 0 0.3em; font-size: 0.72em; letter-spacing: 0.12em; text-transform: uppercase; color: #8fb3d1; font-weight: 700; display: flex; justify-content: space-between; gap: 1em; }
.hs-eq-wrap { display: flex; align-items: center; gap: 1em; }
.hs-eq { display: inline-grid; gap: 0.15em; border-left: 2px solid #8fb3d1; padding-left: 0.6em; font-family: "Cambria Math", "STIX Two Math", "Times New Roman", serif; font-size: 1.25em; white-space: nowrap; }
.hs-eq i { font-style: italic; }
.hs-F { display: inline-block; color: #ff5d73; font-weight: 700; transition: opacity 0.6s, max-width 0.8s; overflow: hidden; vertical-align: bottom; max-width: 6em; }
.hs-F.hs-gone { max-width: 0; opacity: 0 !important; }
.hs-tag { display: inline-block; font-size: 0.72em; font-weight: 700; padding: 0.15em 0.55em; border-radius: 1em; border: 1px solid; white-space: nowrap; }
.hs-tag.hs-nh { color: #ff9aa8; border-color: #ff5d73; background: rgba(255, 93, 115, 0.12); }
.hs-tag.hs-h { color: #9eeefb; border-color: #3fd0e8; background: rgba(63, 208, 232, 0.10); }
.hs-eq-side { font-size: 0.8em; color: #cfe2f2; line-height: 1.45; }
.hs-eq-side .hs-num { font-variant-numeric: tabular-nums; font-weight: 700; color: #fff; }
.hs-matrix { display: inline-flex; align-items: center; gap: 0.3em; font-family: "Cambria Math", "Times New Roman", serif; }
.hs-matrix .hs-m { display: inline-grid; grid-template-columns: auto auto; gap: 0 0.6em; padding: 0 0.35em; border-left: 1.5px solid #cfe2f2; border-right: 1.5px solid #cfe2f2; border-radius: 0.3em; font-variant-numeric: tabular-nums; text-align: right; }
.hs-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.45em; min-height: 0; flex: 1 1 0; }
.hs-canvas-card { position: relative; min-height: 0; display: flex; flex-direction: column; }
.hs-canvas-card .hs-canvas-box { position: relative; flex: 1; min-height: 0; }
.hs-canvas-card canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.hs-canvas-card .hs-foot { font-size: 0.66em; color: #8fb3d1; margin-top: 0.15em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hs-focus { box-shadow: 0 0 0 1px #3fd0e8, 0 0 18px rgba(63, 208, 232, 0.35); }
.hs-class { display: flex; align-items: baseline; gap: 0.8em; flex-wrap: wrap; }
.hs-class b { font-size: 1.15em; color: #ffffff; }
.hs-class .hs-chip { font-size: 0.8em; color: #cfe2f2; }
.hs-class .hs-chip strong { color: #fff; font-variant-numeric: tabular-nums; }
.hs-cmp { width: 100%; border-collapse: collapse; font-size: 0.78em; font-variant-numeric: tabular-nums; }
.hs-cmp th { text-align: left; color: #8fb3d1; font-weight: 600; padding: 0.1em 0.4em; }
.hs-cmp td { padding: 0.12em 0.4em; border-top: 1px solid rgba(120,170,215,0.15); }
.hs-chart { flex: 0 0 23%; min-height: 0; }
.hs-bottom { border-top: 1px solid rgba(120,170,215,0.18); background: rgba(3, 14, 26, 0.75); padding: 0.4em 0.9em 0.5em; display: grid; gap: 0.4em; }
.hs-timebar { display: flex; align-items: center; gap: 0.8em; }
.hs-play { width: 2.4em; height: 2.4em; border-radius: 50%; border: none; background: #ff9f1c; color: #1b0f00; font-size: 0.95em; font-weight: 800; cursor: pointer; flex: none; }
.hs-time { font-variant-numeric: tabular-nums; font-weight: 700; min-width: 6.5em; font-size: 0.95em; }
.hs-track { position: relative; flex: 1; height: 2.2em; cursor: pointer; touch-action: none; }
.hs-track-bar { position: absolute; left: 0; right: 0; top: 0.85em; height: 0.5em; border-radius: 0.25em; background: rgba(120,170,215,0.18); overflow: hidden; }
.hs-track-seg { position: absolute; top: 0; bottom: 0; }
.hs-track-head { position: absolute; top: 0.45em; width: 0.22em; height: 1.3em; margin-left: -0.11em; background: #ffffff; border-radius: 0.1em; box-shadow: 0 0 6px rgba(255,255,255,0.8); pointer-events: none; }
.hs-track-mark { position: absolute; top: 0; font-size: 0.6em; color: #b7d3ea; transform: translateX(-50%); white-space: nowrap; pointer-events: none; }
.hs-track-mark::after { content: ""; position: absolute; left: 50%; top: 1.4em; width: 1px; height: 1.6em; background: rgba(255,255,255,0.55); }
.hs-track-ticks { position: absolute; left: 0; right: 0; bottom: -0.15em; font-size: 0.56em; color: #6f93b3; pointer-events: none; }
.hs-track-ticks span { position: absolute; transform: translateX(-50%); }
.hs-rate { display: flex; align-items: center; gap: 0.3em; font-size: 0.8em; white-space: nowrap; }
.hs-controls { display: flex; align-items: center; gap: 0.35em 0.75em; flex-wrap: wrap; min-width: 0; }
.hs-scenes { display: flex; gap: 0.25em; }
.hs-scenes .hs-btn { padding: 0.28em 0.45em; font-size: 0.72em; }
.hs-scenes .hs-btn kbd { font: inherit; font-weight: 800; color: #ff9f1c; margin-right: 0.25em; }
.hs-slider { display: flex; align-items: center; gap: 0.45em; font-size: 0.8em; white-space: nowrap; }
.hs-slider input[type=range] { width: 7.5em; accent-color: #3fd0e8; }
.hs-slider output { font-variant-numeric: tabular-nums; font-weight: 700; min-width: 3.6em; }
.hs-slider.hs-off { opacity: 0.4; }
.hs-presets { display: flex; gap: 0.2em; }
.hs-presets .hs-btn { padding: 0.2em 0.4em; font-size: 0.68em; }
.hs-hint { font-size: 0.7em; color: #8fb3d1; }
.hs-overlay { position: absolute; z-index: 20; }
.hs-titlecard { left: 0; right: 0; top: 38%; text-align: center; pointer-events: none; transition: opacity 0.8s; }
.hs-titlecard b { display: inline-block; font-size: 2.4em; padding: 0.25em 0.9em; border-radius: 0.3em; background: rgba(3, 14, 26, 0.82); border: 1px solid rgba(63,208,232,0.5); box-shadow: 0 0 30px rgba(0,0,0,0.6); }
.hs-titlecard b kbd { font: inherit; color: #ff9f1c; margin-right: 0.4em; }
.hs-titlecard div { margin-top: 0.5em; font-size: 1.1em; color: #cfe2f2; text-shadow: 0 1px 6px rgba(0,0,0,0.9); }
.hs-veil { inset: 0; background: #02080f; pointer-events: none; transition: opacity 0.7s; z-index: 30; }
.hs-question { left: 17em; width: 36em; top: 4.2em; background: rgba(5, 20, 36, 0.94); border: 1px solid #ff9f1c; border-radius: 0.8em; padding: 0.9em 1.2em; box-shadow: 0 10px 40px rgba(0,0,0,0.6); }
.hs-question small { color: #ff9f1c; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; font-size: 0.7em; }
.hs-question p { margin: 0.35em 0 0; font-size: 1.25em; font-weight: 650; line-height: 1.35; }
.hs-question .hs-answer { font-size: 0.95em; font-weight: 450; color: #d7e8f6; line-height: 1.5; margin-top: 0.7em; padding-top: 0.6em; border-top: 1px solid rgba(120,170,215,0.25); }
.hs-question .hs-q-actions { display: flex; gap: 0.5em; margin-top: 0.7em; }
.hs-help { left: 50%; top: 50%; transform: translate(-50%, -50%); width: 46em; max-width: 92%; max-height: 88%; overflow: auto; background: rgba(5, 20, 36, 0.97); border: 1px solid rgba(63,208,232,0.5); border-radius: 0.8em; padding: 1em 1.3em; box-shadow: 0 10px 40px rgba(0,0,0,0.7); font-size: 0.9em; }
.hs-help h2 { margin: 0 0 0.6em; font-size: 1.2em; }
.hs-help table { border-collapse: collapse; width: 100%; }
.hs-help td { padding: 0.22em 0.4em; border-top: 1px solid rgba(120,170,215,0.15); vertical-align: top; }
.hs-help kbd { display: inline-block; min-width: 1.4em; text-align: center; padding: 0.05em 0.35em; border-radius: 0.3em; border: 1px solid rgba(120,170,215,0.5); background: rgba(16,44,72,0.8); font: inherit; font-weight: 700; color: #ff9f1c; }
.hs-help p { color: #b7d3ea; font-size: 0.85em; line-height: 1.5; }
`;

/**
 * Round 15 (AD): the lecture mode (hs-lec- prefix, on top of HS_CSS). Mathematics first: the phase
 * portrait on the left, the complex plane, the key formula, the table and a small sea on the right.
 * Larger type and stronger contrast than the full simulator, for a projector at the back of a room.
 */
export const LECTURE_CSS = `
.hs-lec { grid-template-rows: 3.5em minmax(0, 1fr) auto; }
.hs-lec .hs-scene-title b { font-size: 1.2em; }
.hs-lec .hs-scene-title small { font-size: 0.82em; color: #cfe2f2; }
.hs-lec-badge { display: inline-block; margin-left: 0.55em; font-size: 0.68em; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #1b0f00; background: #ff9f1c; border-radius: 0.3em; padding: 0.12em 0.45em; vertical-align: 0.15em; }
.hs-lec-step { color: #ff9f1c; font-weight: 800; margin-right: 0.4em; }
.hs-lec-main { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr); gap: 0.5em; padding: 0.45em 0.6em; min-height: 0; }
.hs-lec-left { display: flex; flex-direction: column; min-height: 0; }
.hs-lec-left > .hs-card { flex: 1; }
.hs-lec-right { position: relative; display: flex; flex-direction: column; gap: 0.4em; min-height: 0; }
.hs-lec .hs-card h3 { font-size: 0.78em; color: #b7d3ea; align-items: baseline; text-transform: none; letter-spacing: 0.02em; }
.hs-lec-symbols { flex: none; font-size: 0.74em; color: #cfe2f2; line-height: 1.35; padding: 0.15em 0.2em 0; }
.hs-lec-seanote { font-size: 0.86em; font-weight: 600; color: #ffd9a8; margin-left: auto; margin-right: 0.6em; white-space: nowrap; }
.hs-lec-seanote.hs-true { color: #9fc4e0; }
.hs-lec-eq { font-family: "Cambria Math", "STIX Two Math", "Times New Roman", serif; font-size: 1.45em; letter-spacing: 0; text-transform: none; color: #ffffff; font-weight: 500; white-space: nowrap; }
.hs-lec-eq i { font-style: italic; }
.hs-lec-complex { flex: 1 1 0; min-height: 0; }
.hs-lec-numbers { flex: none; padding-bottom: 0.4em; }
.hs-lec-head { font-family: "Cambria Math", "STIX Two Math", "Times New Roman", serif; font-size: 1.35em; white-space: nowrap; color: #ffffff; margin-bottom: 0.15em; }
.hs-lec-head i, .hs-lec-numbers i, .hs-lec-math i { font-style: italic; }
.hs-lec-swatch { width: 2.3em; height: 0.7em; flex: none; }
.hs-lec-numbers table { width: 100%; border-collapse: collapse; font-size: 0.92em; font-variant-numeric: tabular-nums; }
.hs-lec-numbers th { text-align: left; color: #b7d3ea; font-weight: 650; padding: 0.05em 0.35em; font-size: 0.84em; white-space: nowrap; text-transform: none; letter-spacing: 0; }
.hs-lec-numbers td { padding: 0.12em 0.35em; border-top: 1px solid rgba(120, 170, 215, 0.2); white-space: nowrap; color: #e8f2fb; }
.hs-lec-numbers td:first-child { display: flex; align-items: center; gap: 0.4em; }
.hs-lec-numbers .hs-lec-hl { color: #ffffff; font-weight: 800; background: rgba(255, 159, 28, 0.14); }
.hs-lec-numbers th.hs-lec-hl { color: #ffd9a8; }
.hs-lec-sea { flex: 0 0 22%; min-height: 0; display: flex; flex-direction: column; padding: 0.35em 0.5em 0.45em; }
.hs-lec-sea h3 { align-items: center; }
.hs-lec-sea-row { flex: 1; display: grid; gap: 0.3em; min-height: 0; }
.hs-lec-sea .hs-window { border-radius: 0.35em; border: 1px solid rgba(120, 170, 215, 0.25); }
.hs-lec-sea .hs-window + .hs-window { border-left: 1px solid rgba(120, 170, 215, 0.25); }
.hs-lec-wlabel { position: absolute; top: 0.2em; left: 0.25em; z-index: 3; display: flex; align-items: center; gap: 0.3em; font-size: 0.78em; font-weight: 800; background: rgba(3, 14, 26, 0.8); padding: 0.05em 0.35em; border-radius: 0.3em; pointer-events: none; }
.hs-lec-sea-folded { flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0.3em 0.6em; }
.hs-lec-sea-folded h3 { margin: 0; }
.hs-lec-question { position: absolute; left: 0; right: 0; bottom: 0; z-index: 25; background: rgba(5, 20, 36, 0.97); border: 2px solid #ff9f1c; border-radius: 0.7em; padding: 0.65em 0.95em 0.7em; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.65); }
.hs-lec-question small { color: #ff9f1c; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; font-size: 0.72em; }
.hs-lec-q { margin: 0.2em 0 0; font-size: 1.42em; font-weight: 750; line-height: 1.3; color: #ffffff; }
.hs-lec-concl { margin: 0.55em 0 0.3em; padding-top: 0.45em; border-top: 1px solid rgba(120, 170, 215, 0.3); font-size: 1.06em; font-weight: 650; color: #ffffff; line-height: 1.4; }
.hs-lec-math { font-family: "Cambria Math", "STIX Two Math", "Times New Roman", serif; font-size: 1.06em; font-variant-numeric: tabular-nums; line-height: 1.45; color: #e8f2fb; }
.hs-lec-math strong { color: #ffd9a8; }
.hs-lec-note { margin: 0.35em 0 0; font-size: 0.92em; color: #cfe2f2; line-height: 1.4; }
.hs-lec-controls { display: flex; align-items: center; gap: 0.45em; min-width: 0; }
.hs-lec-controls .hs-btn { font-size: 0.85em; }
.hs-lec-controls .hs-btn.hs-chip9 { min-width: 2.2em; font-weight: 800; }
.hs-lec-sep { width: 1px; align-self: stretch; background: rgba(120, 170, 215, 0.3); margin: 0 0.2em; }
.hs-lec-status { font-size: 0.85em; color: #ffd9a8; font-weight: 700; white-space: nowrap; }
.hs-lec-keys { margin-left: auto; min-width: 0; font-size: 0.7em; color: #8fb3d1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hs-lec .hs-time { font-size: 1.1em; min-width: 7em; }
`;
