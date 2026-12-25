// node docs/guide/print.js <dossier du html> <sortie.pdf>
const { chromium } = require('playwright'); const path = require('path');
(async () => { const [, , dir, out] = process.argv; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('file://' + path.resolve(dir, 'guide.html')); await p.evaluate(() => document.fonts.ready);
  // nothing may leave its page
  const bad = await p.evaluate(() => { const o = []; for (const s of document.querySelectorAll('.pg')) { const m = s.querySelector('main'); if (!m) continue; const lim = m.getBoundingClientRect(); for (const x of m.querySelectorAll('h2,p,li,a,img,td')) { const r = x.getBoundingClientRect(); if (r.width && (r.bottom > lim.bottom + 1 || r.right > lim.right - 38)) { o.push(`${s.id}: ${x.tagName} ${x.textContent.slice(0, 40)} +${Math.round(r.bottom - lim.bottom)}`); break; } } } return o; });
  console.log('débordements', bad);
  console.log('liens cassés', await p.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)).filter((h) => !document.getElementById(h))));
  await p.pdf({ path: out, width: '1280px', height: '720px', printBackground: true, outline: true, tagged: true }); await b.close(); })();
