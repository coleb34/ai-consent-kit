import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import * as D from './src/data.js'; import * as E from './src/engine.js'; import * as L from './src/letters.js';
const ROOT = path.dirname(new URL(import.meta.url).pathname), OUT = path.join(ROOT, 'site/illinois-rate-floor'), BASE = 'https://therapyaiconsent.com/illinois-rate-floor/';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const S = D.SOURCES, m = E.money, DAY = E.rateDay(D.VERSION), NOW = E.periodOf(DAY), NEXT = E.nextPeriod(DAY), F = (c, a, l, d = DAY) => E.floorFor(c, a, l, d), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'), link = (k, t) => `<a href="${esc(S[k].url)}" rel="noopener">${t || esc(S[k].name)}</a>`;
const VER = crypto.createHash('sha256').update(['data.js', 'engine.js', 'letters.js', 'app.js', 'style.css'].map(src).join('')).digest('hex').slice(0, 8);
for (const f of ['data.js', 'engine.js', 'letters.js', 'app.js']) fs.writeFileSync(path.join(OUT, f), src(f).replace(/from '\.\/(\w+)\.js'/g, `from './$1.js?v=${VER}'`));
for (const f of ['config.js', 'style.css']) fs.writeFileSync(path.join(OUT, f), src(f)); for (const f of ['public-sans.woff2']) fs.copyFileSync(path.join(ROOT, 'src', f), path.join(OUT, f));
fs.copyFileSync(path.join(ROOT, 'src/public-sans-OFL.txt'), path.join(OUT, 'public-sans-OFL.txt'));
if (fs.existsSync(path.join(ROOT, 'src/og.png'))) fs.copyFileSync(path.join(ROOT, 'src/og.png'), path.join(OUT, 'og.png'));
const MARK = '<svg viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="4" fill="#ffd21f"/><path d="M3 9.5h20" stroke="#121212" stroke-width="3"/><path d="M6 11h4v10H6zM11.5 11h4v6h-4zM17 11h4v3h-4z" fill="#121212"/></svg>';
fs.writeFileSync(path.join(OUT, 'icon.svg'), MARK.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'";
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }), UPDATED = day(D.VERSION);
const CONFIG = new Function('window', src('config.js') + ';return window.RFC_CONFIG')({}), PAID = !!CONFIG.checkout, CODE = 'https://github.com/coleb34/ai-consent-kit/tree/main/_rate-floor';
// A calendar file, so people can remind themselves without giving anyone an email address.
const fold = l => { const b = Buffer.from(l); let out = '', i = 0; while (i < b.length) { const n = i ? 73 : 74; out += (i ? '\r\n ' : '') + b.subarray(i, i + n).toString(); i += n; } return out; };
fs.writeFileSync(path.join(OUT, 'reminder.ics'), ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//therapyaiconsent.com//Rate Floor Check//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:rate-floor-check-2027@therapyaiconsent.com', `DTSTAMP:${D.VERSION.replace(/-/g, '')}T120000Z`, 'DTSTART;VALUE=DATE:20270120', 'RRULE:FREQ=MONTHLY;UNTIL=20280120', 'SUMMARY:Check insurance payments against the Illinois minimum', `DESCRIPTION:Get the last month's remittance files (ERA or 835) from your billing software\\, then drop them in at ${BASE}#check`, `URL:${BASE}#check`, 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n');
function page({ file, title, desc, body, app, ld }) {
  const url = BASE + (file === 'index.html' ? '' : file), home = app ? '' : './';
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="no-referrer">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:type" content="website"><meta property="og:image" content="${BASE}og.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#131415" media="(prefers-color-scheme:dark)">
<link rel="icon" href="icon.svg" type="image/svg+xml"><link rel="preload" href="public-sans.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="style.css?v=${VER}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n` : ''}</head>
<body>
<header class="top"><div class="w"><a class="mark" href="${home || '#top'}">${MARK}Rate Floor Check</a><nav class="top" aria-label="Sections"><a href="${home}#fees-s">Your fees</a><a href="${home}#plans-s">Plans</a><a href="${home}#check">Check payments</a><a href="${home}#faq">Questions</a></nav></div></header>
${body}
<footer><div class="w">
<p><strong>This is general information, not legal, tax or billing advice.</strong> The law is new and parts of it are unsettled. Confirm the plan and the rate with the insurer before you rely on a number here. Your contract and your client’s plan decide what you’re owed.</p>
<p>Not connected with the State of Illinois, Medicare, NASW or any insurer. Service names are ours; code numbers belong to the American Medical Association’s CPT.</p>
<p>Built and kept up to date by an AI agent, for Cole Allen Butler. Questions or a number that looks wrong: <a href="mailto:therapyaiconsent@gmail.com">therapyaiconsent@gmail.com</a>. Please don’t send client information.</p>
<p class="mute">Updated ${UPDATED}. Sources checked ${day(D.CHECKED)}. ${app ? '<button class="txt" id="forget" style="padding:0;min-height:0">Forget what this page remembers on my device</button>' : `<a href="./">Back to the checker</a>`}</p>
</div></footer>
${app ? `<div id="print"></div>\n<script src="config.js"></script>\n<script type="module" src="app.js?v=${VER}"></script>\n` : ''}</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, file), html); return url;
}
const shortDay = E.longDay, drop = a => { const x = F('90837', a, 'psychologist').floor, y = F('90837', a, 'psychologist', NEXT.from).floor; return Math.round((1 - y / x) * 1000) / 10; };
const LOCK = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M5 8V5.6a4 4 0 0 1 8 0V8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2.5" y="8" width="13" height="8.5" rx="1.5" fill="currentColor"/></svg>';
const f0 = F('90837', 'chicago', 'masters'), urls = [];
const faq = [
  ['When does it start for a client of mine?', `When the client’s plan year starts, on or after January 1, 2027. Most plan years start in January. If a plan renews in July, sessions before July stay at the old rate and nothing is owed. Your own contract date doesn’t matter.`],
  ['Does the minimum change during 2027?', `It follows Medicare’s rate on the day of each session. The checker uses the right amount for every date.${NEXT ? ` Medicare’s current rates run through ${shortDay(NOW.to)}, and as of ${shortDay(D.CHECKED)} a bill to keep them through December was waiting to be signed.` : ''}`],
  ['Do I need a new contract?', `No. The state’s bulletin says the insurer owes the minimum even if the fee schedule in your contract is lower.`],
  ['Does it cover Headway, Alma and similar platforms?', `It can. The bulletin says the law reaches any company that decides what you’re paid under a covered plan, even if you have no contract with the insurer yourself. It turns on the platform’s role, so ask them in writing.`],
  ['I work for a group practice. Does this raise my pay?', `Not by itself. The minimum is what the insurer has to pay the practice. What reaches you depends on your agreement with the practice.`],
  ['Will my clients pay more?', `Some will. A client who is still paying a deductible or coinsurance pays a share of the higher amount. A flat copay doesn’t change. It’s worth telling clients early in 2027.`],
  ['Which files can it read?', `The electronic remittance (called an ERA or 835) that insurers send to billing software, plus CSV and Excel exports, and zip files of either. It can’t read PDFs yet. If your software only gives you PDFs, you can type payments in.`],
  ['Is it safe to use real remittances?', `Your files are opened by your own browser and never uploaded. The page also carries a security rule that blocks it from contacting any server, so it can’t send them anywhere even by mistake. You can load the page, turn off your internet, and it still works. Payments are forgotten when you close the page. Your license, county, fees, plan answers and letterhead are remembered on your device until you clear them.`],
  ['How do you know the numbers are right?', `They come from Medicare’s 2027 relative values, area indices and conversion factor, plus the increase Congress passed on December 12. Take that increase out, and all ${Object.keys(D.CODES).length * 4} Illinois amounts match the ones NASW-Illinois first published, to within one cent. Every change to this page has to pass the same comparison before it goes live.`],
  ['Is a code missing?', `The table has the ${Object.keys(D.CODES).length} codes most mental health practices bill. If Medicare has no price for a code, the law sets no minimum for it, and your contract rate applies.`],
];
urls.push(page({ file: 'index.html', app: true, title: 'HB1085 rate floor checker for Illinois therapists, 2027', desc: `Find the least an Illinois PPO plan may pay you per session (${m(f0.floor)} for an LCSW’s 60 minutes in Cook County), then check your remittances against it. Nothing is uploaded.`,
  ld: [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Rate Floor Check', url: BASE, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: PAID ? CONFIG.price.replace('$', '') : '0', priceCurrency: 'USD' }, description: 'Checks insurance payments to Illinois mental health clinicians against the minimum in 215 ILCS 5/370c.4.' }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  body: `<main id="top">
<section class="hero"><div class="w">
<div>
<h1>Illinois set a legal minimum for what PPO plans pay therapists.</h1>
<p class="lead">It starts January 1. The state isn’t publishing the dollar amounts, and no one will tell you when a payment comes in short. Find your minimum, then check every payment against it.</p>
<p class="say"><label for="lic">I’m a</label> <select id="lic"><option>LCSW, LCPC or LMFT</option></select> <label for="county">in</label> <select id="county"><option>Cook</option></select> County.</p>
<p class="small mute" id="area-note" style="margin:0">Medicare treats Cook County as its own area.</p>
</div>
<div class="act"><div class="row noprint"><a class="btn" href="#check">Check my payments</a><button class="btn two" id="print-sign">Print this card</button><button class="txt" id="share">Share it</button></div>
<p class="small" id="launch" style="margin:14px 0 0">Everything here is free during launch.</p>
</div>
<div class="pw">
<div class="sign"><div>
<div class="bar"><span>Rate Floor Check</span><span>215 ILCS 5/370c.4</span></div>
<div class="in1"><p class="what" id="s-what">The least an Illinois PPO plan may pay for a <span class="nw">60-minute session</span></p><p class="big" id="s-big">${m(f0.floor)}</p><p class="who" id="s-who">LCSW, LCPC or LMFT · Cook County · code 90837</p></div>
<table><tbody id="s-rows">${['90834', '90832', '90791', '90847', '90846', '90853'].map(c => `<tr><td class="c">${c}</td><td>${D.CODES[c].name}</td><td>${m(F(c, 'chicago', 'masters').floor)}</td></tr>`).join('')}</tbody></table>
<p class="foot"><span id="s-when">For in-network sessions, ${E.span(NOW)}, once the client’s 2027 plan year starts. 141.7% of Medicare’s rate.</span><span class="pr"><br>Check your payments: therapyaiconsent.com/illinois-rate-floor</span></p>
</div></div>
<p class="higher small" id="higher">It could be higher. The law doesn’t say the minimum drops by license. At the full Medicare rate, this one would be ${m(f0.floorFull)}.</p>
<p class="higher small" id="later"${NEXT ? '' : ' hidden'}>${NEXT ? `It could drop on ${shortDay(NEXT.from)}, when an increase Congress gave Medicare runs out. This one would go to ${m(F('90837', 'chicago', 'masters', NEXT.from).floor)}. As of ${shortDay(D.CHECKED)}, a bill to extend the increase had passed Congress and was waiting to be signed.` : ''}</p>
</div>
</div></section>

<section class="s"><div class="w"><h2 style="margin-bottom:22px">Three ways to miss the raise</h2>
<ol class="three">
<li><h3>You bill less than the minimum</h3><p>Many contracts pay your rate or what you billed, whichever is lower. <a href="#fees-s">Check your fees</a></p></li>
<li><h3>The plan isn’t covered</h3><p>HMOs and most large employers’ own plans are outside the law. <a href="#plans-s">Check the plan</a></p></li>
<li><h3>The insurer pays the old rate</h3><p>The raise is supposed to be automatic. Making sure it happened is up to you. <a href="#check">Check your payments</a></p></li>
</ol></div></section>

<section class="s" id="fees-s"><div class="w"><div class="head"><h2>Is your fee high enough?</h2><div>
<p>Blue Cross and Blue Shield of Illinois said in December that it can’t pay more than what you bill, even when the minimum is higher, ${link('naswfaq', 'NASW-Illinois reports')}. If your fee is under the minimum, you could be fighting for the difference on every session.</p>
<p>Enter what you bill today. <a href="billed-charges.html">Why this matters</a></p></div></div>
<div class="fee" id="fees"></div>
<div class="row" style="margin-top:14px"><button class="txt" id="fees-more" hidden>Show all codes</button><button class="btn two" id="fee-copy" hidden>Copy the list for my biller</button></div>
<p class="sum" id="fee-sum" role="status" style="margin-top:10px"></p>
</div></section>

<section class="s" id="plans-s"><div class="w"><div class="head"><h2>Is the plan covered?</h2><p>Two clients can carry the same insurer’s card and get different answers. Covered plans are PPO-type plans issued in Illinois, plus the self-funded plans of Illinois counties, cities, towns and school districts. <a href="which-plans.html">The full list</a></p></div>
<div class="cols"><div id="plan-form"></div><div><div id="plan-out" aria-live="polite"></div>
<div class="script" style="margin-top:16px"><p><strong>What to ask when you call</strong></p><ol><li>Is this plan fully insured or self-funded?</li><li>Was it issued in Illinois, and is it a PPO or an HMO?</li><li>What date does its plan year start?</li></ol><p class="small">Write down the person’s name and a reference number.</p><button class="txt" id="script-copy">Copy these questions</button></div></div></div>
</div></section>

<section class="s" id="check"><div class="w"><div class="head"><h2>Check what they paid</h2><p>Drop in your remittances. You’ll see which payments are under the minimum and by how much, which plans to ask about, and a letter to each insurer that owes you.</p></div>
<div class="drop" id="drop"><h3>Drop your remittance files here</h3><p>ERA (835), CSV, Excel or zip. As many as you like.</p>
<div class="row"><button class="btn" id="pick">Choose files</button><button class="btn two" id="type-in">Type payments in</button><button class="btn two" id="sample">Try a made-up practice</button></div>
<input type="file" id="file" multiple hidden accept=".835,.era,.edi,.txt,.csv,.tsv,.xlsx,.zip,.x12,.dat,.rmt"></div>
<p class="lock">${LOCK}<span>Nothing is uploaded. Your browser opens the files itself, and this page is blocked from sending anything to anyone.</span></p>
<p class="small" style="margin:12px 0 0">Nothing to check until January claims are paid? <a href="reminder.ics">Put a monthly reminder on your calendar</a>, starting January 20.</p>
<div id="typed" class="script" style="margin-top:18px" hidden></div><div id="errs"></div><ul class="files" id="files"></ul><div id="maps"></div>
<div class="res" id="results" aria-live="polite"></div>
<noscript><p class="msg">The checker needs JavaScript. The amounts for each area are on these pages: <a href="cook-county.html">Cook County</a>, <a href="suburban-chicago.html">suburban Chicago</a>, <a href="east-st-louis-area.html">East St. Louis area</a>, <a href="rest-of-illinois.html">rest of Illinois</a>.</p></noscript>
</div></section>

<section class="s"><div class="w"><div class="cols"><div><h2 style="margin-bottom:16px">How the number is worked out</h2><p class="sum" id="worked">Medicare’s rate for 90837 in Cook County is ${m(f0.medicareFull)}, ${E.span(NOW)}. Medicare pays an LCSW, LCPC or LMFT 75% of that, which is ${m(f0.medicare)}. Illinois sets the minimum at 141.7% of that: ${m(f0.floor)}.</p>
<p>The 141.7% comes from the statute’s formula. The Department of Insurance did the math in its September 2026 bulletin and said it doesn’t intend to publish a full set of dollar amounts.</p>
<p><strong>Other lists may show less.</strong> On December 12 ${link('congress', 'Congress raised Medicare’s rates 2.365%')} for January through March. The law ties the minimum to Medicare’s rate on the date of service, so we count the increase. As of ${shortDay(D.CHECKED)}, NASW-Illinois’s rate finder doesn’t, so its amounts are a little lower.</p>
<p>The code and its tests are <a href="${CODE}" rel="noopener">public</a>, so anyone can check them.</p></div>
<div><h2 style="margin-bottom:16px">What isn’t settled</h2>
<p><strong>Whether your license changes the minimum.</strong> Medicare pays some licenses less, but neither the law nor the bulletin says the minimum follows suit. We show the lower figure first, as NASW-Illinois does.</p>
<p><strong>Billed charges.</strong> The law doesn’t mention them. Insurers may read that differently than you do.</p>
${NEXT ? `<p><strong>What happens on ${shortDay(NEXT.from)}.</strong> Medicare’s rates are set to drop that day, by about ${drop('chicago')}% in the Chicago area and ${Math.round(drop('rest'))}% in the rest of Illinois. As of ${shortDay(D.CHECKED)}, ${link('pending', 'a bill')} to keep them level through December had passed Congress and was waiting to be signed. The law says the minimum can’t fall from one year to the next, but not what happens within a year. The checker assumes it falls too.</p>
` : ''}<p><strong>Which Medicare factor applies.</strong> Medicare has two for 2027. We use the standard one, ${D.PERIODS.map((p, i) => `$${(p.cf / 1e4).toFixed(4)}${D.PERIODS.length > 1 ? i ? ' after that' : ` through ${shortDay(p.to)}` : ''}`).join(' and ')}.</p></div></div></div></section>

<section class="s" id="faq"><div class="w"><h2 style="margin-bottom:18px">Questions</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><div><p>${esc(a)}</p></div></details>`).join('')}
<div class="cols" style="margin-top:44px"><div><h3 style="margin-bottom:10px">Amounts by area</h3><ul class="src"><li><a href="cook-county.html">Cook County</a></li><li><a href="suburban-chicago.html">Suburban Chicago: DuPage, Kane, Lake and Will</a></li><li><a href="east-st-louis-area.html">East St. Louis area</a></li><li><a href="rest-of-illinois.html">Rest of Illinois</a></li></ul>
<h3 style="margin:26px 0 10px">Guides</h3><ul class="src"><li><a href="billed-charges.html">Why your billed fee has to clear the minimum</a></li><li><a href="which-plans.html">Which plans are covered</a></li><li><a href="underpaid.html">What to do when a payment is short</a></li></ul></div>
<div><h3 style="margin-bottom:10px">Sources</h3><ul class="src"><li>${link('law')}</li><li>${link('bulletin')}</li><li>${link('cms')}</li><li>${link('gpci')}</li><li>${link('congress')}</li><li>${link('nasw')}</li><li>${link('complaint')}</li><li>${link('apa')}</li></ul></div></div></div></section>
</main>` }));

/* ---- amounts by area ---- */
const FILES = { chicago: 'cook-county.html', suburban: 'suburban-chicago.html', eaststl: 'east-st-louis-area.html', rest: 'rest-of-illinois.html' };
const TITLE = { chicago: 'Cook County', suburban: 'suburban Chicago', eaststl: 'the East St. Louis area', rest: 'the rest of Illinois' };
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), crumb = '<p class="crumb"><a href="./">Rate Floor Check</a></p>';
for (const [a, A] of Object.entries(D.AREAS)) {
  const cell = (c, l) => D.CODES[c].lic.includes(l) ? m(F(c, a, l).floor) : '<span class="mute">not paid</span>', groups = [...new Set(Object.values(D.CODES).map(c => c.group))], one = F('90837', a, 'masters');
  urls.push(page({ file: FILES[a], title: { chicago: 'Cook County therapist minimum rates, 2027 (HB1085)', suburban: 'Suburban Chicago therapist minimum rates, 2027 (HB1085)', eaststl: 'East St. Louis area therapist minimum rates, 2027 (HB1085)', rest: 'Illinois therapist minimum rates outside Chicago, 2027 (HB1085)' }[a], desc: `60-minute session: ${m(one.floor)} for an LCSW, LCPC or LMFT, ${m(one.floorFull)} for a psychologist. What Illinois PPO plans must pay in ${TITLE[a]} in 2027, code by code.`,
    body: `<main class="w art" id="top">${crumb}<h1>2027 minimum rates in ${TITLE[a]}</h1>
<p>These are the least an Illinois PPO plan may pay an in-network mental health clinician in ${a === 'rest' ? 'these counties' : TITLE[a]} for sessions ${E.span(NOW).startsWith('2027') ? 'in 2027' : 'from ' + E.span(NOW)}, once the client’s 2027 plan year has started. They’re 141.7% of Medicare’s rates for Medicare locality 06102-${A.locality}.</p>
<p><strong>${A.counties.length === 1 ? 'County' : 'Counties'}:</strong> ${and(A.counties)}.</p>
<p><a class="btn" href="./?county=${encodeURIComponent(A.counties[0])}#check">Check your payments</a></p>
${groups.map(g => `<h2>${g}</h2><div class="scroll" tabindex="0" role="region" aria-label="${g} amounts"><table class="t" style="min-width:600px"><thead><tr><th>Code</th><th>Service</th><th class="r">LCSW, LCPC, LMFT</th><th class="r">NP, PA</th><th class="r">${['Medical visits', 'Collaborative care'].includes(g) ? 'Psychiatrist' : 'Psychologist, psychiatrist'}</th></tr></thead><tbody>${Object.entries(D.CODES).filter(([, c]) => c.group === g).map(([k, c]) => `<tr><td>${k}</td><td>${esc(c.name)}</td><td class="r">${cell(k, 'masters')}</td><td class="r">${cell(k, 'np')}</td><td class="r"><strong>${c.lic.includes('psychiatrist') ? m(F(k, a, 'psychiatrist').floor) : m(F(k, a, 'psychologist').floor)}</strong></td></tr>`).join('')}</tbody></table></div>`).join('')}
<h2>Before you rely on these</h2>
<p>“Not paid” means Medicare doesn’t usually pay that code to that license. The first two columns use the share Medicare pays those licenses, 75% and 85%. Neither the law nor the state’s bulletin says the minimum is lower for them, so the last column is the most it could be.</p>
${NEXT ? `<p>Medicare’s rates are set to drop on ${shortDay(NEXT.from)}. A 60-minute session with an LCSW, LCPC or LMFT would go from ${m(one.floor)} to ${m(F('90837', a, 'masters', NEXT.from).floor)}. As of ${shortDay(D.CHECKED)}, ${link('pending', 'a bill')} to prevent that had passed Congress and was waiting to be signed.</p>
` : ''}<p>HMOs, Medicaid, Medicare and most self-funded employer plans don’t have to pay these amounts. <a href="which-plans.html">See which plans do</a>. Telehealth is paid the same as an in-person visit.</p>
<h2>Other areas</h2><p>${Object.entries(FILES).filter(([k]) => k !== a).map(([k, f]) => `<a href="${f}">${TITLE[k][0].toUpperCase() + TITLE[k].slice(1)}</a>`).join(' · ')}</p>
<h2>Sources</h2><ul class="src"><li>${link('law')}</li><li>${link('bulletin')}</li><li>${link('cms')}</li><li>${link('congress')}</li></ul></main>` }));
}
/* ---- guides ---- */
urls.push(page({ file: 'billed-charges.html', title: 'HB1085: why your billed fee has to clear the Illinois rate floor', desc: 'An insurer may refuse to pay more than you bill, even when the legal minimum is higher. How to check your fees, and raise them, before January claims go out.',
  body: `<main class="w art" id="top">${crumb}<h1>Bill at least the minimum, or you may not get it</h1>
<p>From January 1, 2027, Illinois PPO plans have to pay in-network therapists at least 141.7% of Medicare. But the raise can stop at the number on your own claim.</p>
<h2>What happens</h2>
<p>Many insurer contracts pay your rate or what you billed, whichever is lower. Say you’re an LCSW in Cook County and you bill $150 for a 60-minute session. The minimum is ${m(f0.floor)}${NEXT ? ` through ${E.span(NOW).split(' ')[2]}` : ''}. An insurer that won’t go above your billed charge would pay you $150, and you’d be out ${m(f0.floor - 15000)} on every session.</p>
<p>Blue Cross and Blue Shield of Illinois has taken that position. ${link('naswfaq', 'NASW-Illinois reports')} that it said in December 2026 that it can’t pay more than the billed charge on any claim, even where the minimum is higher.</p>
<h2>Is that allowed?</h2>
<p>It isn’t settled. The law sets a minimum payment for the service and doesn’t mention billed charges. The state’s bulletin doesn’t either. NASW-Illinois reads the minimum as overriding these contract terms, but the Department of Insurance hasn’t confirmed that. You could dispute the claim and win. It’s easier to bill enough in the first place, and on in-network claims a higher billed fee doesn’t raise what the contract pays or cost you anything.</p>
<h2>What to do</h2>
<ol><li>Look up <a href="./">your minimum for each code you bill</a>.</li><li>Compare it with the fee in your billing software. That’s the fee on your claims, not your contracted rate.</li><li>Raise anything that’s lower. If you’re an LCSW, LCPC, LMFT, NP or PA, think about billing at least the higher figure too, the one at the full Medicare rate. If the state decides that rate applies to you, your claims will already support it.</li><li>Do it before your first January session is billed.</li></ol>
<h2>If you charge self-pay clients less</h2>
<p>Your billed fee is your standard fee. If some clients pay you less out of pocket, put the discount in a written policy, and ask your biller or attorney whether your contracts limit it.</p>
<p><a class="btn" href="./#fees-s">Check your fees</a></p>
<h2>Sources</h2><ul class="src"><li>${link('naswfaq')}</li><li>${link('law')}</li><li>${link('bulletin')}</li></ul></main>` }));
urls.push(page({ file: 'which-plans.html', title: 'Which plans must pay the Illinois rate floor? (HB1085)', desc: 'PPO or HMO, insured or self-funded, issued in Illinois or not: how to tell whether a client’s plan has to pay the 2027 minimum, and what to ask on the phone.',
  body: `<main class="w art" id="top">${crumb}<h1>Which plans have to pay the minimum</h1>
<p>The insurer’s name doesn’t tell you. The same company sells plans that are covered and plans that aren’t. Three facts decide it, and a fourth tells you when.</p>
<h2>Covered</h2><ul><li>PPO-type individual and group policies regulated by Illinois, from the first plan year that starts on or after January 1, 2027</li><li>Self-funded plans for the employees of Illinois counties, cities, towns and school districts</li><li>Companies hired to run the mental health benefits of a covered plan, including when they set your pay</li></ul>
<h2>Not covered</h2><ul><li>HMO plans</li><li>Medicaid, All Kids, Medicare, Tricare and the federal employee program</li><li>Every other self-funded employer plan, which includes many large companies. NASW-Illinois says the state employee plan is outside the law too.</li><li>Group policies issued to an employer in another state, even if your client lives in Illinois</li><li>Dental-only, hospital indemnity, Medigap and workers’ compensation</li></ul>
<h2>How to tell</h2>
<ol><li><strong>Read both sides of the card.</strong> The front usually says PPO or HMO. “Administered by” on the back often means the employer pays the claims itself.</li><li><strong>Call the provider line.</strong> Ask whether the plan is fully insured or self-funded, whether it was issued in Illinois, and whether it’s a PPO or an HMO. For an EPO or POS plan, ask which of the two it’s issued as.</li><li><strong>If it’s self-funded,</strong> ask whether the employer is an Illinois county, city, town or school district.</li><li><strong>Ask when its plan year starts.</strong> A plan that renews in July doesn’t owe the minimum until July.</li></ol>
<p>Write down the date, the person’s name and the reference number. You only need to ask once per plan each year.</p>
<p><a class="btn" href="./#plans-s">Answer four questions about a plan</a></p>
<h2>Sources</h2><ul class="src"><li>${link('bulletin', 'Department of Insurance Company Bulletin 2026-12, sections I and II')}</li><li>${link('nasw')}</li></ul></main>` }));
const tplRow = E.checkLine({ payer: '[Insurer]', claim: '[claim number]', acct: '', dos: '2027-01-12', code: '90837', mods: [], units: 1, charge: 25000, paid: 9867, deductible: 0, coins: 0, copay: 3500, adj: [], remarks: [], allowed: 13367, status: '1' }, { area: 'chicago', license: 'masters', plan: { scope: 'yes', start: '2027-01-01' } });
const tpl = L.disputeLetter([tplRow], {}); tpl.blocks[1] = { p: '[Date]' };
urls.push(page({ file: 'underpaid.html', title: 'Paid under the Illinois rate floor? What to do, with a letter', desc: 'Confirm the plan, compare the allowed amount, write to the insurer, then complain to the Illinois Department of Insurance. Includes a letter you can copy.',
  body: `<main class="w art" id="top">${crumb}<h1>What to do when a payment is under the minimum</h1>
<p>Work through these in order. Most of the steps that look like paperwork are what the state asks for later if the insurer won’t fix it.</p>
<h2>1. Make sure it’s really short</h2><ul><li>Look at the <strong>allowed amount</strong>, not the check. The insurer’s payment is the allowed amount minus the client’s copay, coinsurance or deductible.</li><li>Check that <a href="which-plans.html">the plan is covered</a> and that its 2027 plan year had started by the date of service.</li><li>Compare it with <a href="./">your minimum</a> for that code, county and date. A cent or two either way is rounding.</li></ul>
<h2>2. Write to the insurer</h2><p>Call provider relations, then put it in writing the same day. Give the claim number, date, code, allowed amount and minimum, and ask for the claim to be reprocessed. Your contract sets the deadline for payment disputes, so look it up before you need it.</p>
<p>Here’s a letter. <a href="./#check">The checker</a> fills it in from your remittances, one letter per insurer, as a Word file.</p>
<div class="letter" tabindex="0" role="region" aria-label="Sample letter">${L.toHTML(tpl, 'h3')}</div>
<h2>3. If they won’t fix it, tell the state</h2><p>The Department of Insurance takes written complaints from providers. File ${link('file', 'online')}, or mail its Health Insurance Products Provider Complaint Form to 4800 Wabash Avenue, Springfield, IL 62711. ${link('complaint', 'How the process works')}</p>
<p>Attach a copy of the client’s insurance card, the claim form you sent, the remittance, and proof that you tried the insurer first. Name the statute, 215 ILCS 5/370c.4. The Department says its power over ordinary fee disputes is limited, but this section gives it a specific rule to enforce, with a $1,000 civil penalty for each violation after notice and a hearing.</p>
<h2>4. Report the pattern</h2><p>If you’re a member of a professional association, tell it which insurer, which code and what was allowed, without client details. NASW-Illinois is ${link('nasw', 'collecting reports')}.</p>
<h2>What it can mean for clients</h2><p>If a client is still paying a deductible or coinsurance, some of the correction may land on their bill. Talk to them before it does.</p>
<h2>Sources</h2><ul class="src"><li>${link('law')}</li><li>${link('bulletin')}</li><li>${link('complaint')}</li><li>${link('nasw')}</li></ul></main>` }));
fs.writeFileSync(path.join(ROOT, 'site/urls.json'), JSON.stringify(urls, null, 1));
console.log(`built ${urls.length} pages, version ${VER}`, fs.readdirSync(OUT).map(f => `${f} ${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(1)}k`).join(', '));
