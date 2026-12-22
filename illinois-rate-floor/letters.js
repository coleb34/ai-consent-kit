import { AREAS, LICENSES, SOURCES, BASE_CF } from './data.js?v=096aec94';
import { money, niceDate, periodOf } from './engine.js?v=096aec94';

/* A letter is a list of blocks: {h}, {p}, {li:[...]}, {ol:[...]}, {table:{head,rows,foot,right}}, {sign:[...]}. Three renderers below. */
const blank = (v, label) => (v && String(v).trim()) || `[${label}]`;
const plural = (n, a, b = a + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? a : b}`;
export const today = () => { const d = new Date(); return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); };
const total = rows => rows.reduce((t, r) => t + r.gap, 0);
const uniq = a => [...new Set(a)];
const table = rows => ({ table: {
  head: ['Claim number', 'Date of service', 'Code', 'Billed', 'Allowed', 'Minimum', 'Short by'], right: [3, 4, 5, 6],
  rows: rows.map(r => [r.claim || r.acct || '[claim number]', niceDate(r.dos), r.code + (r.units > 1 ? ` × ${r.units}` : ''), r.charge ? money(r.charge) : '', money(r.allowed), money(r.reading === 'full' ? r.floorFull : r.floor), money(r.gap)]),
  foot: ['Total', '', '', '', '', '', money(total(rows))] } });

function basis(rows, reading) {
  const lic = uniq(rows.map(r => r.license)), where = uniq(rows.map(r => r.area)).map(a => `Medicare locality 06102-${AREAS[a].locality}, ${AREAS[a].name}`).join(', and ');
  const less = lic.filter(l => LICENSES[l].pct < 100);
  const rate = reading === 'full' || !less.length ? 'the full 2027 Medicare physician fee schedule rate for each code'
    : 'the 2027 Medicare physician fee schedule, at ' + less.map(l => `the ${LICENSES[l].pct}% share Medicare pays a ${LICENSES[l].long}`).join(' and ');
  // say so when the Medicare rate in effect on these dates is not the one in the final rule
  const up = uniq(rows.map(r => periodOf(r.dos))).filter(p => p.cf !== BASE_CF), low = up.length && rows.some(r => AREAS[r.area].gpci[0] < periodOf(r.dos).workFloor);
  const when = up.map(p => `from ${longDate(p.from)} through ${longDate(p.to)}`).join(' and ');
  const congress = up.length ? ` For services ${when}, that rate includes the 2.365% increase${low ? ' and the 1.0 floor on the work index' : ''} Congress enacted on December 12, 2026 (H.R. 1520, division D, ${low ? 'sections 301 and 304' : 'section 304'}).` : '';
  return { where, rate, congress, less: less.length > 0 };
}
const longDate = s => new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export function disputeLetter(rows, me, { reading = 'license' } = {}) {
  rows = [...rows].sort((a, b) => a.dos < b.dos ? -1 : a.dos > b.dos ? 1 : 0);
  const b = basis(rows, reading), low = rows.filter(r => r.billedLow), payer = rows[0].payer; rows.forEach(r => { r.reading = reading; });
  return { file: `Rate floor dispute ${payer}`, title: 'Request to reprocess claims', blocks: [
    { p: [blank(me.practice, 'Practice name'), me.address, me.npi ? `NPI ${me.npi}` : 'NPI [your NPI]', me.tin ? `Tax ID ${me.tin}` : ''].filter(Boolean).join('\n') },
    { p: today() }, { p: `${payer}\nProvider claim disputes` },
    { p: `Re: Request to reprocess ${plural(rows.length, 'claim')} paid below the Illinois minimum for mental health care, 215 ILCS 5/370c.4(b)`, strong: true },
    { p: 'To the claims dispute team:' },
    { p: `I am an in-network provider. The ${plural(rows.length, 'claim')} in the table below ${rows.length === 1 ? 'was' : 'were'} allowed at less than the minimum Illinois law sets for in-network mental health care. The shortfall is ${money(total(rows))}. Please reprocess ${rows.length === 1 ? 'it' : 'them'}.` },
    { h: 'How the minimum is figured' },
    { p: `Section 370c.4(b) of the Illinois Insurance Code sets a minimum for each service code. The Department of Insurance explains the math in Company Bulletin 2026-12, dated September 11, 2026: the minimum is 141.7% of the Medicare fee-for-service allowed amount for the same code, on the date of service, in the same location. I used ${b.rate}, for ${b.where}.${b.congress}` },
    ...(b.less && reading !== 'full' ? [{ p: 'Neither the statute nor the bulletin says the minimum is lower for my license. If the Department applies the full physician rate, I will ask for the difference.' }] : []),
    { h: 'Why it applies' },
    { p: 'Each claim is for a client whose coverage is subject to Section 370c.4 and whose plan year began on or after January 1, 2027, and on or before the date of service. The bulletin says the minimum applies even when the fee schedule in a provider’s contract is lower, and that an out-of-date fee schedule does not postpone it.' },
    ...(low.length ? [{ p: `On ${plural(low.length, 'claim')} I billed less than the minimum. The statute sets the minimum payment for the service and does not mention billed charges, so I am asking for the minimum on ${low.length === 1 ? 'that one' : 'those'} too.` }] : []),
    { h: 'What I am asking for' },
    { ol: [`Reprocess ${rows.length === 1 ? 'the claim' : 'each claim'} at no less than the minimum shown.`, 'Load the corrected rates so that future claims pay correctly.', 'Reply in writing within 30 days. If you believe a claim is not subject to Section 370c.4, please tell me which one and why: for example, that the plan is an HMO, is self-funded by an employer other than an Illinois county, municipality or school district, was issued outside Illinois, or has a later plan-year start date.'] },
    { p: 'If this is not resolved, I will file a provider complaint with the Illinois Department of Insurance, which enforces this section.' },
    table(rows),
    { sign: ['Sincerely,', '', blank(me.name, 'Your name and license'), me.contact || '[phone or email]'] },
    { p: 'Enclosed: a copy of the remittance for each claim' } ] };
}

export function complaint(rows, me, { reading = 'license' } = {}) {
  rows = [...rows].sort((a, b) => a.dos < b.dos ? -1 : a.dos > b.dos ? 1 : 0);
  const b = basis(rows, reading), payer = rows[0].payer; rows.forEach(r => { r.reading = reading; });
  const ds = rows.map(r => r.dos).sort();
  return { file: `State complaint ${payer}`, title: 'Provider complaint to the Illinois Department of Insurance', blocks: [
    { p: `File online at ${SOURCES.file.url}, or mail the Department’s Health Insurance Products Provider Complaint Form to Illinois Department of Insurance, 4800 Wabash Avenue, Springfield, IL 62711. Paste or attach the text below. Try the insurer first: the Department asks for proof that you did.`, note: true },
    { h: 'Who is filing' },
    { p: [blank(me.name, 'Your name and license'), blank(me.practice, 'Practice name'), me.npi ? `NPI ${me.npi}` : 'NPI [your NPI]', me.contact || '[phone or email]', 'In-network provider'].join('\n') },
    { h: 'Who the complaint is about' }, { p: payer },
    { h: 'What happened' },
    { p: `Between ${niceDate(ds[0])} and ${niceDate(ds.at(-1))}, ${payer} allowed less than the minimum in 215 ILCS 5/370c.4(b) on ${plural(rows.length, 'in-network mental health claim')}. The total shortfall is ${money(total(rows))}. This is not an ordinary fee dispute. It is about a rate floor set by statute.` },
    { p: `The minimum shown for each claim is 141.7% of the Medicare fee-for-service allowed amount for the same code, date and location, following Company Bulletin 2026-12. I used ${b.rate}, for ${b.where}.${b.congress}` },
    table(rows),
    { h: 'What I did first' },
    { li: ['[Date]: wrote to the insurer asking for the claims to be reprocessed. Copy attached.', '[Date]: called provider relations. Spoke with [name], reference number [number]. They said: [answer].', '[Date]: received the insurer’s written answer, or no answer after 30 days.'] },
    { h: 'What I am asking for' },
    { p: 'Please require the insurer to reprocess these claims at no less than the statutory minimum, and to correct the rates it applies to future claims under policies subject to Section 370c.4.' },
    { h: 'Attach these' },
    { li: ['A copy of each client’s insurance card', 'A copy of the claim form you submitted (CMS-1500)', 'The remittance or explanation of benefits for each claim', 'Your letter to the insurer, your call notes, and anything they wrote back'] } ] };
}

export function askLetter(payer, me, codes = []) {
  return { file: `Rate floor questions ${payer || 'insurer'}`, title: 'Questions about the 2027 rate floor', blocks: [
    { p: [blank(me.practice, 'Practice name'), me.address, me.npi ? `NPI ${me.npi}` : 'NPI [your NPI]'].filter(Boolean).join('\n') },
    { p: today() }, { p: `${blank(payer, 'Insurer')}\nProvider relations` },
    { p: 'Re: How you will apply the 2027 mental health rate floor to my claims, 215 ILCS 5/370c.4(b)', strong: true },
    { p: 'Hello,' },
    { p: 'I am an in-network mental health provider in Illinois. For plan years starting on or after January 1, 2027, Illinois sets a minimum payment for in-network mental health care: 141.7% of Medicare’s rate for the same service (215 ILCS 5/370c.4(b); Department of Insurance Company Bulletin 2026-12). I want to bill correctly from the first day. Could you please answer these in writing?' },
    { ol: ['On what date will the new rates be loaded for my NPI?', 'Will your rates for January through March include the 2.365% Medicare increase Congress enacted on December 12, 2026 (H.R. 1520, section 304)?', 'How can I tell from an eligibility check whether a client’s plan is subject to this law, and when its plan year starts?', 'If a claim is paid at an old rate by mistake, will you correct it on your own, or do I need to ask? How long do I have?', 'If the amount I bill is lower than the minimum, what will you pay?', 'Do you apply the same minimum to every license, or a lower one to some? What is your source for that?', 'Who should I contact about a payment below the minimum?'] },
    ...(codes.length ? [{ p: `The codes I bill most are ${codes.join(', ')}. Please send the 2027 rate you will use for each.` }] : []),
    { p: 'Thank you for your help.' },
    { sign: ['Sincerely,', '', blank(me.name, 'Your name and license'), me.contact || '[phone or email]'] } ] };
}

/* ---------- renderers ---------- */
export function toText(doc) {
  const pad = (rows, right) => { const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i]).length))); return rows.map(r => r.map((c, i) => right.includes(i) ? String(c).padStart(w[i]) : String(c).padEnd(w[i])).join('  ').trimEnd()).join('\n'); };
  return doc.blocks.map(b => b.table ? pad([b.table.head, ...b.table.rows, b.table.foot], b.table.right) : b.li ? b.li.map(x => '- ' + x).join('\n') : b.ol ? b.ol.map((x, i) => `${i + 1}. ${x}`).join('\n') : b.sign ? b.sign.join('\n') : b.h ? b.h.toUpperCase() : b.p).join('\n\n') + '\n';
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function toHTML(doc, H = 'h4') {
  const br = s => esc(s).replace(/\n/g, '<br>');
  return doc.blocks.map(b => b.table ? `<div class="lt" tabindex="0" role="region" aria-label="Claims"><table><thead><tr>${b.table.head.map((h, i) => `<th${b.table.right.includes(i) ? ' class="r"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r => `<tr>${r.map((c, i) => `<td${b.table.right.includes(i) ? ' class="r"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr>${b.table.foot.map((c, i) => `<td${b.table.right.includes(i) ? ' class="r"' : ''}>${esc(c)}</td>`).join('')}</tr></tfoot></table></div>`
    : b.li ? `<ul>${b.li.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : b.ol ? `<ol>${b.ol.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : b.sign ? `<p>${b.sign.map(esc).join('<br>')}</p>` : b.h ? `<${H}>${esc(b.h)}</${H}>` : `<p${b.note ? ' class="n"' : ''}>${b.strong ? '<strong>' : ''}${br(b.p)}${b.strong ? '</strong>' : ''}</p>`).join('');
}

/* A small Word writer: enough of the format for letters with a table, no libraries. */
const X = s => esc(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
export function toDocx(doc) {
  const run = (s, o = {}) => String(s).split('\n').map((l, i) => `<w:r>${o.b || o.i || o.sz ? `<w:rPr>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ''}</w:rPr>` : ''}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${X(l)}</w:t></w:r>`).join('');
  const p = (s, o = {}) => `<w:p>${o.keep || o.num || o.jc || o.after != null || o.style ? `<w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}${o.keep ? '<w:keepNext/>' : ''}${o.num ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${o.num}"/></w:numPr>` : ''}${o.after != null ? `<w:spacing w:before="${o.before || 0}" w:after="${o.after}"/>` : ''}${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}</w:pPr>` : ''}${run(s, o)}</w:p>`;
  const W = [2000, 1450, 1250, 1165, 1165, 1165, 1165];
  const cell = (c, i, t, o) => `<w:tc><w:tcPr><w:tcW w:w="${W[i]}" w:type="dxa"/>${o.top ? '<w:tcBorders><w:top w:val="single" w:sz="8" w:space="0" w:color="000000"/></w:tcBorders>' : ''}</w:tcPr>${p(c, { b: o.b, sz: 19, after: 0, jc: t.right.includes(i) ? 'right' : undefined })}</w:tc>`;
  const tbl = t => `<w:tbl><w:tblPr><w:tblW w:w="${W.reduce((a, b) => a + b)}" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="8" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="8" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${W.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${t.head.map((c, i) => cell(c, i, t, { b: 1 })).join('')}</w:tr>${t.rows.map(r => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((c, i) => cell(c, i, t, {})).join('')}</w:tr>`).join('')}<w:tr><w:trPr><w:cantSplit/></w:trPr>${t.foot.map((c, i) => cell(c, i, t, { b: 1, top: 1 })).join('')}</w:tr></w:tbl>${p('', { after: 120 })}`;
  let lists = 0; const nums = [];
  const body = doc.blocks.map(b => { if (b.table) return tbl(b.table); if (b.li) return b.li.map(x => p(x, { num: 1, after: 60 })).join(''); if (b.ol) { const id = 2 + lists++; nums.push(id); return b.ol.map(x => p(x, { num: id, after: 80 })).join(''); } if (b.sign) return p(b.sign.join('\n'), { after: 200, before: 120 }); if (b.h) return p(b.h, { style: 'Heading2', keep: 1 }); return p(b.p, { b: b.strong, i: b.note }); }).join('');
  const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const lvl = (f, t) => `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${f}"/><w:lvlText w:val="${t}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="460" w:hanging="320"/></w:pPr></w:lvl>`;
  const files = {
    '[Content_Types].xml': `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    '_rels/.rels': `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    'docProps/core.xml': `${H}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${X(doc.title)}</dc:title></cp:coreProperties>`,
    'word/_rels/document.xml.rels': `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>`,
    'word/styles.xml': `${H}<w:styles ${ns}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="60"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style></w:styles>`,
    'word/numbering.xml': `${H}<w:numbering ${ns}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>${lvl('bullet', '•')}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${lvl('decimal', '%1.')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${nums.map(n => `<w:num w:numId="${n}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`,
    'word/document.xml': `${H}<w:document ${ns}><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1300" w:right="1440" w:bottom="1300" w:left="1440" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
  return zip(files);
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
export function zip(files) {                                              // stored, not compressed: letters are tiny
  const enc = new TextEncoder(), parts = [], dir = []; let off = 0; const u = (v, n) => { const a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = (v / 2 ** (8 * i)) & 255; return a; };
  const cat = a => { const o = new Uint8Array(a.reduce((t, x) => t + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
  for (const [name, s] of Object.entries(files)) { const d = typeof s === 'string' ? enc.encode(s) : s, n = enc.encode(name), crc = crc32(d);
    const h = cat([u(20, 2), u(0x0800, 2), u(0, 2), u(0, 2), u(0x5821, 2), u(crc, 4), u(d.length, 4), u(d.length, 4), u(n.length, 2), u(0, 2)]);
    parts.push(cat([u(0x04034b50, 4), h, n, d])); dir.push(cat([u(0x02014b50, 4), u(20, 2), h, u(0, 2), u(0, 2), u(0, 2), u(0, 4), u(off, 4), n])); off += parts.at(-1).length; }
  const cd = cat(dir); return cat([...parts, cd, u(0x06054b50, 4), u(0, 2), u(0, 2), u(dir.length, 2), u(dir.length, 2), u(cd.length, 4), u(off, 4), u(0, 2)]);
}
/* Reading zips and .xlsx files, so people can drop what their software gives them. */
export async function unzip(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), dec = new TextDecoder(); let e = u8.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('This zip file can’t be read.');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), out = [];
  for (let i = 0; i < n && v.getUint32(p, true) === 0x02014b50; i++) { const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), us = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true), name = dec.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (name.endsWith('/') || us > 6e7) continue; const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u8.subarray(s, s + cs);
    out.push({ name, data: async () => m === 0 ? raw : m === 8 ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : Promise.reject(new Error('Unsupported zip compression.')) }); }
  return out;
}
export async function xlsxRows(entries) {
  const dec = new TextDecoder(), get = async n => { const f = entries.find(e => e.name === n); return f ? dec.decode(await f.data()) : ''; }, un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, '&');
  const ss = [...(await get('xl/sharedStrings.xml')).matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m => un([...m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
  const sheets = entries.filter(e => /^xl\/worksheets\/sheet\d+\.xml$/.test(e.name)).sort((a, b) => parseInt(a.name.match(/\d+/)[0]) - parseInt(b.name.match(/\d+/)[0])); let best = [];
  for (const sh of sheets) { const x = dec.decode(await sh.data()), rows = [];
    for (const r of x.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) { const row = []; for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const ref = (c[1].match(/\br="([A-Z]+)\d+"/) || [])[1]; let col = row.length; if (ref) { col = 0; for (const ch of ref) col = col * 26 + ch.charCodeAt(0) - 64; col--; } while (row.length < col) row.push(''); const t = (c[1].match(/\bt="(\w+)"/) || [])[1], val = ((c[2] || '').match(/<v>([\s\S]*?)<\/v>/) || [])[1]; row[col] = t === 's' ? ss[+val] ?? '' : t === 'inlineStr' ? un([...(c[2] || '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(y => y[1]).join('')) : val != null ? un(val) : ''; } if (row.some(c => c !== '' && c != null)) rows.push(row.map(c => String(c ?? '').trim())); }
    if (rows.length > best.length) best = rows; }
  return best;
}
