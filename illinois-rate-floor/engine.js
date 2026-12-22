import { AREAS, CODES, LICENSES, PERIODS, FLOOR_PCT, LAW_START, DATA_END, isUnpriced } from './data.js?v=096aec94';

/* ---------- the floor ---------- */
const half = (n, d) => Math.floor((2 * n + d) / (2 * d));             // round half up, integers only
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const rateDay = (day = localDay()) => day < LAW_START ? LAW_START : day > DATA_END ? DATA_END : day;      // the day whose rates we show
export const periodOf = day => PERIODS.find(p => day <= p.to) || PERIODS.at(-1);                                 // 2026 sessions are compared with the first one
export const nextPeriod = day => PERIODS[PERIODS.indexOf(periodOf(day)) + 1] || null;
const monthName = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
export const longDay = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });      // April 1
export const span = p => p.from.endsWith('-01-01') && p.to.endsWith('-12-31') ? p.from.slice(0, 4) : `${monthName(p.from)} through ${monthName(p.to)} ${p.from.slice(0, 4)}`;
export const medicareAt = (code, area, p) => {                          // full physician rate, office setting, in cents
  const r = CODES[code].rvu, g = AREAS[area].gpci;
  return half((r[0] * Math.max(g[0], p.workFloor) + r[1] * g[1] + r[2] * g[2]) * p.cf, 1e7);
};
export const medicareCents = (code, area, day = rateDay()) => medicareAt(code, area, periodOf(day));
export const amounts = (full, license) => { const pct = LICENSES[license].pct; return { medicare: half(full * pct, 100), medicareFull: full, floor: half(full * pct * FLOOR_PCT, 1e5), floorFull: half(full * FLOOR_PCT, 1e3) }; };
export function floorFor(code, area, license, day = rateDay()) {
  const c = CODES[code]; if (!c) return { status: isUnpriced(code) ? 'unpriced' : 'unknown' };
  return { status: c.lic.includes(license) ? 'ok' : 'license', ...amounts(medicareCents(code, area, day), license) };
}
export const areaOfCounty = name => {
  const k = String(name).toLowerCase().replace(/county/g, '').replace(/[^a-z]/g, '').replace(/^saint/, 'st');
  for (const [id, a] of Object.entries(AREAS)) if (a.counties.some(c => c.toLowerCase().replace(/[^a-z]/g, '') === k)) return id;
  return null;
};

/* ---------- small helpers ---------- */
export const money = c => (c < 0 ? '-$' : '$') + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const dollars = c => (c < 0 ? '-$' : '$') + Math.round(Math.abs(c) / 100).toLocaleString('en-US');
export const toCents = s => {
  if (s == null) return null;
  let t = String(s).trim(); if (!t || /^(n\/?a|-+|null)$/i.test(t)) return null;
  const neg = /^\(.*\)$/.test(t) || /^-|-$/.test(t.replace(/[$\s]/g, ''));
  t = t.replace(/[^0-9.]/g, ''); if (!t || !/\d/.test(t) || (t.match(/\./g) || []).length > 1) return null;
  const v = Math.round(parseFloat(t) * 100); return neg ? -v : v;
};
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
export const toDate = s => {                                            // -> yyyy-mm-dd or null
  if (s == null) return null; const t = String(s).trim(); let m, y, mo, d;
  if ((m = t.match(/^(\d{4})(\d{2})(\d{2})(?:-\d{8})?$/)) || (m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) [, y, mo, d] = m;
  else if ((m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/))) { [, mo, d, y] = m; if (y.length === 2) y = '20' + y; }
  else if ((m = t.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/))) { mo = MON[m[1].toLowerCase()]; d = m[2]; y = m[3]; }
  else if (/^\d{5}(\.\d+)?$/.test(t)) { const e = new Date(Date.UTC(1899, 11, 30) + Math.floor(+t) * 864e5); return e.toISOString().slice(0, 10); }
  else return null;
  mo = +mo; d = +d; y = +y; const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
};
export const niceDate = s => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${+m}/${+d}/${y}`; };

/* ---------- 835 electronic remittance ---------- */
export const looks835 = t => /^\s*ISA/.test(t.slice(0, 200)) || /(^|[~\n\r])\s*ST\*835/.test(t.slice(0, 4000));
export function parse835(raw, file = '') {
  const out = { lines: [], payers: new Set(), checks: 0, claims: 0, warnings: [] };
  const text = raw.replace(/^\uFEFF/, '');
  const at = text.indexOf('ISA'); let es = '*', cs = ':', st = '~';
  if (at >= 0) {
    es = text[at + 3];
    // ISA has 16 elements; element 16 is the component separator, and the next character ends the segment
    let p = at, n = 0; while (n < 16 && p >= 0) { p = text.indexOf(es, p + 1); n++; }
    if (p > 0) { cs = text[p + 1]; st = text[p + 2]; if (st === '\r') st = '\n'; }
  }
  const segs = text.slice(Math.max(at, 0)).split(st).map(s => s.replace(/[\r\n]+/g, '').trim()).filter(Boolean);
  let payer = '', payerId = '', trace = '', checkDate = null, inPayer = false, claim = null, svc = null, group = 0;
  const flushSvc = () => {
    if (!svc) return; const c = claim, s = svc; svc = null;
    const pr = r => s.adj.filter(a => a.g === 'PR' && r.includes(a.r)).reduce((t, a) => t + a.amt, 0);
    const share = pr(['1', '2', '3', '66', '100', '122', '187', '241']);
    const calc = s.paid + share;
    out.lines.push({ file, payer: c.payer, payerId: c.payerId, trace: c.trace, checkDate: c.checkDate, status: c.status, filing: c.filing, product: c.product, group: c.group,
      claim: c.claim, acct: c.acct, initials: c.initials, npi: s.npi || c.npi, provider: c.provider, pos: c.pos,
      dos: s.dos || c.dos, code: s.code, mods: s.mods, asked: s.asked, units: s.units, charge: s.charge, paid: s.paid,
      deductible: pr(['1']), coins: pr(['2']), copay: pr(['3']), adj: s.adj, remarks: s.remarks.concat(c.remarks),
      allowed: s.b6 != null && s.b6 !== 0 ? s.b6 : calc, allowedFrom: s.b6 != null && s.b6 !== 0 ? 'stated' : 'worked out', allowedAlt: s.b6 != null && s.b6 !== 0 && Math.abs(s.b6 - calc) > 2 ? calc : null });
  };
  const cents = v => v === undefined || v === '' ? 0 : Math.round(parseFloat(v) * 100) || 0;
  for (const seg of segs) {
    const e = seg.split(es), id = e[0];
    if (id === 'ST') { flushSvc(); claim = null; payer = payerId = trace = ''; checkDate = null; inPayer = false; }
    else if (id === 'BPR') { out.checks++; checkDate = toDate(e[16]) || checkDate; }
    else if (id === 'TRN') trace = e[2] || '';
    else if (id === 'N1') { inPayer = e[1] === 'PR'; if (inPayer) { payer = tidy(e[2]); payerId = e[4] || ''; if (payer) out.payers.add(payer); } }
    else if (id === 'LX') { flushSvc(); }
    else if (id === 'CLP') {
      flushSvc(); out.claims++;
      claim = { payer, payerId, trace, checkDate, acct: e[1] || '', status: e[2] || '', charge: cents(e[3]), paid: cents(e[4]), filing: (e[6] || '').toUpperCase(), claim: e[7] || '', pos: e[8] || '',
        product: '', group: '', initials: '', npi: '', provider: '', dos: null, remarks: [], hadSvc: false };
    } else if (!claim) continue;
    else if (id === 'NM1' && e[1] === 'QC') claim.initials = ((e[4] || ' ')[0] + (e[3] || ' ')[0]).trim().toUpperCase();
    else if (id === 'NM1' && e[1] === '82') { claim.npi = e[9] || ''; claim.provider = tidy([e[4], e[3]].filter(Boolean).join(' ')); }
    else if (id === 'REF' && e[1] === 'CE') claim.product = tidy(e[2]);
    else if (id === 'REF' && e[1] === '1L') claim.group = (e[2] || '').trim();
    else if (id === 'REF' && e[1] === 'HPI' && svc) svc.npi = e[2] || '';
    else if (id === 'DTM' && svc && (e[1] === '472' || e[1] === '150')) svc.dos = toDate(e[2]) || svc.dos;
    else if (id === 'DTM' && !svc && (e[1] === '232' || (e[1] === '233' && !claim.dos))) claim.dos = toDate(e[2]) || claim.dos;
    else if (id === 'MOA' && !svc) claim.remarks.push(...e.slice(3, 8).filter(Boolean));
    else if (id === 'SVC') {
      flushSvc(); claim.hadSvc = true;
      const p = (e[1] || '').split(cs), q = (e[6] || '').split(cs);
      svc = { code: (p[1] || '').toUpperCase(), mods: p.slice(2, 6).filter(Boolean).map(x => x.toUpperCase()), charge: cents(e[2]), paid: cents(e[3]),
        units: e[5] ? Math.max(1, Math.round(parseFloat(e[5]))) || 1 : 1, asked: q[1] ? q[1].toUpperCase() : '', dos: null, adj: [], b6: null, remarks: [], npi: '' };
      if (svc.asked === svc.code) svc.asked = '';
      if (e[7] && !e[5]) svc.units = Math.max(1, Math.round(parseFloat(e[7]))) || 1;
    } else if (id === 'CAS' && svc) { for (let i = 2; i + 1 < e.length; i += 3) if (e[i]) svc.adj.push({ g: e[1], r: e[i].replace(/^0+(?=\d)/, ''), amt: cents(e[i + 1]) }); }
    else if (id === 'AMT' && svc && e[1] === 'B6') svc.b6 = cents(e[2]);
    else if (id === 'LQ' && svc) svc.remarks.push(e[2]);
  }
  flushSvc();
  if (!out.claims) out.warnings.push('No claims were found in this file.');
  else if (!out.lines.length) out.warnings.push('The claims in this file have no service lines, so there are no codes to check.');
  out.payers = [...out.payers];
  return out;
}
const tidy = s => (s || '').replace(/\s+/g, ' ').trim();

/* ---------- spreadsheets ---------- */
export function parseCSV(text) {
  const t = text.replace(/^\uFEFF/, ''); const head = t.slice(0, 5000).split(/\r?\n/).slice(0, 5).join('\n');
  const count = d => (head.match(new RegExp(d === '\t' ? '\\t' : '\\' + d, 'g')) || []).length;
  const d = ['\t', ',', ';', '|'].sort((a, b) => count(b) - count(a))[0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && cell.trim() === '') { q = true; cell = ''; }
    else if (c === d) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell.trim()); cell = ''; if (row.some(x => x !== '')) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell.trim()); if (row.some(x => x !== '')) rows.push(row);
  return rows;
}
const FIELDS = [                                                         // first match wins, so order matters
  ['dos', /date.{0,6}of.{0,6}service|service.{0,3}date|session.{0,3}date|appointment.{0,3}date|\bdos\b|^from$|from.{0,3}date|^date$/i],
  ['allowed', /allow|contracted|approved.{0,3}amount|negotiated|eligible.{0,3}amount/i],
  ['deductible', /deduct/i], ['coins', /co-?ins/i], ['copay', /co-?pay/i],
  ['share', /(patient|client|member).{0,3}(resp|owes|portion|balance|amount)/i],
  ['charge', /billed|charge|\bfee\b|amount.{0,3}bill/i],
  ['paid', /insurance.{0,3}(paid|payment)|\bpaid\b|payment.{0,3}amount|plan.{0,3}paid|payer.{0,3}paid/i],
  ['claim', /claim.{0,3}(#|no|num|id|ref|control)|\bicn\b|\bdcn\b|\btcn\b|^claim$/i],
  ['mods', /modif/i], ['units', /units?|\bqty\b|quantity/i], ['pos', /place.{0,3}of.{0,3}service|\bpos\b/i],
  ['code', /\bcpt\b|procedure|hcpcs|service.{0,3}code|billing.{0,3}code|^codes?$/i],
  ['payer', /payer|payor|insurance|carrier|\bplan\b/i],
  ['provider', /clinician|provider|therapist|rendering|practitioner/i],
  ['client', /client|patient|member|\bname\b/i], ['status', /status/i],
];
export function guessColumns(rows) {
  let best = { score: -1 };
  for (let h = 0; h < Math.min(rows.length, 15); h++) {                  // the header is not always the first row
    const map = {}; let score = 0;
    rows[h].forEach((c, i) => { for (const [k, re] of FIELDS) if (!(k in map) && re.test(c)) { map[k] = i; score += k === 'code' || k === 'dos' || k === 'allowed' ? 3 : 1; break; } });
    if (score > best.score) best = { score, header: h, map };
  }
  if (!('code' in best.map)) {                                            // no labelled code column: find one by its contents
    const body = rows.slice(best.header + 1, best.header + 40), n = Math.max(...rows.map(r => r.length));
    for (let i = 0; i < n; i++) if (body.filter(r => /^\s*(9\d{4}|G\d{4}|H\d{4})\b/i.test(r[i] || '')).length > body.length * .6) { best.map.code = i; break; }
  }
  return best;
}
export function linesFromRows(rows, header, map, file = '') {
  const out = { lines: [], skipped: 0 }, g = (r, k) => k in map && map[k] !== '' && map[k] != null ? r[map[k]] : undefined;
  for (const r of rows.slice(header + 1)) {
    const cell = String(g(r, 'code') ?? '').toUpperCase(), m = cell.match(/\b(\d{5}|[A-Z]\d{4})\b/), dos = toDate(g(r, 'dos'));
    if (!m || !dos) { out.skipped++; continue; }
    const tail = cell.slice(m.index + 5).match(/^[-:, ]+([A-Z0-9]{2})(?:[-:, ]+([A-Z0-9]{2}))?(?![A-Z0-9])/);
    const paid = toCents(g(r, 'paid')), ded = toCents(g(r, 'deductible')), co = toCents(g(r, 'coins')), cp = toCents(g(r, 'copay')), sh = toCents(g(r, 'share'));
    let allowed = toCents(g(r, 'allowed')), from = 'stated';
    if (allowed == null && paid != null) { const parts = [ded, co, cp].filter(x => x != null); allowed = paid + (parts.length ? parts.reduce((a, b) => a + b, 0) : sh || 0); from = 'worked out'; }
    if (allowed == null) { out.skipped++; continue; }
    const name = String(g(r, 'client') ?? '').trim(), charge = toCents(g(r, 'charge'));
    out.lines.push({ file, payer: tidy(g(r, 'payer')) || 'Insurer not named', payerId: '', trace: '', checkDate: null, status: '1', filing: '', product: '', group: '', claim: tidy(g(r, 'claim')), acct: '',
      initials: name ? (name.includes(',') ? name.split(',').reverse() : name.split(/\s+/)).map(x => x.trim()[0] || '').join('').slice(0, 2).toUpperCase() : '',
      npi: '', provider: tidy(g(r, 'provider')), pos: tidy(g(r, 'pos')), dos, code: m[1], mods: [...new Set([...String(g(r, 'mods') ?? '').toUpperCase().split(/[^A-Z0-9]+/).filter(x => x.length === 2), ...(tail ? [tail[1], tail[2]].filter(Boolean) : [])])],
      asked: '', units: Math.max(1, Math.round(parseFloat(g(r, 'units'))) || 1), charge: charge ?? 0, paid: paid ?? 0, deductible: ded || 0, coins: co || 0, copay: cp || 0, adj: [], remarks: [], allowed, allowedFrom: from, allowedAlt: null });
  }
  return out;
}

/* ---------- plans ---------- */
export const planKey = l => [l.payer, l.product, l.group, l.filing].join('|');
// What the file itself says about the kind of coverage (835 claim filing indicator, product name).
const OUT = { __proto__: null, HM: 'HMO', 16: 'Medicare HMO', MA: 'Medicare', MB: 'Medicare', MC: 'Medicaid', CH: 'Tricare', FI: 'Federal employee plan', VA: 'Veterans Affairs', WC: 'workers’ compensation', AM: 'auto insurance', LM: 'liability insurance', OF: 'another federal program', TV: 'a Title V program', DS: 'disability insurance', 17: 'dental plan' };
export function planHint(l) {
  const n = `${l.payer} ${l.product}`;
  if (OUT[l.filing]) return { scope: 'no', kind: 'hmo_or_public', why: `The file marks this as ${OUT[l.filing]}.` };
  if (/\bHMO\b|medicaid|medicare|all ?kids|tricare|champus|\bFEP\b|federal employee|county ?care|meridian|molina/i.test(n)) return { scope: 'no', kind: 'hmo_or_public', why: 'The name points to an HMO or a public program.' };
  if (l.filing === '12' || /\bPPO\b/i.test(n)) return { scope: 'ask', kind: 'ppo', why: 'The file marks this as a PPO, which is a good sign.' };
  if (l.filing === '14' || /\bEPO\b/i.test(n)) return { scope: 'ask', kind: 'epo', why: 'The file marks this as an EPO. Ask whether it is issued as a PPO or an HMO.' };
  return { scope: 'ask', kind: '', why: 'The file doesn’t say what kind of plan this is.' };
}
// answers: type ppo|hmo|public, funding insured|self, employer public|other, issued il|other, start yyyy-mm-dd
export function planVerdict(a = {}) {
  if (a.type === 'hmo') return { scope: 'no', why: 'HMO plans are outside this law.' };
  if (a.type === 'public') return { scope: 'no', why: 'Medicare, Medicaid, Tricare and federal employee plans are outside this law.' };
  if (a.funding === 'self' && a.employer === 'other') return { scope: 'no', why: 'Self-funded plans are only covered when the employer is an Illinois county, city, town or school district.' };
  if (a.issued === 'other') return { scope: 'no', why: 'Policies issued to employers in another state are generally outside this law.' };
  if (a.type === 'ppo' && (a.funding === 'insured' && a.issued === 'il' || a.funding === 'self' && a.employer === 'public')) return { scope: 'yes', why: a.funding === 'insured' ? 'Illinois PPO coverage, insured: covered.' : 'Self-funded, but for an Illinois county, city or school district: covered.' };
  return { scope: 'ask', why: 'Still needs an answer.' };
}

/* ---------- checking ---------- */
const TOL = 2;                                                            // two cents: insurers round differently
export function cleanLines(lines) {                                       // drop duplicates and cancelled payments
  const seen = new Set(), uniq = []; let dupes = 0, reversed = 0;
  for (const l of lines) {
    const k = [l.payer, l.claim, l.acct, l.dos, l.code, l.mods.join(), l.status, l.charge, l.paid, l.allowed, l.trace, l.initials].join('|');
    if (l.claim || l.trace) { if (seen.has(k)) { dupes++; continue; } seen.add(k); }
    uniq.push(l);
  }
  const drop = new Set();
  uniq.forEach((l, i) => {
    if (l.status !== '22') return; drop.add(i);
    const j = uniq.findIndex((o, n) => !drop.has(n) && o.status !== '22' && o.acct === l.acct && o.payer === l.payer && o.dos === l.dos && o.code === l.code && Math.abs(o.charge) === Math.abs(l.charge) && Math.abs(o.paid) === Math.abs(l.paid));
    if (j >= 0) { drop.add(j); reversed++; }
  });
  return { lines: uniq.filter((_, i) => !drop.has(i)), dupes, reversed };
}
export function checkLine(l, { area, license, plan = {}, reading = 'license' }) {
  const f = floorFor(l.code, area, license, l.dos), r = { ...l, area, license, floor: null, floorFull: null, gap: 0, gapFull: 0, clientShare: 0, billedLow: false };
  const set = (verdict, note = '') => { r.verdict = verdict; r.note = note; return r; };
  if (['2', '3', '20', '21'].includes(l.status) || l.adj.some(a => a.g === 'OA' && a.r === '23')) return set('look', 'Another insurer paid first on this one. Check it by hand.');
  if (l.status === '25') return set('look', 'An estimate, not a payment.');
  if (f.status === 'unpriced') return set('nofloor', 'Medicare has no price for this code, so the law sets no floor for it.');
  if (f.status === 'unknown') return set('nocode', 'This code isn’t in our table yet.');
  r.floor = f.floor * l.units; r.floorFull = f.floorFull * l.units;
  if (f.status === 'license') r.note = `Medicare doesn’t usually pay this code to a ${LICENSES[license].name}.`;
  if (l.allowed <= 0) return set('denied', denial(l));
  if (l.adj.some(a => a.g === 'PR' && ['45', '242'].includes(a.r)) || l.adj.some(a => a.r === '242')) return set('look', 'This looks like it was paid out of network. The floor is only for in-network payments.');
  if (l.mods.includes('52') || l.mods.includes('53')) return set('look', 'Billed as a shortened service, so the full floor may not apply.');
  const target = reading === 'full' ? r.floorFull : r.floor;
  r.gap = Math.max(0, target - l.allowed); if (r.gap <= TOL) r.gap = 0;
  r.gapFull = Math.max(0, r.floorFull - l.allowed); if (r.gapFull <= TOL) r.gapFull = 0;
  r.billedLow = l.charge > 0 && l.charge < target - TOL;
  if (r.gap) r.clientShare = l.paid <= 0 && l.deductible > 0 ? r.gap : l.coins > 0 && l.allowed > 0 ? Math.round(r.gap * l.coins / Math.max(1, l.allowed - l.deductible - l.copay)) : 0;
  const v = plan.scope || 'ask';
  if (l.dos > DATA_END) return set('later', 'We don’t have 2028 rates yet.');
  if (v === 'no') return set('out', plan.why || 'This plan is outside the law.');
  if (l.dos < LAW_START) return set('before', 'From before the law starts.');
  if (plan.start && l.dos < plan.start) return set('early', `The floor starts for this plan on ${niceDate(plan.start)}.`);
  if (!r.gap) return set('ok');
  if (v === 'yes' && plan.start) return set('short');
  return set('maybe', 'Short if the plan is covered.');
}
const REASONS = { __proto__: null, 1: 'deductible', 16: 'missing or wrong information', 18: 'an exact duplicate', 22: 'another insurer should pay first', 26: 'before coverage began', 27: 'after coverage ended', 29: 'filed too late', 31: 'client not recognized', 50: 'called not medically necessary', 96: 'not covered', 97: 'counted as part of another service', 109: 'sent to the wrong insurer', 119: 'benefit limit reached', 197: 'no authorization on file', 204: 'not covered by this plan' };
function denial(l) { const a = l.adj.find(x => REASONS[x.r] && x.r !== '1') || l.adj[0]; return a && REASONS[a.r] ? `Nothing was allowed: ${REASONS[a.r]} (reason code ${a.r}).` : 'Nothing was allowed on this line.'; }

export function checkAll(lines, { area, license, plans = {}, providers = {}, reading = 'license' }) {
  const c = cleanLines(lines);
  const rows = c.lines.map(l => { const p = providers[l.npi || l.provider] || {}; return checkLine(l, { area: p.area || area, license: p.license || license, plan: plans[planKey(l)] || planHint(l), reading }); });
  const sum = (v, k) => rows.filter(r => v.includes(r.verdict)).reduce((t, r) => t + r[k], 0), n = v => rows.filter(r => v.includes(r.verdict)).length;
  return { rows, dupes: c.dupes, reversed: c.reversed, total: rows.length,
    short: { n: n(['short']), amount: sum(['short'], 'gap'), client: sum(['short'], 'clientShare') },
    maybe: { n: n(['maybe']), amount: sum(['maybe'], 'gap'), client: sum(['maybe'], 'clientShare') },
    before: { n: rows.filter(r => r.verdict === 'before' && r.gap).length, amount: sum(['before'], 'gap') },
    // clears the cautious floor, but not the full physician-rate floor (only possible for licences Medicare pays less)
    full: { n: rows.filter(r => ['ok', 'short', 'maybe'].includes(r.verdict) && r.gapFull > r.gap).length, amount: rows.filter(r => ['ok', 'short', 'maybe'].includes(r.verdict)).reduce((t, r) => t + r.gapFull - r.gap, 0) },
    ok: n(['ok']), out: n(['out']), early: n(['early']), denied: n(['denied']), look: n(['look']), other: n(['nofloor', 'nocode', 'later']) };
}
export function findPlans(lines) {
  const m = new Map();
  for (const l of lines) { const k = planKey(l); if (!m.has(k)) m.set(k, { key: k, payer: l.payer, product: l.product, group: l.group, filing: l.filing, hint: planHint(l), n: 0, first: l.dos, last: l.dos }); const p = m.get(k); p.n++; if (l.dos < p.first) p.first = l.dos; if (l.dos > p.last) p.last = l.dos; }
  return [...m.values()].sort((a, b) => b.n - a.n);
}
export function findProviders(lines) {
  const m = new Map();
  for (const l of lines) { const k = l.npi || l.provider; if (!k) continue; if (!m.has(k)) m.set(k, { key: k, name: l.provider || `NPI ${l.npi}`, npi: l.npi, n: 0, guess: null }); const p = m.get(k); p.n++; if (!p.guess) p.guess = licenseFromMods(l.mods, l.code); }
  return [...m.values()].sort((a, b) => b.n - a.n);
}
export const licenseFromMods = (mods, code) => mods.includes('AJ') || mods.includes('HO') ? 'masters' : mods.includes('AH') || mods.includes('HP') ? 'psychologist' : mods.includes('SA') ? 'np' : CODES[code] && !CODES[code].lic.includes('masters') && CODES[code].lic.includes('psychologist') ? 'psychologist' : null;
export function toCSV(rows) {
  const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v) && !/^-?\d/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const d = c => c == null ? '' : (c / 100).toFixed(2), L = { short: 'Short', maybe: 'Short if the plan is covered', ok: 'At or above the floor', out: 'Plan not covered by the law', early: 'Plan year has not started', before: 'Before the law', denied: 'Nothing allowed', look: 'Check by hand', nofloor: 'No floor for this code', nocode: 'Code not in table', later: 'After 2027' };
  return [['Result', 'Insurer', 'Group', 'Claim number', 'Client initials', 'Date of service', 'Code', 'Modifiers', 'Units', 'Billed', 'Allowed', 'Floor', 'Short by', 'Floor at full Medicare rate', 'Clinician', 'Note'],
    ...rows.map(r => [L[r.verdict], r.payer, r.group, r.claim, r.initials, r.dos, r.code, r.mods.join(' '), r.units, d(r.charge), d(r.allowed), d(r.floor), d(r.gap), d(r.floorFull), r.provider || r.npi, r.note])].map(r => r.map(q).join(',')).join('\r\n');
}
