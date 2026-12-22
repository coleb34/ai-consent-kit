// Copies a passed build into the site's repository. It can only touch illinois-rate-floor/, _rate-floor/ and this tool's own lines in sitemap.xml,
// and it stops if anything else in the repository would change.
//   node publish.mjs <repo folder> "what changed"  [--numbers-approved "..."]
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process';
const ROOT = fs.realpathSync(path.dirname(new URL(import.meta.url).pathname)), [repoArg, msg] = process.argv.slice(2); if (!repoArg || !msg) { console.error('usage: node publish.mjs <repo folder> "what changed"'); process.exit(1); }
const REPO = fs.realpathSync(repoArg), git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8' }), stop = m => { console.error('STOPPED: ' + m); process.exit(1); }, FACTORY = path.join(REPO, '_rate-floor'), inside = ROOT === FACTORY;
if (!fs.existsSync(path.join(REPO, 'CNAME')) || fs.readFileSync(path.join(REPO, 'CNAME'), 'utf8').trim() !== 'therapyaiconsent.com') stop('that is not the therapyaiconsent.com repository.');
if (git('status', '--porcelain').split('\n').filter(Boolean).some(l => !(inside && l.slice(3).startsWith('_rate-floor/')))) stop('the repository has unsaved changes that are not ours.');
const extra = process.argv.slice(4), g = spawnSync(process.execPath, ['gate.mjs', '--live', REPO, ...extra], { cwd: ROOT, stdio: 'inherit' }); if (g.status !== 0) stop('the gate refused.');
const OUT = path.join(REPO, 'illinois-rate-floor'); fs.rmSync(OUT, { recursive: true, force: true }); fs.cpSync(path.join(ROOT, 'site/illinois-rate-floor'), OUT, { recursive: true });
if (!inside) { fs.rmSync(FACTORY, { recursive: true, force: true }); for (const f of ['src', 'data', 'test', 'build.mjs', 'gate.mjs', 'publish.mjs', 'package.json', 'README.md', '.gitignore']) fs.cpSync(path.join(ROOT, f), path.join(FACTORY, f), { recursive: true }); }
const S = path.join(REPO, 'sitemap.xml'), old = fs.readFileSync(S, 'utf8'), urls = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/urls.json'))), ours = /<url><loc>https:\/\/therapyaiconsent\.com\/illinois-rate-floor\/[^<]*<\/loc>(<lastmod>[^<]*<\/lastmod>)?<\/url>/g;
const { VERSION } = await import('./src/data.js'), next = old.replace(ours, '').replace('</urlset>', urls.map(u => `<url><loc>${u}</loc><lastmod>${VERSION}</lastmod></url>`).join('') + '</urlset>'); if (next.replace(ours, '') !== old.replace(ours, '')) stop('the site map would lose other pages.'); fs.writeFileSync(S, next);
git('add', '-A', 'illinois-rate-floor', '_rate-floor', 'sitemap.xml'); const changed = git('status', '--porcelain').split('\n').filter(Boolean).map(l => l.slice(3).replace(/^"|"$/g, '')); if (!changed.length) { console.log('Nothing changed.'); process.exit(0); }
const odd = changed.filter(f => !/^(illinois-rate-floor\/|_rate-floor\/|sitemap\.xml$)/.test(f)); if (odd.length) { git('reset', '-q'); stop('these files are not ours to change: ' + odd.join(', ')); }
git('commit', '-q', '-m', msg); console.log(`Committed ${changed.length} files. Nothing is live until you run: git -C ${REPO} push origin HEAD:main`);
