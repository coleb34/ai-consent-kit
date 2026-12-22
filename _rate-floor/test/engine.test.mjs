import fs from 'node:fs'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process';
import * as D from '../src/data.js'; import * as E from '../src/engine.js';
const dir = new URL('../data/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, dir)));
let n = 0; const t = (name, f) => { f(); n++; console.log('  ok ', name); };
const N = J('nasw_2026-12-12.json'), I = J('independent.json');
console.log('floor amounts');
t('102 counties, no repeats, each finds its area', () => { const all = Object.values(D.AREAS).flatMap(a => a.counties); assert.equal(all.length, 102); assert.equal(new Set(all).size, 102);
  for (const [k, a] of Object.entries(D.AREAS)) for (const c of a.counties) { assert.equal(E.areaOfCounty(c), k); assert.equal(E.areaOfCounty(c.toUpperCase() + ' County'), k); } assert.equal(E.areaOfCounty('Saint Clair'), 'eaststl'); assert.equal(E.areaOfCounty('Nowhere'), null); });
t('counties match Medicare’s locality key and the Census list', () => { const K = J('localities.json'), key = c => ['16', '15', '12'].find(l => K[l].includes(c)) || '99', plain = c => c.toLowerCase().replace(/[^a-z]/g, ''); const all = K.all.map(plain).sort(); assert.equal(all.length, 102); assert.deepEqual(Object.values(D.AREAS).flatMap(a => a.counties).map(plain).sort(), all); for (const a of Object.values(D.AREAS)) for (const c of a.counties) assert.equal(key(c), a.locality, c); });
let off = [];
t('NASW-Illinois rate finder: every code, all four areas', () => { for (const [a, tab] of Object.entries(N.areas)) for (const [c, [m, f]] of Object.entries(tab)) { const r = E.floorFor(c, a, 'psychiatrist');
  const dm = Math.abs(r.medicare - Math.round(m * 100)), df = Math.abs(r.floor - Math.round(f * 100)); if (dm || df) off.push([a, c, dm, df]); assert.ok(dm <= 1 && df <= 1, `${a} ${c} ${r.floor} vs ${f}`); } });
t('only 96136 is ever a cent apart from NASW', () => assert.ok(off.every(x => x[1] === '96136'), JSON.stringify(off)));
t('NASW-Illinois master’s-level floors, Cook County', () => { for (const [c, [m, f]] of Object.entries(N.masters_chicago)) { const r = E.floorFor(c, 'chicago', 'masters'); assert.ok(Math.abs(r.floor - Math.round(f * 100)) <= 1 && Math.abs(r.medicare - Math.round(m * 100)) <= 1, `${c} ${r.floor} ${f}`); } });
t('NASW-Illinois quoted figures', () => { assert.equal(E.floorFor('90837', 'chicago', 'masters').floor, 19617); assert.equal(E.floorFor('90837', 'chicago', 'np').floor, 22233); assert.equal(E.floorFor('90837', 'rest', 'masters').floor, 18730); });
t('Fuse Insight published floors', () => { for (const a of ['chicago', 'suburban', 'rest']) for (const [c, f] of Object.entries(I.fuse_floors[a])) assert.equal(E.floorFor(c, a, 'psychologist').floor, Math.round(f * 100)); });
t('Practice Manager 360 Medicare rates, Illinois', () => { for (const [a, tab] of Object.entries(I.pm360.areas)) for (const [c, m] of Object.entries(tab)) assert.equal(E.medicareCents(c, a), Math.round(m * 100)); });
t('APA Services and PM360 national rates (indices of 1)', () => { D.AREAS.nation = { gpci: [1000, 1000, 1000], counties: [] }; for (const [c, m] of [...Object.entries(I.apa_national_2027.rates), ...Object.entries(I.pm360.national)]) assert.equal(E.medicareCents(c, 'nation'), Math.round(m * 100), c); delete D.AREAS.nation; });
t('six other states, never used to derive the values', () => { for (const [s, o] of Object.entries(I.pm360.other_localities)) { D.AREAS.x = { gpci: o.gpci.map(v => Math.round(v * 1000)), counties: [] }; for (const [c, m] of Object.entries(o.rates)) assert.equal(E.medicareCents(c, 'x'), Math.round(m * 100), s + c); } delete D.AREAS.x; });
t('no floor where Medicare has no price; unknown codes say so', () => { for (const c of ['99408', 'H0004', 'S9480', 'T1016']) assert.equal(E.floorFor(c, 'rest', 'masters').status, 'unpriced'); assert.equal(E.floorFor('12345', 'rest', 'masters').status, 'unknown'); assert.equal(E.floorFor('90792', 'rest', 'masters').status, 'license'); });
console.log('reading dates and money');
t('dates', () => { const c = { '20270105': '2027-01-05', '20270105-20270105': '2027-01-05', '1/5/27': '2027-01-05', '01/05/2027': '2027-01-05', '2027-1-5': '2027-01-05', '2027-01-05T10:00:00': '2027-01-05', 'Jan 5, 2027': '2027-01-05', '46392': '2027-01-05', '02/30/2027': null, 'soon': null, '': null }; for (const [k, v] of Object.entries(c)) assert.equal(E.toDate(k), v, k); });
t('money', () => { const c = { '$1,234.56': 123456, '(12.00)': -1200, '-12': -1200, '133.67': 13367, '': null, 'n/a': null, '-': null, '1.2.3': null, '$ 0': 0 }; for (const [k, v] of Object.entries(c)) assert.equal(E.toCents(k), v, k); });

console.log('835 remittance files');
const seg = (s, o = {}) => { const st = o.st ?? '~', es = o.es ?? '*', cs = o.cs ?? ':'; const isa = ['ISA', '00', ' '.repeat(10), '00', ' '.repeat(10), 'ZZ', 'BCBSIL'.padEnd(15), 'ZZ', 'ME'.padEnd(15), '270115', '1200', '^', '00501', '000000001', '0', 'P', cs].join(es) + st;
  return isa + s.trim().split('\n').map(x => x.trim().replaceAll('*', es).replaceAll(':', cs)).join(st + (o.nl ?? '')) + st + (o.nl ?? ''); };
const HEAD = `GS*HP*A*B*20270115*1200*1*X*005010X221A1
ST*835*0001
BPR*I*500*C*ACH*CCP*01*1*DA*1*1*1*01*1*DA*1*20270115
TRN*1*EFT123*1`;
const PAY = `N1*PR*BLUE CROSS BLUE SHIELD OF ILLINOIS*XV*00621
N1*PE*LAKEVIEW COUNSELING*XX*1111111111
LX*1`;
const claim = (o) => `CLP*${o.acct ?? 'A1'}*${o.status ?? 1}*${o.charge ?? 250}*${o.paid}*${o.pr ?? 0}*${o.filing ?? 12}*${o.claim ?? 'C1'}*11*1
NM1*QC*1*DOE*JANE****MI*X1
NM1*82*1*SMITH*ANNA****XX*1999999999
${o.product ? `REF*CE*${o.product}\n` : ''}${o.group ? `REF*1L*${o.group}\n` : ''}DTM*232*${o.dos ?? '20270112'}
SVC*HC:${o.code ?? '90837'}${o.mods ? ':' + o.mods : ''}*${o.charge ?? 250}*${o.paid}**${o.units ?? 1}${o.asked ? '*HC:' + o.asked : ''}
DTM*472*${o.dos ?? '20270112'}
${(o.cas ?? []).map(c => 'CAS*' + c).join('\n')}
${o.b6 != null ? 'AMT*B6*' + o.b6 : ''}`.replace(/\n+/g, '\n').trim();
const file = (cl, o) => seg([HEAD, PAY, ...cl.map(claim), 'SE*1*0001\nGE*1*1\nIEA*1*000000001'].join('\n'), o);
const base = { paid: '98.67', pr: 35, cas: ['CO*45*116.33', 'PR*3*35'], b6: '133.67', mods: '95' };
t('one ordinary claim', () => { const p = E.parse835(file([base])); assert.equal(p.lines.length, 1); const l = p.lines[0]; assert.deepEqual([l.payer, l.claim, l.dos, l.code, l.mods[0], l.charge, l.paid, l.copay, l.allowed, l.initials, l.npi, l.provider, l.filing, l.allowedFrom], ['BLUE CROSS BLUE SHIELD OF ILLINOIS', 'C1', '2027-01-12', '90837', '95', 25000, 9867, 3500, 13367, 'JD', '1999999999', 'ANNA SMITH', '12', 'stated']); });
t('odd separators, line breaks and byte-order mark give the same answer', () => { const a = JSON.stringify(E.parse835(file([base])).lines); for (const o of [{ nl: '\n' }, { nl: '\r\n' }, { st: '\n' }, { st: '\r\n' }, { es: '|', cs: '^' }, { cs: '>' }, { st: "'" }]) assert.equal(JSON.stringify(E.parse835(file([base], o)).lines), a, JSON.stringify(o)); assert.equal(JSON.stringify(E.parse835('\uFEFF' + file([base])).lines), a); assert.ok(E.looks835(file([base]))); assert.ok(!E.looks835('Date,CPT,Allowed')); });
t('allowed amount is worked out when the file leaves it out', () => { const l = E.parse835(file([{ ...base, b6: null, cas: ['CO*45*116.33', 'PR*1*10**2*5.5**3*19.5'] }])).lines[0]; assert.equal(l.allowed, 9867 + 3500); assert.equal(l.allowedFrom, 'worked out'); assert.deepEqual([l.deductible, l.coins, l.copay], [1000, 550, 1950]); });
t('several payers and checks in one file', () => { const a = file([base]), p = E.parse835(a.replace(/IEA.*$/, '') + file([base]).slice(106).replace('BLUE CROSS BLUE SHIELD OF ILLINOIS', 'AETNA')); assert.equal(p.checks, 2); assert.deepEqual(p.payers, ['BLUE CROSS BLUE SHIELD OF ILLINOIS', 'AETNA']); });
t('claim without service lines warns', () => { const p = E.parse835(seg(`${HEAD}\n${PAY}\nCLP*A*1*100*50*0*12*C*11*1`)); assert.equal(p.lines.length, 0); assert.equal(p.warnings.length, 1); });
t('garbage never throws', () => { for (const g of ['', 'ISA', 'ISA*', 'hello', 'ISA' + '*'.repeat(20), '\0\0', 'SVC*~CLP*~']) E.parse835(g); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, f = file([base]); for (let i = 0; i < 3000; i++) { const a = Math.floor(rnd() * f.length), b = Math.floor(rnd() * 40); E.parse835(f.slice(0, a) + f.slice(a + b)); } });

console.log('verdicts');
const ctx = { area: 'chicago', license: 'masters', plan: { scope: 'yes', start: '2027-01-01' } }, one = o => E.parse835(file([{ ...base, ...o }])).lines[0], v = (o, c = {}) => E.checkLine(one(o), { ...ctx, ...c });
t('short, by exactly the difference', () => { const r = v({}); assert.equal(r.verdict, 'short'); assert.equal(r.floor, 19617); assert.equal(r.gap, 19617 - 13367); assert.equal(r.clientShare, 0); });
t('at the floor, a cent or two under, and three cents under', () => { assert.equal(v({ b6: '196.17' }).verdict, 'ok'); assert.equal(v({ b6: '196.15' }).verdict, 'ok'); assert.equal(v({ b6: '196.14' }).verdict, 'short'); assert.equal(v({ b6: '196.14' }).gap, 3); });
t('before the plan year, before the law, plan unknown, plan not covered', () => { assert.equal(v({}, { plan: { scope: 'yes', start: '2027-07-01' } }).verdict, 'early'); assert.equal(v({ dos: '20270701' }, { plan: { scope: 'yes', start: '2027-07-01' } }).verdict, 'short'); assert.equal(v({ dos: '20261231' }).verdict, 'before'); assert.equal(v({}, { plan: { scope: 'ask' } }).verdict, 'maybe'); assert.equal(v({}, { plan: { scope: 'yes' } }).verdict, 'maybe'); assert.equal(v({}, { plan: { scope: 'no', why: 'x' } }).verdict, 'out'); assert.equal(v({ dos: '20261201' }, { plan: { scope: 'no' } }).verdict, 'out'); assert.equal(v({ dos: '20280102' }).verdict, 'later'); });
t('second insurer, out of network, shortened, denied, no price', () => { assert.equal(v({ status: 2 }).verdict, 'look'); assert.equal(v({ cas: ['OA*23*50', 'PR*3*35'] }).verdict, 'look'); assert.equal(v({ cas: ['PR*45*116.33', 'PR*3*35'] }).verdict, 'look'); assert.equal(v({ mods: '52' }).verdict, 'look'); const d = v({ status: 4, paid: '0', b6: null, cas: ['CO*197*250'] }); assert.equal(d.verdict, 'denied'); assert.match(d.note, /no authorization/); assert.equal(v({ code: 'H0004' }).verdict, 'nofloor'); assert.equal(v({ code: '97110' }).verdict, 'nocode'); });
t('units multiply the floor', () => { const r = v({ code: '96137', units: 3, b6: '90.00' }, { license: 'psychologist' }); assert.equal(r.floor, 3 * E.floorFor('96137', 'chicago', 'psychologist').floor); });
t('billed below the floor is flagged', () => { assert.equal(v({ charge: 150 }).billedLow, true); assert.equal(v({ charge: 200 }).billedLow, false); assert.equal(v({ charge: 200 }, { reading: 'full' }).billedLow, true); });
t('client’s part: full while the deductible is open, a share with coinsurance', () => { assert.equal(v({ paid: '0', b6: null, cas: ['CO*45*116.33', 'PR*1*133.67'] }).clientShare, 19617 - 13367); const r = v({ paid: '106.94', b6: null, cas: ['CO*45*116.33', 'PR*2*26.73'] }); assert.equal(r.clientShare, Math.round(r.gap * 2673 / 13367)); });
t('reading the law at the full physician rate', () => { const r = v({}, { reading: 'full' }); assert.equal(r.gap, 26156 - 13367); assert.equal(v({ b6: '210.00' }).verdict, 'ok'); assert.equal(v({ b6: '210.00' }).gapFull, 26156 - 21000); });
t('cancelled and corrected payments, and the same file twice', () => { const cl = [{ ...base }, { ...base, status: 22, charge: -250, paid: '-98.67', b6: '-133.67', cas: ['CO*45*-116.33', 'PR*3*-35'] }, { ...base, claim: 'C2', paid: '161.17', b6: '196.17' }]; const f = file(cl), ls = E.parse835(f).lines, c = E.cleanLines([...ls, ...E.parse835(f).lines]); assert.equal(c.lines.length, 1); assert.equal(c.lines[0].allowed, 19617); assert.equal(c.reversed, 1); assert.equal(c.dupes, 3); });
t('two real sessions on one day in a spreadsheet are both kept', () => { const row = ['1/12/2027', '90853', '30.00'], r = E.linesFromRows([['Date', 'CPT', 'Allowed'], row, row], 0, { dos: 0, code: 1, allowed: 2 }); assert.equal(E.cleanLines(r.lines).lines.length, 2); });
t('HMO and public plans are ruled out from the file itself', () => { for (const f of ['HM', 'MC', 'MB', 'CH', 'FI', 'WC', '16']) assert.equal(E.planHint(one({ filing: f })).scope, 'no'); for (const f of ['12', '14', 'BL', 'CI', 'ZZ']) assert.equal(E.planHint(one({ filing: f })).scope, 'ask'); assert.equal(E.planHint({ payer: 'BCBSIL', product: 'BLUE ADVANTAGE HMO', filing: 'BL' }).scope, 'no'); });
t('plan questions', () => { const p = E.planVerdict; assert.equal(p({ type: 'ppo', funding: 'insured', issued: 'il' }).scope, 'yes'); assert.equal(p({ type: 'ppo', funding: 'self', employer: 'public' }).scope, 'yes'); assert.equal(p({ type: 'ppo', funding: 'self', employer: 'other' }).scope, 'no'); assert.equal(p({ type: 'hmo' }).scope, 'no'); assert.equal(p({ type: 'public' }).scope, 'no'); assert.equal(p({ type: 'ppo', funding: 'insured', issued: 'other' }).scope, 'no'); assert.equal(p({ type: 'ppo', funding: 'insured' }).scope, 'ask'); assert.equal(p({}).scope, 'ask'); });

console.log('spreadsheets');
t('commas, tabs, quotes, junk above the header, worked-out allowed amounts', () => {
  const csv = 'Insurance payments report\nExported 1/20/2027\n"Date of Service","Client","Clinician","Billing Code","Insurance","Charge","Insurance Paid","Copay","Claim ID"\r\n01/12/2027,"Doe, Jane",A Smith,"90837 - 60 min","Blue Cross, IL","$200.00",98.67,35,88\r\n01/13/2027,Bob Roe,A Smith,90834-95,Aetna,180,70,,89\n,,,,,,,,\nTotal,,,,,380,168.67,35,\n';
  const rows = E.parseCSV(csv), g = E.guessColumns(rows); assert.deepEqual(g.map, { dos: 0, client: 1, provider: 2, code: 3, payer: 4, charge: 5, paid: 6, copay: 7, claim: 8 }); const r = E.linesFromRows(rows, g.header, g.map);
  assert.equal(r.lines.length, 2); assert.equal(r.skipped, 1); assert.deepEqual([r.lines[0].payer, r.lines[0].allowed, r.lines[0].initials, r.lines[0].code], ['Blue Cross, IL', 13367, 'JD', '90837']); assert.deepEqual([r.lines[1].allowed, r.lines[1].mods[0], r.lines[1].initials], [7000, '95', 'BR']);
  const tsv = E.parseCSV('DOS\tCPT\tContracted Rate\tPayer\n2027-01-12\t90837\t133.67\tBCBS'); const h = E.guessColumns(tsv); assert.deepEqual(h.map, { dos: 0, code: 1, allowed: 2, payer: 3 }); });
t('codes found by their contents when the column has no useful name', () => { const rows = E.parseCSV('When,What,Allowed Amt\n1/5/27,90837,133\n1/6/27,90834,99'); const g = E.guessColumns(rows); assert.equal(g.map.code, 1); });
t('export opens safely in a spreadsheet', () => { const c = E.toCSV([{ ...v({}), payer: '=HYPERLINK("x")', provider: 'Smith, "A"' }]); assert.ok(c.includes(`"'=HYPERLINK(""x"")"`)); assert.ok(c.includes('"Smith, ""A"""')); });

console.log('a random practice, checked against a separate Python program');
t('5,000 random claims agree to the cent', () => { const out = execFileSync('python3', ['-I', new URL('oracle.py', import.meta.url).pathname], { maxBuffer: 1e9 }).toString(), o = JSON.parse(out); let lines = [];
  for (const f of o.files) lines.push(...E.parse835(f).lines); assert.equal(lines.length, o.expect.raw); const r = E.checkAll(lines, { area: o.area, license: o.license, plans: Object.fromEntries(E.findPlans(lines).map(p => { const a = o.plans[p.group]; return [p.key, { ...E.planVerdict(a), start: a.start }]; })), providers: o.providers });
  for (const k of ['short', 'maybe', 'before']) assert.deepEqual([k, r[k].n, r[k].amount], [k, o.expect[k][0], o.expect[k][1]]); for (const k of ['ok', 'out', 'early', 'denied', 'look', 'other', 'reversed']) assert.equal(r[k], o.expect[k], k); });
console.log(`\n${n} checks passed`);
