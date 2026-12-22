// Tests the gate itself: breaks a copy of the project in many ways and makes sure each one is refused.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'));
const fresh = () => { fs.rmSync(T, { recursive: true, force: true }); fs.cpSync(ROOT, T, { recursive: true, filter: s => !/node_modules|\/fonts|\/hq|\/private|\/site/.test(s.slice(ROOT.length)) }); };
const gate = (...a) => { const r = spawnSync(process.execPath, ['gate.mjs', '--fast', ...a], { cwd: T, encoding: 'utf8', maxBuffer: 1e9 }); return { code: r.status, why: (r.stdout.match(/  NO  .*/g) || [r.stderr.slice(0, 200)]).join(' | ') }; };
const sub = (f, a, b) => { const p = path.join(T, f), s = fs.readFileSync(p, 'utf8'); if (!(a instanceof RegExp ? a.test(s) : s.includes(a))) throw new Error(`mutation does not apply: ${f} ${a}`); fs.writeFileSync(p, s.replace(a, b)); };
const M = [
  ['one relative value off by 0.01', () => sub('src/data.js', '90837: { rvu: [394,', '90837: { rvu: [395,')],
  ['conversion factor off by a hundredth of a cent', () => sub('src/data.js', 'cf: 334003', 'cf: 334013')],
  ['the March 31 change put on March 1', () => { sub('src/data.js', "to: '2027-03-31'", "to: '2027-02-28'"); sub('src/data.js', "from: '2027-04-01'", "from: '2027-03-01'"); }],
  ['the downstate work index left out', () => sub('src/data.js', 'workFloor: 1000', 'workFloor: 0')],
  ['a share picture with last month’s amount', () => sub('src/og.json', /\$[\d.]+/, '$196.17')],
  ['a county moved to the wrong area', () => { sub('src/data.js', "'DuPage', 'Kane'", "'Kane'"); sub('src/data.js', "counties: ['Cook']", "counties: ['Cook', 'DuPage']"); }],
  ['a county dropped', () => sub('src/data.js', "'Sangamon', ", '')],
  ['a shortfall never reported', () => sub('src/engine.js', /verdict: 'short'|verdict = 'short'|'short'/, "'ok'")],
  ['a typed-in dollar amount in the copy', () => sub('build.mjs', 'you bill $150 for a', 'you bill $155 for a')],
  ['a promise', () => sub('build.mjs', 'Drop in your remittances.', 'We guarantee you’ll get paid.')],
  ['a quotation nobody checked', () => sub('build.mjs', 'Blue Cross and Blue Shield of Illinois has taken that position.', 'Blue Cross said “we will not pay more than the billed charge on any claim”.')],
  ['the Blue Cross statement without its source', () => sub('build.mjs', /NASW-Illinois reports/g, 'We hear')],
  ['a tracker', () => sub('build.mjs', '<script src="config.js"></script>', '<script src="https://example.com/t.js"></script><script src="config.js"></script>')],
  ['code that sends data', () => sub('src/app.js', 'function start() {', "function start() { fetch('/x');")],
  ['the security rule loosened', () => sub('build.mjs', "connect-src 'none'", "connect-src *")],
  ['a link to somewhere new', () => sub('build.mjs', '<a href="which-plans.html">The full list</a>', '<a href="https://example.com/">The full list</a>')],
  ['a shop with no unlock code', () => { sub('src/config.js', "checkout: ''", "checkout: 'https://buy.stripe.com/abc'"); sub('src/config.js', /unlock: \[[^\]]*\]/, 'unlock: []'); }],
  ['a checkout link that is not Stripe', () => { sub('src/config.js', "checkout: ''", "checkout: 'https://buy.example.com/abc'"); sub('src/config.js', /unlock: \[[^\]]*\]/, `unlock: ['${'a'.repeat(64)}']`); }],
  ['sources not looked at for two months', () => sub('src/data.js', /CHECKED = '[\d-]+'/, `CHECKED = '${new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10)}'`)],
];
fresh(); let r = gate(); if (r.code !== 2) { console.error('the untouched copy should pass:', r.why); process.exit(1); }
let miss = 0; for (const [name, f] of M) { fresh(); f(); r = gate(); const ok = r.code === 1; if (!ok) miss++; console.log(ok ? '  refused ' : '  MISSED  ', name, ok ? '← ' + r.why.slice(6, 130) : ''); }
// amounts that differ from the live copy need the owner's yes
fresh(); const live = path.join(T, 'live/illinois-rate-floor'); fs.mkdirSync(live, { recursive: true }); fs.writeFileSync(path.join(live, 'data.js'), fs.readFileSync(path.join(T, 'src/data.js'), 'utf8').replace('gpci: [977, 914, 1744]', 'gpci: [1000, 914, 1744]'));
r = gate('--live', 'live'); if (r.code !== 1) miss++; console.log(r.code === 1 ? '  refused ' : '  MISSED  ', 'changed amounts nobody approved', '← ' + r.why.slice(6, 130)); r = gate('--live', 'live', '--numbers-approved', 'Cole, in chat, Jan 5 2027: CMS file RVU27B'); if (r.code !== 2) miss++; console.log(r.code === 2 ? '  allowed ' : '  WRONGLY REFUSED ' + r.why, 'the same change once approved');
fs.rmSync(T, { recursive: true, force: true }); console.log(miss ? `\n${miss} GOT THROUGH` : `\n${M.length + 2} checks passed`); process.exit(miss ? 1 : 0);
