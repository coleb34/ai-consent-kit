// Compares src/data.js with Medicare's own 2027 numbers, once they are saved in data/official_2027.json. The gate runs this every time.
// Give the factor and the work index in effect on January 1, 2027, the way Medicare publishes them after H.R. 1520.
//   { "source": "https://pfs.data.cms.gov/...", "read": "2027-01-05", "cf": 33.4003,
//     "gpci": { "16": [1.007, 0.987, 2.571], "15": [...], "12": [...], "99": [...] },          work, practice expense, malpractice
//     "rvu":  { "90837": [3.94, 1.66, 0.02], ... } }                                           rvu_work, full_nfac_pe, rvu_mp
import fs from 'node:fs'; import assert from 'node:assert/strict'; import * as D from '../src/data.js';
const f = new URL('../data/official_2027.json', import.meta.url);
if (!fs.existsSync(f)) { console.log('Medicare has not posted its 2027 data yet, so there is nothing to compare.\n\n0 checks passed'); process.exit(0); }
const O = JSON.parse(fs.readFileSync(f, 'utf8')), wrong = []; assert.match(O.source || '', /^https:\/\/([\w-]+\.)*cms\.gov\//, 'the source must be a cms.gov address'); assert.ok(O.read, 'say when it was read');
const P = D.PERIODS[0]; if (Math.round(O.cf * 1e4) !== P.cf) wrong.push(`conversion factor: ours ${P.cf / 1e4}, Medicare ${O.cf}`);
for (const a of Object.values(D.AREAS)) { const g = O.gpci?.[a.locality]; if (!g) wrong.push(`area ${a.locality} is missing from the file`); else a.gpci.map((v, i) => i ? v : Math.max(v, P.workFloor)).forEach((v, i) => { if (Math.round(g[i] * 1000) !== v) wrong.push(`area ${a.locality} index ${i + 1}: ours ${v / 1000}, Medicare ${g[i]}`); }); }
for (const [c, { rvu }] of Object.entries(D.CODES)) { const r = O.rvu?.[c]; if (!r) wrong.push(`${c} is missing from the file`); else rvu.forEach((v, i) => { if (Math.round(r[i] * 100) !== v) wrong.push(`${c} value ${i + 1}: ours ${v / 100}, Medicare ${r[i]}`); }); }
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); } console.log(`Every value matches Medicare's file, read ${O.read}.\n\n${1 + 12 + Object.keys(D.CODES).length * 3} checks passed`);
