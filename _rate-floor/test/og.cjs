// Draws src/og.png (the picture shown when the page is shared) from src/og.html, with the calculator's own amount. Run after any change of rates.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os'), src = path.join(__dirname, '../src');
(async () => { const E = await import(path.join(src, 'engine.js')), D = await import(path.join(src, 'data.js')), amount = E.money(E.floorFor('90837', 'chicago', 'masters', E.rateDay(D.VERSION)).floor);
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } }), t = path.join(src, '.og.html');
  fs.writeFileSync(t, fs.readFileSync(path.join(src, 'og.html'), 'utf8').replace('{{amount}}', amount)); await p.goto('file://' + t); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: path.join(src, 'og.png') }); await b.close(); fs.unlinkSync(t);
  fs.writeFileSync(path.join(src, 'og.json'), JSON.stringify({ amount })); console.log('drew', amount); })();
