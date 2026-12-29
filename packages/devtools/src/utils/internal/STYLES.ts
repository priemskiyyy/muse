/** It lives in a shadow root, so nothing of the page gets in and nothing of it gets out. */
export const STYLES = `
:host {
  --bg: #100c18; --raised: #1a1426; --hover: #251c36; --border: #33284a; --text: #ece7f5; --muted: #9a8fb3;
  --accent: #c4a1ff; --good: #3fd99a; --bad: #ff7d8c; --warn: #fbbf24;
  --mono: 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
  color-scheme: dark; color: var(--text); font: 12px/1.5 ui-sans-serif, system-ui, -apple-system, sans-serif; text-align: left;
}
@media (prefers-color-scheme: light) {
  :host {
    --bg: #ffffff; --raised: #f8f5fd; --hover: #f0e9fb; --border: #e2d8f2; --text: #21172f; --muted: #6b5f80;
    --accent: #6d28d9; --good: #15803d; --bad: #c81e3a; --warn: #a15c07; color-scheme: light;
  }
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; border: 1px solid var(--border); border-radius: 8px; background: var(--raised); padding: 4px 10px; }
button:hover { background: var(--hover); }
:is(button, input, summary):focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
h2, p { margin: 0; }
.line::before { content: ""; display: inline-block; width: 7px; height: 7px; margin-right: 7px; border-radius: 50%; background: var(--warn); }
.line:is([data-line="here"], [data-line="open"])::before { background: var(--good); }
.line[data-line="lost"]::before { background: var(--bad); }
.launcher { position: fixed; z-index: 2147483000; right: 16px; bottom: 16px; display: inline-flex; align-items: center; gap: 9px; border-radius: 999px; padding: 8px 14px; background: var(--bg); box-shadow: 0 12px 32px -12px #000c; font-weight: 500; }
.sum, .trouble { font: var(--mono); color: var(--muted); }
.trouble { padding: 0 7px; border-radius: 999px; background: color-mix(in srgb, var(--bad) 15%, transparent); color: var(--bad); }
.panel { position: fixed; z-index: 2147483000; left: 16px; right: 16px; bottom: 16px; height: min(420px, calc(100dvh - 32px)); display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--border); border-radius: 14px; background: var(--bg); box-shadow: 0 28px 80px -24px #000d; }
.header, .toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--border); }
.header h2 { font-size: 13px; font-weight: 600; }
.close { margin-left: auto; border: 0; background: transparent; color: var(--muted); font-size: 16px; line-height: 1; }
.toolbar input { flex: 1; min-width: 140px; border: 1px solid var(--border); border-radius: 8px; padding: 4px 10px; background: var(--bg); }
.toolbar input::placeholder { color: var(--muted); }
.toolbar button[aria-pressed="false"] { border-color: transparent; background: transparent; color: var(--muted); }
.toolbar button[aria-pressed="true"] { border-color: color-mix(in srgb, var(--accent) 40%, transparent); color: var(--accent); }
.view { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; }
.empty { max-width: 420px; margin: 40px auto; padding: 0 20px; text-align: center; color: var(--muted); }
.question { border-bottom: 1px solid var(--border); border-left: 2px solid var(--muted); }
.question[data-tone="good"] { border-left-color: var(--good); }
.question[data-tone="bad"] { border-left-color: var(--bad); }
.question[data-tone="warn"] { border-left-color: var(--warn); }
.question[open] { background: var(--raised); }
summary { display: grid; grid-template-columns: 64px minmax(80px, 1fr) minmax(80px, 110px) 84px 64px minmax(80px, 2fr); gap: 12px; padding: 6px 14px; cursor: pointer; list-style: none; font: var(--mono); }
summary::-webkit-details-marker { display: none; }
summary:hover { background: var(--hover); }
summary time, .models { color: var(--muted); }
.name { font-weight: 600; }
.name, .models { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.number { text-align: right; font-variant-numeric: tabular-nums; }
:is([data-tone="good"], [data-tone="warn"]) .status { color: var(--good); }
[data-tone="bad"] .status { color: var(--bad); }
.note { padding: 2px 14px; color: var(--muted); }
table { width: 100%; border-collapse: collapse; font: var(--mono); }
.question table { margin: 6px 0 10px; }
th, td { padding: 5px 14px; text-align: left; vertical-align: top; font-weight: 400; font-variant-numeric: tabular-nums; }
thead th { color: var(--muted); }
tbody th { font-weight: 600; }
.view > table tbody tr { border-top: 1px solid var(--border); }
@media (max-width: 640px) {
  .launcher { right: 10px; bottom: 10px; }
  .panel { left: 6px; right: 6px; bottom: 6px; height: calc(100dvh - 12px); }
  summary { grid-template-columns: 64px 1fr auto auto auto; }
  summary .models { display: none; }
}
`;
