import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import * as E from '../src/engine.js'; import * as L from '../src/letters.js';
let n = 0; const t = async (name, f) => { await f(); n++; console.log('  ok ', name); };
const mk = (i, o = {}) => ({ file: '', payer: 'BLUE CROSS BLUE SHIELD OF ILLINOIS', payerId: '', trace: 'T', status: '1', filing: '12', product: '', group: 'G1', claim: 'IL2701' + (4400 + i * 37), acct: 'A' + i, initials: 'JD', npi: '1', provider: 'A', pos: '11', dos: `2027-01-${String(5 + i).padStart(2, '0')}`, code: '90837', mods: [], asked: '', units: 1, charge: 25000, paid: 9867, deductible: 0, coins: 0, copay: 3500, adj: [], remarks: [], allowed: 13367, ...o });
const rows = [0, 1, 2, 3].map(i => mk(i, i === 3 ? { charge: 15000 } : i === 2 ? { code: '96137', units: 2, allowed: 4000 } : {})).map((l, i) => E.checkLine(l, { area: 'chicago', license: i === 2 ? 'psychologist' : 'masters', plan: { scope: 'yes', start: '2027-01-01' } }));
const me = { name: 'Anna Smith, LCSW', practice: 'Lakeview Counseling & Co <test>', npi: '1999999999', address: '100 W Example St, Chicago, IL 60601', contact: 'anna@example.com' };
fs.mkdirSync('/tmp/letters', { recursive: true });
await t('the letter adds up, cites the law and names no client', () => { const d = L.disputeLetter(rows, me), x = L.toText(d); assert.ok(x.includes('215 ILCS 5/370c.4(b)') && x.includes('Company Bulletin 2026-12') && x.includes('141.7%')); const sum = rows.reduce((a, r) => a + r.gap, 0); assert.ok(x.includes(E.money(sum))); assert.ok(!/JD|Jane|Doe/.test(x)); assert.ok(x.includes('On 1 claim I billed less')); assert.ok(!/undefined|NaN|null/.test(x)); });
await t('the full-rate reading changes the wording and the amounts', () => { const f = rows.map(r => E.checkLine(r, { area: 'chicago', license: 'masters', reading: 'full', plan: { scope: 'yes', start: '2027-01-01' } })); const x = L.toText(L.disputeLetter(f, me, { reading: 'full' })); assert.ok(x.includes('$267.76')); assert.ok(!x.includes('75%')); assert.ok(!x.includes('lower for my license')); });
await t('the letter says where the January to March rate comes from, and only then', () => { const at = (dos, area) => L.toText(L.disputeLetter([E.checkLine(mk(0, { dos }), { area, license: 'masters', plan: { scope: 'yes', start: '2027-01-01' } })], me));
  const c = at('2027-02-02', 'chicago'), d = at('2027-02-02', 'rest'), a = at('2027-05-05', 'rest'); assert.ok(c.includes('from January 1, 2027 through March 31, 2027, that rate includes the 2.365% increase Congress enacted on December 12, 2026 (H.R. 1520, division D, section 304).'), c); assert.ok(d.includes('the 2.365% increase and the 1.0 floor on the work index Congress enacted') && d.includes('sections 301 and 304')); assert.ok(!a.includes('Congress') && !a.includes('2.365')); });
await t('missing details leave clear blanks', () => { const x = L.toText(L.disputeLetter(rows.slice(0, 1), {})); assert.ok(x.includes('[Your name and license]') && x.includes('[Practice name]') && x.includes('NPI [your NPI]')); assert.ok(x.includes('The 1 claim in the table below was allowed')); });
await t('html is escaped', () => { const h = L.toHTML(L.disputeLetter(rows, me)); assert.ok(h.includes('&lt;test&gt;') && !h.includes('<test>')); });
await t('Word files open, with every number in them', () => { for (const [k, d] of Object.entries({ dispute: L.disputeLetter(rows, me), complaint: L.complaint(rows, me), ask: L.askLetter('AETNA', me, ['90837', '90791']), long: L.disputeLetter(Array.from({ length: 70 }, (_, i) => ({ ...rows[0], claim: 'C' + i })), me) })) { fs.writeFileSync(`/tmp/letters/${k}.docx`, L.toDocx(d)); }
  execFileSync('python3', ['-c', `
import zipfile,sys
from xml.dom import minidom
for k in ['dispute','complaint','ask','long']:
    z=zipfile.ZipFile('/tmp/letters/%s.docx'%k); assert z.testzip() is None
    for n in z.namelist(): minidom.parseString(z.read(n))
    try:
        import docx; d=docx.Document('/tmp/letters/%s.docx'%k); txt=' '.join(p.text for p in d.paragraphs)+' '.join(c.text for t in d.tables for r in t.rows for c in r.cells)
        assert ('370c.4' in txt)
        if k=='dispute': assert '$200.82' in txt and '$133.67' in txt and len(d.tables[0].rows)==6, txt
    except ImportError: print('python-docx missing')
`], { stdio: 'inherit' }); });
await t('zip and Excel files are read back', async () => { const z = L.zip({ 'a.835': 'ISA*x', 'dir/b.csv': 'Date,CPT\n1/1/27,90837' }), e = await L.unzip(z); assert.deepEqual(e.map(x => x.name), ['a.835', 'dir/b.csv']); assert.equal(new TextDecoder().decode(await e[0].data()), 'ISA*x');
  execFileSync('python3', ['-c', `
import openpyxl,datetime
w=openpyxl.Workbook(); s=w.active; s.append(['Payments & more']); s.append([]); s.append(['Date of Service','Client','CPT Code','Allowed Amount','Payer','Units']); s.append([datetime.date(2027,1,12),'Doe, Jane',90837,133.67,'Blue Cross & Blue Shield',1]); s.append(['1/13/2027','Bob Roe','90834-95','99.5','Aetna',None]); w.create_sheet('Notes').append(['x']); w.save('/tmp/letters/t.xlsx')`]);
  const x = await L.xlsxRows(await L.unzip(new Uint8Array(fs.readFileSync('/tmp/letters/t.xlsx')))), g = E.guessColumns(x), r = E.linesFromRows(x, g.header, g.map); assert.equal(r.lines.length, 2, JSON.stringify([x, g])); assert.deepEqual([r.lines[0].dos, r.lines[0].allowed, r.lines[0].payer, r.lines[1].mods[0]], ['2027-01-12', 13367, 'Blue Cross & Blue Shield', '95']); });
console.log(`\n${n} checks passed`);
