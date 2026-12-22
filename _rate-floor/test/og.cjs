// Draws src/og.png (the picture shown when the page is shared) from src/og.html. Run after changing og.html.
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('file://' + path.join(__dirname, '../src/og.html')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: path.join(__dirname, '../src/og.png') }); await b.close(); })();
