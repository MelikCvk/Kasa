import fs from 'node:fs'; import { createHash } from 'node:crypto';
const r = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const names = ['users','globe','mail','share-2','cloud','key-round','server','database','link','credit-card','landmark','wallet','wifi','badge-check','id-card','sticky-note','vault','house','settings','shield-check','trash-2','plus','lock','search','chevron-left','chevron-right','copy','eye','eye-off','phone','message-circle','external-link','calendar-plus','pencil','download','check','x','fingerprint','receipt','history','chart-column','layout-dashboard','user-plus','refresh-cw','upload','sun','moon','smartphone','package'];
// Simgeler: Lucide (ISC lisansı, https://lucide.dev/license)
const ICONS = Object.fromEntries(names.map(n => [n, [...r(`node_modules/lucide-static/icons/${n}.svg`).matchAll(/<(path|circle|rect|line|polyline|ellipse|polygon)\s([^>]*?)\/>/g)].map(m => [m[1], Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map(a => [a[1], a[2]]))])]));
const js = [r('node_modules/hash-wasm/dist/argon2.umd.min.js'), '(()=>{"use strict";', '/* Simgeler: Lucide, ISC */ const ICONS = ' + JSON.stringify(ICONS) + ';', r('src/crypto.js'), r('src/sync.js'), r('src/bio.js'), r('src/rapor.js'), r('src/panel.js'), r('src/urun.js'), r('src/yedek.js'), r('src/app.js'), '})();'].join('\n').replace(/\r\n?/g, '\n');
const css = r('src/style.css'); if (/<\/script/i.test(js)) throw Error('script');
const sha = s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
const page = (extraCsp, head) => `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${sha(js)} 'wasm-unsafe-eval'; style-src ${sha(css)}; base-uri 'none'; form-action 'none'${extraCsp}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="referrer" content="no-referrer"><title>Kasa</title>${head}
<style>${css}</style></head><body><div id="root"></div><div id="toast" role="status" hidden></div>
<script>${js}</script></body></html>`;
const out = (f, d) => fs.writeFileSync(new URL(f, import.meta.url), d);
out('kasa.html', page('', ''));
fs.mkdirSync(new URL('telefon', import.meta.url), { recursive: true });
const web = page("; connect-src 'self'; worker-src 'self'; manifest-src 'self'; img-src 'self'", `
<meta name="robots" content="noindex"><meta name="theme-color" content="#f3f4f2"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Kasa">
<link rel="manifest" href="manifest.json"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">`);
out('telefon/index.html', web);
out('telefon/api.php', r('src/api.php'));
out('telefon/manifest.json', JSON.stringify({ name: 'Kasa', short_name: 'Kasa', lang: 'tr', id: './', start_url: './', scope: './', display: 'standalone', background_color: '#f3f4f2', theme_color: '#f3f4f2',
  description: 'Müşteri takibi ve şifreli kasa', dir: 'ltr', categories: ['business', 'productivity'],
  icons: ['any', 'maskable'].flatMap(p => [192, 512].map(n => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: p }))),
  shortcuts: [['Müşteri ekle', 'musteri'], ['Şifre ekle', 'giris'], ['Aylık rapor', 'rapor']].map(([name, id]) => ({ name, url: `./#${id}`, icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] })),
  screenshots: [['ekran-telefon.png', '780x1688', 'narrow', 'Panel, telefon'], ['ekran-bilgisayar.png', '1280x800', 'wide', 'Panel, bilgisayar']].map(([src, sizes, form_factor, label]) => ({ src, sizes, type: 'image/png', form_factor, label })) }));
out('telefon/sw.js', `const C='kasa-${createHash('sha256').update(web).digest('hex').slice(0, 12)}',F=['manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()&&caches.open(C).then(c=>c.add(new Request('./',{cache:'reload'})).then(()=>Promise.all(F.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>0)))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kasa-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;e.respondWith(caches.open(C).then(async c=>(await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true}))||fetch(r)))});
`);
out('telefon/.htaccess', `<IfModule mod_headers.c>
Header always set X-Frame-Options "DENY"
Header always set X-Content-Type-Options "nosniff"
Header always set Cache-Control "no-cache"
</IfModule>
`);
