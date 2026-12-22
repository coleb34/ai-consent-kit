import * as D from './data.js?v=096aec94';
import * as E from './engine.js?v=096aec94';
import * as L from './letters.js?v=096aec94';

/* Everything below runs on the visitor's device. The page's security policy blocks it from contacting any server. */
const CONFIG = window.RFC_CONFIG || {};                                   // { checkout, price, unlock: [sha256 of codes] }
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const { money, dollars, niceDate } = E;
const store = { get(k, d) { try { const v = localStorage.getItem('rfc.' + k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rfc.' + k, JSON.stringify(v)); } catch { /* private mode: nothing is remembered */ } }, clear() { try { Object.keys(localStorage).filter(k => k.startsWith('rfc.')).forEach(k => localStorage.removeItem(k)); } catch { /* same */ } } };
const S = { license: store.get('license', 'masters'), county: store.get('county', 'Cook'), fees: store.get('fees', {}), plans: store.get('plans', {}), providers: store.get('providers', {}), me: store.get('me', {}), reading: store.get('reading', 'license'),
  files: [], filter: null, open: null, shown: 12, skipLow: false, showAll: false, paid: store.get('paid', false) };
const save = (...k) => k.forEach(x => store.set(x, S[x]));
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v); } for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); return e; };
const put = (el, ...kids) => { el.replaceChildren(...kids.flat(Infinity).filter(x => x != null && x !== false).map(x => x.nodeType ? x : document.createTextNode(x))); return el; };
const area = () => E.areaOfCounty(S.county) || 'rest';
const count = (n, a, b = a + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? a : b}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
let toastT; const toast = m => { $$('.toast').forEach(x => x.remove()); const t = h('div', { cls: 'toast', role: 'status' }, m); document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2600); };
async function copy(text, said = 'Copied') { try { await navigator.clipboard.writeText(text); } catch { const a = h('textarea', { style: 'position:fixed;opacity:0' }); a.value = text; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } toast(said); }
function download(name, data, type) { const u = URL.createObjectURL(new Blob([data], { type })), a = h('a', { href: u, download: name.replace(/[^\w .()-]+/g, ' ').replace(/\s+/g, ' ').trim() }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4e3); }

/* ---------- your minimum ---------- */
const licShort = l => D.LICENSES[l].name;
const order = ['90837', '90834', '90832', '90791', '90847', '90846', '90853', '90792', '99214', '99213', '90833', '90836', '90838', '96130', '96131', '96136', '96137', '90839', '90840', '90785', '99492', '99493', '99494', 'G0396', 'G0397', 'G2011'];
const mine = () => order.filter(c => D.CODES[c].lic.includes(S.license));
const lead = () => S.license === 'psychiatrist' || S.license === 'np' ? '99214' : '90837';
function renderSign() {
  const a = area(), first = lead(), f = E.floorFor(first, a, S.license), A = D.AREAS[a];
  $('#lic').value = S.license; $('#county').value = S.county;
  put($('#s-what'), 'The least an Illinois PPO plan may pay for a ', h('span', { cls: 'nw' }, first === '99214' ? 'moderate office visit' : '60-minute session'));
  $('#s-big').textContent = money(f.floor);
  $('#s-who').textContent = `${licShort(S.license)} · ${S.county} County · code ${first}`;
  put($('#s-rows'), mine().filter(c => c !== first).slice(0, 6).map(c => h('tr', {}, h('td', { cls: 'c' }, c), h('td', {}, D.CODES[c].name), h('td', {}, money(E.floorFor(c, a, S.license).floor)))));
  const less = D.LICENSES[S.license].pct < 100, now = E.periodOf(E.rateDay()), next = E.nextPeriod(E.rateDay()), then = next && E.floorFor(first, a, S.license, next.from);
  $('#s-when').textContent = `For in-network sessions, ${E.span(now)}, once the client’s 2027 plan year starts. 141.7% of Medicare’s rate.`;
  $('#higher').hidden = !less;
  if (less) $('#higher').textContent = `It could be higher. The law doesn’t say the minimum drops by license. At the full Medicare rate, this one would be ${money(f.floorFull)}.`;
  $('#later').hidden = !then || then.floor >= f.floor;
  if (then) $('#later').textContent = `It could drop on ${E.longDay(next.from)}, when an increase Congress gave Medicare runs out. This one would go to ${money(then.floor)}. As of ${E.longDay(D.CHECKED)}, a bill to extend the increase had passed Congress and was waiting to be signed.`;
  $('#area-note').textContent = a === 'rest' ? `Medicare groups ${S.county} County with most of the state.` : a === 'chicago' ? 'Medicare treats Cook County as its own area.' : `Medicare groups ${S.county} County with ${A.counties.length > 4 ? A.counties.filter(c => c !== S.county).slice(0, 3).join(', ') + ' and others' : A.counties.filter(c => c !== S.county).join(', ').replace(/, ([^,]+)$/, ' and $1')}.`;
  const x = $('#worked'); if (x) x.textContent = `Medicare’s rate for ${first} in ${A.short} is ${money(f.medicareFull)}, ${E.span(now)}.${less ? ` Medicare pays ${S.license === 'np' ? 'a nurse practitioner or PA' : 'an LCSW, LCPC or LMFT'} ${D.LICENSES[S.license].pct}% of that, which is ${money(f.medicare)}.` : ''} Illinois sets the minimum at 141.7% of ${less ? 'that' : 'it'}: ${money(f.floor)}.`;
  $$('[data-floor]').forEach(e => { e.textContent = money(E.floorFor(e.dataset.floor, a, S.license).floor); });
}
/* ---------- what you bill ---------- */
function renderFees() {
  const a = area(), codes = S.showAll ? mine() : mine().slice(0, 7), box = $('#fees');
  put(box, codes.map(c => {
    const f = E.floorFor(c, a, S.license), out = h('div', { cls: 'say2', role: 'status' });
    const judge = () => { const v = E.toCents(S.fees[c]); out.className = 'say2'; if (v == null) { out.textContent = ''; return; }
      if (v < f.floor) { out.classList.add('bad'); out.textContent = `Raise it by at least ${money(f.floor - v)}.`; } else if (v < f.floorFull) { out.textContent = `Clears the lower figure. ${money(f.floorFull)} would clear both.`; } else { out.classList.add('good'); out.textContent = 'High enough.'; } };
    const i = h('input', { cls: 'in', inputmode: 'decimal', autocomplete: 'off', placeholder: '0.00', 'aria-label': `What you bill for ${c}, ${D.CODES[c].name}`, value: S.fees[c] || '' });
    i.addEventListener('input', () => { S.fees[c] = i.value; save('fees'); judge(); feeSum(); }); judge();
    return h('div', { cls: 'li' }, h('div', {}, h('b', {}, D.CODES[c].name), h('div', { cls: 'min' }, `${c} · minimum `, h('strong', {}, money(f.floor)))), h('div', { cls: 'pre' }, i), out);
  }));
  const all = mine().length; $('#fees-more').hidden = all <= 7; $('#fees-more').textContent = S.showAll ? 'Show fewer codes' : `Show all ${all} codes`; feeSum();
}
function feeSum() { const a = area(), low = mine().filter(c => { const v = E.toCents(S.fees[c]); return v != null && v < E.floorFor(c, a, S.license).floor; }), some = mine().some(c => E.toCents(S.fees[c]) != null);
  $('#fee-sum').textContent = !some ? '' : low.length ? `${count(low.length, 'fee')} below the minimum. Change ${low.length === 1 ? 'it' : 'them'} in your billing software before your first January claim.` : 'Every fee you entered clears the minimum.'; $('#fee-copy').hidden = !some; }

/* ---------- is this plan covered ---------- */
const Q = {
  type: ['What kind of plan is it?', [['ppo', 'PPO'], ['hmo', 'HMO'], ['public', 'Medicare, Medicaid, Tricare or federal'], ['', 'Not sure']]],
  funding: ['Who pays the claims?', [['insured', 'The insurer'], ['self', 'The employer (self-funded)'], ['', 'Not sure']]],
  issued: ['Where was the policy issued?', [['il', 'Illinois'], ['other', 'Another state'], ['', 'Not sure']]],
  employer: ['Is the employer an Illinois county, city, town or school district?', [['public', 'Yes'], ['other', 'No'], ['', 'Not sure']]],
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
let uid = 0;
function planForm(a, change) {
  const set = (k, v) => { a[k] = v; if (k === 'type' || k === 'funding') { delete a.issued; delete a.employer; } if (k === 'type' && v !== 'ppo') delete a.funding; change(a); };
  const ask = k => { const id = 'q' + ++uid; return h('fieldset', { cls: 'q' }, h('legend', {}, Q[k][0]), h('div', { cls: 'opts' }, Q[k][1].map(([v, t]) => h('label', {}, h('input', { type: 'radio', name: id, checked: k in a && a[k] === v, onchange: () => set(k, v) }), h('span', {}, t))))); };
  const v = E.planVerdict(a), out = [ask('type')];
  if (a.type === 'ppo') { out.push(ask('funding')); if (a.funding === 'insured') out.push(ask('issued')); if (a.funding === 'self') out.push(ask('employer')); }
  if (v.scope === 'yes') { const s = h('select', { cls: 'in', style: 'max-width:240px', onchange: e => { if (e.target.value) a.start = e.target.value; else delete a.start; change(a); } }, h('option', { value: '' }, 'Not sure'), MONTHS.map((m, i) => h('option', { value: `2027-${String(i + 1).padStart(2, '0')}-01` }, `${m} 2027`))); s.value = a.start || ''; out.push(h('label', { cls: 'f q' }, 'When does its 2027 plan year start?', s)); }
  return out;
}
function verdictBox(a) {
  const v = E.planVerdict(a), touched = Object.keys(a).length;
  if (!touched) return h('div', { cls: 'verdict' }, h('h3', {}, 'Answer from the insurance card'), h('p', {}, 'If the card doesn’t say, call the provider line and ask the three questions here.'));
  if (v.scope === 'no') return h('div', { cls: 'verdict' }, h('h3', {}, 'Not covered'), h('p', {}, `${v.why} Your contract rate still applies.`));
  if (v.scope === 'yes') return h('div', { cls: 'verdict' }, h('h3', { cls: 'good' }, 'Covered'), h('p', {}, a.start ? a.start === '2027-01-01' ? 'Every session from January 1, 2027 on must be paid at the minimum or more.' : `Sessions from ${niceDate(a.start)} on must be paid at the minimum or more. Before that, the old rate stands.` : 'Now find out when its plan year starts. The minimum begins on that day, not before.'));
  return h('div', { cls: 'verdict' }, h('h3', {}, 'Can’t tell yet'), h('p', {}, 'Call the provider line on the card and ask the questions you’re missing.'));
}
const tryPlan = {};
function renderPlanTest() { put($('#plan-form'), planForm(tryPlan, () => { renderPlanTest(); })); put($('#plan-out'), verdictBox(tryPlan)); }
const SCRIPT = 'Hi, I’m an in-network mental health provider in Illinois and I have three questions about a member’s plan.\n1. Is this plan fully insured or self-funded?\n2. Was it issued in Illinois, and is it a PPO or an HMO?\n3. What date does its plan year start?\nCould I have your name and a reference number for this call?\n(If it’s self-funded, also ask whether the employer is an Illinois county, city, town or school district.)';

/* ---------- reading files ---------- */
async function addFiles(list) {
  const errs = [];
  for (const f of list) {
    try { await addOne(f.name, new Uint8Array(await f.arrayBuffer())); } catch (e) { errs.push(`${f.name}: ${e.message || 'could not be read.'}`); }
  }
  renderFiles(errs); renderResults(true);
}
async function addOne(name, u8) {
  if (S.files.some(f => f.name === name && f.size === u8.length)) return;
  if (u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44) throw new Error('PDFs can’t be read yet. Ask your billing software or clearinghouse for the ERA (835) file, or type the payments in.');
  if (u8[0] === 0x50 && u8[1] === 0x4B) {
    const entries = await L.unzip(u8);
    if (entries.some(e => e.name.startsWith('xl/'))) return addRows(name, await L.xlsxRows(entries), u8.length);
    let n = 0; for (const e of entries) { if (/(^|\/)(__MACOSX|\.)/.test(e.name)) continue; try { await addOne(`${name} / ${e.name}`, await e.data()); n++; } catch { /* skip files inside the zip that aren't remittances */ } }
    if (!n) throw new Error('nothing in this zip looked like a remittance or a spreadsheet.'); return;
  }
  if (u8[0] === 0xD0 && u8[1] === 0xCF) throw new Error('This is an old Excel format. Save it as .xlsx or .csv and try again.');
  const text = new TextDecoder(u8[0] === 0xFF && u8[1] === 0xFE ? 'utf-16le' : 'utf-8').decode(u8);
  if (E.looks835(text)) { const p = E.parse835(text, name); if (!p.lines.length) throw new Error(p.warnings[0] || 'no payments were found.'); S.files.push({ name, size: u8.length, kind: '835', lines: p.lines, about: count(p.lines.length, 'payment') }); return; }
  if (/\u0000/.test(text.slice(0, 2000))) throw new Error('this kind of file can’t be read.');
  addRows(name, E.parseCSV(text), u8.length);
}
function addRows(name, rows, size) {
  if (rows.length < 2) throw new Error('no rows were found.');
  const g = E.guessColumns(rows), f = { name, size, kind: 'sheet', rows, header: g.header, map: g.map, lines: [] }; mapRows(f);
  f.ask = !('dos' in f.map) || !('code' in f.map) || !('allowed' in f.map) && !('paid' in f.map) || !f.lines.length; S.files.push(f);
}
function mapRows(f) { const r = E.linesFromRows(f.rows, f.header, f.map, f.name); f.lines = r.lines; f.about = `${count(r.lines.length, 'payment')}${r.skipped ? `, ${count(r.skipped, 'row')} skipped` : ''}`; }
const NEED = [['dos', 'Date of service'], ['code', 'Code'], ['allowed', 'Allowed amount'], ['charge', 'Billed amount'], ['payer', 'Insurer'], ['paid', 'Insurer paid'], ['copay', 'Copay'], ['coins', 'Coinsurance'], ['deductible', 'Deductible'], ['claim', 'Claim number'], ['units', 'Units'], ['provider', 'Clinician']];
function mapper(f) {
  const cols = f.rows[f.header], opts = v => [h('option', { value: '' }, 'Not in this file'), cols.map((c, i) => h('option', { value: String(i), selected: String(v) === String(i) }, c || `Column ${i + 1}`))];
  return h('div', { cls: 'script', style: 'margin:10px 0 18px' }, h('p', {}, f.lines.length ? 'These are the columns we used.' : 'Tell us which column is which. We need the date, the code, and the allowed amount (or what the insurer paid plus the client’s part).'),
    h('div', { cls: 'grid' }, NEED.map(([k, t]) => h('label', { cls: 'f' }, t, h('select', { cls: 'in', onchange: e => { if (e.target.value === '') delete f.map[k]; else f.map[k] = +e.target.value; mapRows(f); renderFiles(); renderResults(); } }, opts(f.map[k]))))));
}
function renderFiles(errs = []) {
  put($('#files'), S.files.map(f => h('li', {}, h('span', {}, h('strong', {}, f.name), ' ', h('span', { cls: 'mute' }, f.about)), h('span', { cls: 'row' }, f.kind === 'sheet' && h('button', { cls: 'txt', onclick: () => { f.ask = !f.ask; renderFiles(); } }, f.ask ? 'Hide columns' : 'Columns'), h('button', { cls: 'txt', 'aria-label': `Remove ${f.name}`, onclick: () => { S.files.splice(S.files.indexOf(f), 1); renderFiles(); renderResults(); } }, 'Remove')))));
  put($('#maps'), S.files.filter(f => f.ask).map(mapper));
  put($('#errs'), errs.map(e => h('div', { cls: 'msg', role: 'alert' }, e)));
}
/* typed-in payments */
function renderTyped() {
  const box = $('#typed'); if (box.hidden) return;
  const v = {}, fld = (k, t, a = {}) => h('label', { cls: 'f' }, t, v[k] = h('input', { cls: 'in', autocomplete: 'off', ...a }));
  const code = h('select', { cls: 'in' }, order.map(c => h('option', { value: c }, `${c} · ${D.CODES[c].name}`))); code.value = lead();
  const last = S.files.find(f => f.kind === 'typed')?.lines.at(-1);
  put(box, h('form', { onsubmit: e => { e.preventDefault(); const dos = v.dos.value, allowed = E.toCents(v.allowed.value); if (!dos || allowed == null) return;
    let f = S.files.find(x => x.kind === 'typed'); if (!f) S.files.push(f = { name: 'Typed in', kind: 'typed', lines: [] });
    f.lines.push({ file: 'typed', payer: v.payer.value.trim() || 'Insurer not named', payerId: '', trace: '', checkDate: null, status: '1', filing: '', product: '', group: '', claim: v.claim.value.trim(), acct: '', initials: '', npi: '', provider: '', pos: '', dos, code: code.value, mods: [], asked: '', units: 1, charge: E.toCents(v.charge.value) || 0, paid: allowed, deductible: 0, coins: 0, copay: 0, adj: [], remarks: [], allowed, allowedFrom: 'stated', allowedAlt: null });
    f.about = count(f.lines.length, 'payment'); renderFiles(); renderTyped(); renderResults(true, false); toast('Added'); } },
    h('div', { cls: 'grid' }, fld('dos', 'Date of service', { type: 'date', required: true, min: '2026-01-01', max: '2027-12-31', value: last?.dos }), h('label', { cls: 'f' }, 'Code', code), fld('allowed', 'Allowed amount', { inputmode: 'decimal', required: true, placeholder: '133.67' }), fld('charge', 'What you billed', { inputmode: 'decimal', placeholder: '200.00' }), fld('payer', 'Insurer', { value: last?.payer }), fld('claim', 'Claim number (optional)')),
    h('div', { cls: 'row', style: 'margin-top:14px' }, h('button', { cls: 'btn' }, 'Add payment'), h('span', { cls: 'small mute' }, 'The allowed amount is on the remittance. It’s what the insurer paid plus the client’s part.'))));
}
/* a made-up practice, built as a real 835 file so people see the whole thing work */
function sampleFile() {
  const lines = [], seg = (...e) => lines.push(e.join('*')); let ctl = 0, r = 4; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647, m = c => (c / 100).toFixed(2);
  seg('ISA', '00', ' '.repeat(10), '00', ' '.repeat(10), 'ZZ', 'SAMPLE'.padEnd(15), 'ZZ', 'SAMPLE'.padEnd(15), '270215', '1200', '^', '00501', '000000001', '0', 'P', ':'); seg('GS', 'HP', 'A', 'B', '20270215', '1200', '1', 'X', '005010X221A1');
  const fl = c => E.floorFor(c, area(), S.license, '2027-01-15').floor;   // “paid enough” means enough for this visitor’s county and license
  const P = [['PRAIRIE HEALTH PPO', '12', 'LAKEFRONT CAFE GROUP', [['90837', 13367], ['90834', 9950], ['90837', 13367], ['90791', 15200]], 13], ['PRAIRIE HEALTH PPO', '12', 'NORTH SHORE DENTAL', [['90837', 13367], ['90837', fl('90837')]], 6], ['LAKE STATES PPO', '12', 'RIVER CITY SCHOOLS', [['90837', fl('90837')], ['90847', fl('90847') + 100], ['90834', fl('90834')]], 7], ['HEARTLAND CARE', 'CI', 'BIG RETAILER', [['90837', 10500]], 5], ['PRAIRIE HEALTH HMO', 'HM', 'CITY GYM', [['90837', 9800], ['90834', 8000]], 5]];
  P.forEach(([payer, fi, grp, codes, n], pi) => { seg('ST', '835', String(pi + 1).padStart(4, '0')); seg('BPR', 'I', '1', 'C', 'ACH', ...Array(11).fill(''), '20270215'); seg('TRN', '1', 'EFT77' + pi, '1'); seg('N1', 'PR', payer); seg('N1', 'PE', 'SAMPLE COUNSELING'); seg('LX', '1');
    for (let i = 0; i < n; i++) { const [code, al] = codes[i % codes.length], day = 4 + Math.floor(i * 40 / n + rnd() * 3), d = new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10).replace(/-/g, ''), ch = code === '90791' ? 17500 : Math.max(20000, Math.ceil(al / 1000) * 1000), open = rnd() < .16, cp = open ? 0 : 3000, ded = open ? al : 0, paid = al - cp - ded; ctl++;
      seg('CLP', 'S' + ctl, '1', m(ch), m(paid), m(cp + ded), fi, '27' + (40210 + ctl * 137), '11', '1'); seg('NM1', 'QC', '1', 'SAMPLE', 'CLIENT'); seg('REF', '1L', grp); seg('SVC', `HC:${code}${i % 3 ? '' : ':95'}`, m(ch), m(paid), '', '1'); seg('DTM', '472', d); seg('CAS', 'CO', '45', m(ch - al)); if (cp) seg('CAS', 'PR', '3', m(cp)); if (ded) seg('CAS', 'PR', '1', m(ded)); seg('AMT', 'B6', m(al)); }
    seg('SE', '1', String(pi + 1).padStart(4, '0')); });
  seg('GE', '1', '1'); seg('IEA', '1', '000000001'); return lines.join('~') + '~';
}
const SAMPLE_PLANS = { 'LAKEFRONT CAFE GROUP': { type: 'ppo', funding: 'insured', issued: 'il', start: '2027-01-01' }, 'NORTH SHORE DENTAL': { type: 'ppo', funding: 'insured', issued: 'il', start: '2027-02-01' }, 'RIVER CITY SCHOOLS': { type: 'ppo', funding: 'self', employer: 'public', start: '2027-01-01' } };
function loadSample(jump = true) {
  S.files = S.files.filter(f => f.kind !== 'sample'); const p = E.parse835(sampleFile(), 'Made-up practice'); S.files.push({ name: 'Made-up practice', kind: 'sample', lines: p.lines, about: count(p.lines.length, 'payment') });
  for (const l of p.lines) if (SAMPLE_PLANS[l.group] && !S.plans[E.planKey(l)]) S.plans[E.planKey(l)] = { ...SAMPLE_PLANS[l.group] };
  renderFiles(); renderResults(jump);
}

/* ---------- results ---------- */
const locked = () => !!CONFIG.checkout && !S.paid && S.files.some(f => f.kind !== 'sample');   // the made-up practice always shows everything
const lineList = () => S.files.flatMap(f => f.lines);
const planRule = a => ({ ...E.planVerdict(a), start: a.start });
function compute(lines) {
  const plans = {}; for (const p of E.findPlans(lines)) { const a = S.plans[p.key]; plans[p.key] = a && Object.keys(a).length ? planRule(a) : { scope: p.hint.scope, why: p.hint.why }; }
  const prov = {}; for (const p of E.findProviders(lines)) prov[p.key] = { license: S.providers[p.key]?.license || p.guess || S.license, area: S.providers[p.key]?.area || area() };
  return E.checkAll(lines, { area: area(), license: S.license, plans, providers: prov, reading: S.reading });
}
const TAG = { short: r => ['short', `Short ${money(r.gap)}`], maybe: r => ['maybe', `Short ${money(r.gap)} if covered`], ok: () => ['ok', 'Paid enough'], out: () => ['', 'Plan not covered'], early: () => ['', 'Plan year not started'], before: r => r.gap ? ['', `${money(r.gap)} under`] : ['ok', 'Already enough'], denied: () => ['', 'Nothing allowed'], look: () => ['', 'Check by hand'], nofloor: () => ['', 'No minimum'], nocode: () => ['', 'Code not in our table'], later: () => ['', 'After 2027'] };
const GROUPS = [['short', 'Short', ['short']], ['maybe', 'If covered', ['maybe']], ['before', 'Before 2027', ['before']], ['ok', 'Paid enough', ['ok']], ['rest', 'Everything else', ['out', 'early', 'denied', 'look', 'nofloor', 'nocode', 'later']]];
function renderResults(jump = false, smooth = true) {
  const box = $('#results'), lines = lineList(); if (!lines.length) { put(box); return; }
  const R = compute(lines), plans = E.findPlans(lines), prov = E.findProviders(lines), body = [];
  const head = R.short.n ? [h('p', { cls: 'total' }, h('span', { cls: 'bad' }, money(R.short.amount)), ` short on ${count(R.short.n, 'payment')}.`)]
    : R.maybe.n ? [h('p', { cls: 'total' }, `Up to ${money(R.maybe.amount)} short, depending on the plans.`)]
    : R.before.n ? [h('p', { cls: 'total' }, `At the new minimum, these sessions would bring in ${money(R.before.amount)} more.`)]
    : [h('p', { cls: 'total' }, R.ok ? 'Nothing short. Every payment we could check clears the minimum.' : 'Nothing here can be checked against the minimum.')];
  const say = [];
  if (R.short.n && R.maybe.n) say.push(`Another ${money(R.maybe.amount)} on ${count(R.maybe.n, 'payment')} depends on plans we don’t know enough about. Answer the questions below to settle it.`);
  else if (!R.short.n && R.maybe.n) say.push(`${count(R.maybe.n, 'payment')} came in under the minimum. Answer the questions below to find out whether those plans are covered.`);
  if (R.before.n) say.push(`${R.short.n || R.maybe.n ? `${count(R.before.n, 'payment')} from before 2027 would bring in ${money(R.before.amount)} more at the new minimum.` : 'They’re from before the law starts, so nothing is owed on them. This is what changes if the plans are covered.'}`);
  const cl = R.short.client + R.maybe.client; if (cl > 0) say.push(`About ${money(cl)} of the shortfall may fall to clients rather than the insurer, because they were still paying a deductible or coinsurance.`);
  const low = R.rows.filter(r => ['short', 'maybe', 'before'].includes(r.verdict) && r.billedLow); if (low.length) say.push(`On ${count(low.length, 'payment')} you billed less than the minimum. The insurer may refuse to pay more than you billed, so raise those fees now.`);
  if (R.full.n && S.reading !== 'full') say.push(`If the state decides every license gets the full rate, the shortfall grows by ${money(R.full.amount)}.`);
  body.push(...head, ...say.map(s => h('p', {}, s)), chart(R.rows));
  if (prov.length > 1 || prov.length === 1 && prov[0].guess && prov[0].guess !== S.license) body.push(providers(prov));
  body.push(h('h3', { style: 'font-size:26px;margin:34px 0 6px' }, plans.length === 1 ? 'The plan in your file' : `The ${plans.length} plans in your files`), h('p', {}, 'The law covers some plans and not others, so this part matters most. Your answers are remembered on this device.'), ...plans.map(p => planCard(p, R)));
  body.push(claims(R), letters(R));
  put(box, body); if (jump) box.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
}
function chart(rows) {
  let v = rows.filter(r => r.floor && ['short', 'maybe', 'ok', 'before'].includes(r.verdict)); if (v.length < 2) return null;
  const target = r => S.reading === 'full' ? r.floorFull : r.floor; v = v.map(r => ({ p: r.allowed / target(r), r })).sort((a, b) => a.p - b.p);
  const W = Math.max(320, Math.min(1080, $('#results').clientWidth || 1080)), max = Math.floor(W / 9); let per = 1, bars = v.map(x => ({ p: x.p, k: x.r.verdict, r: x.r }));
  if (bars.length > max) { per = Math.ceil(bars.length / max); const b = []; for (let i = 0; i < bars.length; i += per) { const g = bars.slice(i, i + per), c = {}; g.forEach(x => c[x.k] = (c[x.k] || 0) + 1); b.push({ p: g.reduce((t, x) => t + x.p, 0) / g.length, k: Object.keys(c).sort((a, z) => c[z] - c[a])[0] }); } bars = b; }
  const lo = Math.min(.6, Math.max(.2, Math.floor(bars[0].p * 10) / 10 - .02)), hi = Math.min(1.24, Math.max(1.03, bars.at(-1).p + .02)), H = 250, top = 34, y = p => top + (hi - Math.min(hi, Math.max(lo, p))) / (hi - lo) * (H - top - 26), y0 = y(1), gap = bars.length > 60 ? 2 : 4, bw = Math.min(44, (W - 4) / bars.length - gap), x0 = 2, NS = 'http://www.w3.org/2000/svg';
  const el = (t, a, s) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (s != null) e.textContent = s; return e; };
  const s = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${v.filter(x => x.p < .9999).length} of ${v.length} payments are below the minimum.` });
  s.append(el('defs', {})); s.firstChild.innerHTML = '<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--ask-soft)"/><rect width="2.4" height="6" fill="var(--ask)"/></pattern>';
  const fill = { short: 'var(--short)', maybe: 'url(#hatch)', before: 'var(--mute)', ok: 'var(--ink)' };
  bars.forEach((b, i) => { const under = b.p < .9999, h1 = Math.max(3, Math.abs(y(b.p) - y0)); const e = el('rect', { x: (x0 + i * (bw + gap)).toFixed(1), y: (under ? y0 : y0 - h1).toFixed(1), width: bw.toFixed(1), height: h1.toFixed(1), fill: under ? fill[b.k] : 'var(--ink)', rx: 1 }); if (b.r) e.append(el('title', {}, `${niceDate(b.r.dos)} · ${b.r.code} · ${money(b.r.allowed)} of ${money(target(b.r))}`)); s.append(e); });
  s.append(el('rect', { x: 0, y: y0 - 1.5, width: W, height: 3, fill: 'var(--ink)' }), el('text', { x: 0, y: y0 - (bars[0].p < .9999 ? 10 : -20), class: 'lbl' }, 'The legal minimum'));
  const worst = bars[0]; if (worst.p < .97) s.append(el('text', { x: 0, y: Math.min(H - 4, y(worst.p) + 19), class: 'sub' }, `${Math.round(worst.p * 100)}% of the minimum`));
  const has = k => v.some(x => x.r.verdict === k && x.p < .9999);
  return h('div', { cls: 'chart' }, s, h('ul', { cls: 'key' }, has('short') && h('li', {}, h('i', { style: 'background:var(--short)' }), 'Short'), has('maybe') && h('li', {}, h('i', { style: 'background:repeating-linear-gradient(45deg,var(--ask) 0 2px,var(--ask-soft) 2px 5px)' }), 'Short if the plan is covered'), has('before') && h('li', {}, h('i', { style: 'background:var(--mute)' }), 'Before the law'), v.some(x => x.p >= .9999) && h('li', {}, h('i', { style: 'background:var(--ink)' }), 'At or above'), h('li', { cls: 'mute' }, per > 1 ? `Each bar is about ${per} payments` : 'Each bar is one payment')));
}
function providers(prov) {
  return h('div', {}, h('h3', { style: 'font-size:26px;margin:34px 0 6px' }, 'Who saw the clients'), h('p', {}, 'The minimum depends on the license and the county where each person works.'), prov.slice(0, 40).map(p => { const cur = S.providers[p.key] || {}, up = (k, v) => { S.providers[p.key] = { ...S.providers[p.key], [k]: v }; save('providers'); renderResults(); };
    const l = h('select', { cls: 'in', 'aria-label': `License for ${p.name}`, onchange: e => up('license', e.target.value) }, Object.entries(D.LICENSES).map(([k, x]) => h('option', { value: k }, x.name))); l.value = cur.license || p.guess || S.license;
    const a = h('select', { cls: 'in', 'aria-label': `Area for ${p.name}`, onchange: e => up('area', e.target.value) }, Object.entries(D.AREAS).map(([k, x]) => h('option', { value: k }, x.short))); a.value = cur.area || area();
    return h('div', { cls: 'grid', style: 'align-items:center;border-top:1px solid var(--line);padding:10px 0' }, h('div', {}, h('strong', {}, p.name), h('div', { cls: 'small mute' }, count(p.n, 'payment'))), l, a); }));
}
function planCard(p, R) {
  const a = S.plans[p.key] || {}, touched = Object.keys(a).length > 0, v = touched ? E.planVerdict(a) : { scope: p.hint.scope, why: p.hint.why }, rows = R.rows.filter(r => E.planKey(r) === p.key), gap = rows.filter(r => ['short', 'maybe', 'before'].includes(r.verdict)).reduce((t, r) => t + r.gap, 0);
  const done = v.scope === 'no' || v.scope === 'yes' && a.start, label = v.scope === 'yes' ? a.start ? ['ok', `Covered from ${niceDate(a.start)}`] : ['maybe', 'Covered. When does it start?'] : v.scope === 'no' ? ['', 'Not covered'] : ['maybe', 'Needs an answer'], open = S.open === p.key || !done && S.open === null;
  const change = x => { S.plans[p.key] = { ...x }; save('plans'); S.open = p.key; renderResults(); };
  return h('div', { cls: 'plan' }, h('div', { cls: 'ph' }, h('div', {}, h('h3', {}, p.payer), h('div', { cls: 'small mute' }, [p.product, p.group && `Group ${p.group}`, count(p.n, 'payment'), gap > 0 && `${money(gap)} under the minimum`].filter(Boolean).join(' · '))), h('span', { cls: 'side' }, h('span', { cls: 'tag ' + label[0] }, label[1]), h('button', { cls: 'txt', 'aria-expanded': String(open), onclick: () => { S.open = open ? '' : p.key; renderResults(); } }, open ? 'Close' : touched ? 'Change' : done ? 'Fix this' : 'Answer'))),
    open && h('div', {}, h('p', { cls: 'small' }, touched ? v.why : p.hint.why), planForm({ ...a }, change)));
}
function claims(R) {
  const have = GROUPS.filter(([, , vs]) => R.rows.some(r => vs.includes(r.verdict))), cur = have.find(g => g[0] === S.filter) || have[0], rows = R.rows.filter(r => cur[2].includes(r.verdict)).sort((a, b) => b.gap - a.gap || (a.dos < b.dos ? -1 : 1));
  const box = h('div', {}, h('h3', { style: 'font-size:26px;margin:40px 0 12px' }, 'Every payment'));
  if (locked()) { box.append(paywall(R)); return box; }
  if (CONFIG.checkout && typeof S.paid === 'string') box.append(h('p', { cls: 'small' }, 'Paid for 2027. To use another device, enter this code there: ', h('strong', {}, S.paid), '.'));
  box.append(h('div', { cls: 'tabs' }, have.map(([k, t, vs]) => h('button', { 'aria-pressed': String(k === cur[0]), onclick: () => { S.filter = k; S.shown = 12; renderResults(); } }, `${t} ${R.rows.filter(r => vs.includes(r.verdict)).length}`))),
    ...rows.slice(0, S.shown).map(r => { const [c, t] = TAG[r.verdict](r), tgt = S.reading === 'full' ? r.floorFull : r.floor, notes = [r.note && !['maybe'].includes(r.verdict) ? r.note : '', r.billedLow && r.gap ? `You billed ${money(r.charge)}, which is under the minimum.` : '', r.asked ? `You billed ${r.asked}; the insurer paid it as ${r.code}.` : '', r.clientShare && ['short', 'maybe'].includes(r.verdict) ? `About ${money(r.clientShare)} of this may be the client’s to pay.` : ''].filter(Boolean);
      return h('div', { cls: 'claim' }, h('span', {}, h('strong', {}, niceDate(r.dos)), ` · ${r.code}${r.units > 1 ? ` × ${r.units}` : ''}`), h('span', { cls: 'who' }, `${r.payer}${r.claim ? ` · claim ${r.claim}` : ''}`), h('span', { cls: 'amt' }, `${money(r.allowed)} allowed`, tgt ? h('span', { cls: 'mute' }, `, minimum ${money(tgt)}`) : ''), h('span', { cls: 'res1' }, h('span', { cls: 'tag ' + c }, t)), notes.length ? h('div', { cls: 'n' }, notes.join(' ')) : null); }),
    h('div', { cls: 'row', style: 'margin-top:10px' }, rows.length > S.shown && h('button', { cls: 'btn two', onclick: () => { S.shown += 200; renderResults(); } }, `Show ${rows.length - S.shown > 200 ? 200 : 'the other ' + (rows.length - S.shown)}`), h('button', { cls: 'btn two', onclick: () => download('Rate floor check.csv', '\uFEFF' + E.toCSV(R.rows), 'text/csv') }, 'Download as a spreadsheet')));
  if (R.dupes || R.reversed) box.append(h('p', { cls: 'small mute', style: 'margin-top:12px' }, [R.dupes && `${count(R.dupes, 'repeated line')} left out.`, R.reversed && `${count(R.reversed, 'cancelled payment')} left out.`].filter(Boolean).join(' ')));
  return box;
}
function letters(R) {
  const by = new Map(); for (const r of R.rows) if (r.verdict === 'short') { if (!by.has(r.payer)) by.set(r.payer, []); by.get(r.payer).push(r); }
  const box = h('div', { id: 'letters' }, h('h3', { style: 'font-size:26px;margin:44px 0 6px' }, 'Letters')); const payers = E.findPlans(R.rows).map(p => p.payer).filter((x, i, a) => a.indexOf(x) === i && !/\bHMO\b/i.test(x));
  if (locked()) return h('div');
  const ready = [...by.entries()].sort((a, b) => b[1].reduce((t, r) => t + r.gap, 0) - a[1].reduce((t, r) => t + r.gap, 0));
  if (!ready.length) { box.append(h('p', {}, R.maybe.n ? 'Once you’ve confirmed a plan is covered and when its plan year starts, a letter asking for the money appears here. Until then, you can ask the insurer how it will apply the law.' : 'No claims to dispute. You can still ask an insurer how it will apply the law.')); }
  else box.append(h('p', {}, 'One letter per insurer. Client names never appear in them. Check each claim against your remittance before you send it.'));
  const codes = [...new Set(R.rows.filter(r => D.CODES[r.code]).map(r => r.code))].slice(0, 6), mk = [];
  for (const [payer, rows] of ready) { const use = S.skipLow ? rows.filter(r => !r.billedLow) : rows; if (!use.length) continue; mk.push([`d:${payer}`, `${payer}`, `${count(use.length, 'claim')}, ${money(use.reduce((t, r) => t + r.gap, 0))} short`, () => L.disputeLetter(use, S.me, { reading: S.reading }), 'Letter to the insurer'], [`c:${payer}`, payer, '', () => L.complaint(use, S.me, { reading: S.reading }), 'State complaint']); }
  const ask = payers.map(p => [`q:${p}`, p, '', () => L.askLetter(p, S.me, codes), 'Ask how they’ll apply the law']);
  for (const p of [...new Set([...ready.map(r => r[0]), ...payers])]) { const items = [...mk.filter(m => m[1] === p), ...ask.filter(m => m[1] === p)], info = mk.find(m => m[1] === p && m[2]); if (!items.length) continue;
    box.append(h('div', { cls: 'plan' }, h('div', { cls: 'ph' }, h('h3', {}, p), info && h('span', { cls: 'tag short' }, info[2])), h('div', { cls: 'row' }, items.map(m => h('button', { cls: 'btn' + (S.letter === m[0] ? '' : ' two'), 'aria-pressed': String(S.letter === m[0]), onclick: () => { S.letter = S.letter === m[0] ? null : m[0]; renderResults(); $('#open-letter')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, m[4]))), items.filter(m => m[0] === S.letter).map(m => letterView(m[3])))); }
  if (ready.some(([, rows]) => rows.some(r => r.billedLow))) box.append(h('label', { cls: 'chk' }, h('input', { type: 'checkbox', checked: S.skipLow, onchange: e => { S.skipLow = e.target.checked; renderResults(); } }), h('span', {}, 'Leave out claims where I billed less than the minimum')));
  if (Object.keys(D.LICENSES).some(k => D.LICENSES[k].pct < 100 && R.rows.some(r => r.license === k))) box.append(h('label', { cls: 'chk' }, h('input', { type: 'checkbox', checked: S.reading === 'full', onchange: e => { S.reading = e.target.checked ? 'full' : 'license'; save('reading'); renderResults(); } }), h('span', {}, 'Use the full Medicare rate for every license. The state hasn’t said which one is right.')));
  return box;
}
function letterView(make) {
  const box = h('div', { id: 'open-letter', style: 'margin-top:16px' }), view = h('div', { cls: 'letter', tabindex: '0', role: 'region', 'aria-label': 'Letter preview' }), F = [['name', 'Your name and license'], ['practice', 'Practice name'], ['npi', 'NPI'], ['address', 'Address'], ['contact', 'Phone or email']]; let doc;
  const draw = () => { doc = make(); view.innerHTML = L.toHTML(doc); };
  box.append(h('div', { cls: 'grid', style: 'margin-bottom:14px' }, F.map(([k, t]) => h('label', { cls: 'f' }, t, h('input', { cls: 'in', autocomplete: 'off', value: S.me[k] || '', oninput: e => { S.me[k] = e.target.value; save('me'); draw(); } })))), view,
    h('div', { cls: 'row', style: 'margin-top:12px' }, h('button', { cls: 'btn', onclick: () => download(doc.file + '.docx', L.toDocx(doc), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') }, 'Download for Word'), h('button', { cls: 'btn two', onclick: () => { $('#print').innerHTML = L.toHTML(doc); printAs('p-letter'); } }, 'Print or save as PDF'), h('button', { cls: 'btn two', onclick: () => copy(L.toText(doc), 'Letter copied') }, 'Copy the text')));
  draw(); return box;
}
function printAs(cls) { document.body.classList.add(cls); const off = () => { document.body.classList.remove(cls); removeEventListener('afterprint', off); }; addEventListener('afterprint', off); window.print(); setTimeout(off, 1500); }
function paywall(R) {
  const n = R.short.n + R.maybe.n, i = h('input', { cls: 'in', placeholder: 'Your code', 'aria-label': 'Your code', autocomplete: 'off' }), msg = h('span', { cls: 'small bad', role: 'status' });
  return h('div', { cls: 'pay' }, h('h3', { style: 'font-size:24px;margin-bottom:8px' }, n ? `See which ${count(n, 'payment')}, and get the letters` : 'Nothing short, so nothing to buy'), h('p', {}, n ? `${CONFIG.price} covers every payment you check for 2027, with the claim list, the dispute letters and the state complaint. If it’s no use to you, email us within 30 days for a refund.` : 'Come back when the next remittance arrives. Checking is free.'),
    n ? h('div', { cls: 'row' }, h('a', { cls: 'btn', href: CONFIG.checkout, rel: 'noopener' }, `Unlock for ${CONFIG.price}`)) : null, h('details', { cls: 'mini' }, h('summary', {}, 'I already paid'), h('form', { cls: 'row', onsubmit: async e => { e.preventDefault(); msg.textContent = await unlock(i.value) ? '' : 'That code didn’t work. Check your receipt.'; } }, i, h('button', { cls: 'btn two' }, 'Unlock'), msg)));
}
async function unlock(code) { const u = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rfc:' + code.trim().toLowerCase()))), hex = [...u].map(b => b.toString(16).padStart(2, '0')).join(''); if (!(CONFIG.unlock || []).includes(hex)) return false; S.paid = code.trim().toLowerCase(); save('paid'); renderResults(); toast('Unlocked'); return true; }

/* ---------- start ---------- */
function all() { renderSign(); renderFees(); if (S.files.some(f => f.kind === 'sample')) loadSample(false); else renderResults(); }
function start() {
  const counties = Object.values(D.AREAS).flatMap(a => a.counties).sort((a, b) => a.localeCompare(b)); put($('#county'), counties.map(c => h('option', { value: c }, c))); put($('#lic'), Object.entries(D.LICENSES).map(([k, v]) => h('option', { value: k }, v.name)));
  const u = new URLSearchParams(location.search); if (Object.hasOwn(D.LICENSES, u.get('license') ?? '')) S.license = u.get('license'); const uc = counties.find(c => c.toLowerCase() === (u.get('county') || '').toLowerCase()); if (uc) S.county = uc; if (!counties.includes(S.county)) S.county = 'Cook'; if (!Object.hasOwn(D.LICENSES, S.license)) S.license = 'masters';
  $('#lic').addEventListener('change', e => { S.license = e.target.value; save('license'); all(); }); $('#county').addEventListener('change', e => { S.county = e.target.value; save('county'); all(); });
  $('#fees-more').addEventListener('click', () => { S.showAll = !S.showAll; renderFees(); });
  $('#fee-copy').addEventListener('click', () => copy(['Code\tService\tMinimum\tWhat I bill now\tChange', ...mine().filter(c => E.toCents(S.fees[c]) != null).map(c => { const f = E.floorFor(c, area(), S.license).floor, v = E.toCents(S.fees[c]); return [c, D.CODES[c].name, money(f), money(v), v < f ? `raise by at least ${money(f - v)}` : 'fine'].join('\t'); })].join('\n'), 'Fee list copied'));
  $('#share').addEventListener('click', async () => { const url = `${location.origin}${location.pathname}?license=${S.license}&county=${encodeURIComponent(S.county)}`, f = E.floorFor(lead(), area(), S.license); if (navigator.share) { try { await navigator.share({ title: 'Illinois rate floor', text: `The least an Illinois PPO plan may pay a ${licShort(S.license)} in ${S.county} County for ${lead()}, ${E.span(E.periodOf(E.rateDay()))}: ${money(f.floor)}`, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(url, 'Link copied'); });
  $('#print-sign').addEventListener('click', () => printAs('p-sign')); $('#script-copy').addEventListener('click', () => copy(SCRIPT, 'Questions copied'));
  const inp = $('#file'), drop = $('#drop'); $('#pick').addEventListener('click', () => inp.click()); inp.addEventListener('change', () => { addFiles([...inp.files]); inp.value = ''; });
  $('#sample').addEventListener('click', () => loadSample()); $('#type-in').addEventListener('click', () => { const b = $('#typed'); b.hidden = !b.hidden; renderTyped(); if (!b.hidden) b.querySelector('input,select')?.focus(); });
  let depth = 0; for (const [ev, on] of [['dragenter', 1], ['dragleave', -1]]) addEventListener(ev, e => { if (![...(e.dataTransfer?.types || [])].includes('Files')) return; depth = Math.max(0, depth + on); drop.classList.toggle('on', depth > 0); });
  addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); depth = 0; drop.classList.remove('on'); if (e.dataTransfer?.files?.length) addFiles([...e.dataTransfer.files]); });
  $('#forget').addEventListener('click', () => { store.clear(); if (S.paid) save('paid');   // a buyer’s code stays: it is their receipt
    Object.assign(S, { fees: {}, plans: {}, providers: {}, me: {}, files: [], reading: 'license', open: null, letter: null }); renderFiles(); all(); renderPlanTest(); toast('Forgotten'); });
  if (u.get('code')) { unlock(u.get('code')).then(ok => { if (ok) history.replaceState(null, '', location.pathname); }); }
  $('#launch').hidden = !!CONFIG.checkout; renderPlanTest(); all(); document.documentElement.dataset.ready = '1';
}
start();
