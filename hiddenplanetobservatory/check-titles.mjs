// Build check: every step title in main.js STEPS must be question-form (contain "?").
// Run: node check-titles.mjs   (exit 1 on any statement title)
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('./main.js', import.meta.url), 'utf8');
const block = src.slice(src.indexOf('const STEPS = ['), src.indexOf('/* ---------- one active zone'));
const titles = [...block.matchAll(/\{ id: '([^']+)', title: '((?:[^'\\]|\\.)*)'/g)];
if (!titles.length) { console.error('no step titles found'); process.exit(1); }
const bad = titles.filter(([, , t]) => !t.includes('?'));
for (const [, id, t] of titles) console.log((t.includes('?') ? 'ok   ' : 'FAIL ') + id + ': ' + t);
if (bad.length) { console.error(bad.length + ' step title(s) without "?"'); process.exit(1); }
