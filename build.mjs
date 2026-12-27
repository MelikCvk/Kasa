import fs from 'node:fs'; import { createHash } from 'node:crypto';
const r = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const js = [r('node_modules/hash-wasm/dist/argon2.umd.min.js'), '(()=>{"use strict";', r('src/crypto.js'), r('src/app.js'), '})();'].join('\n').replace(/\r\n?/g, '\n');
const css = r('src/style.css'); if (/<\/script/i.test(js)) throw Error('script');
const sha = s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
const page = (extraCsp, head) => `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${sha(js)} 'wasm-unsafe-eval'; style-src ${sha(css)}; base-uri 'none'; form-action 'none'${extraCsp}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Kasa</title>${head}
<style>${css}</style></head><body><div id="root"></div><div id="toast" role="status" hidden></div>
<script>${js}</script></body></html>`;
const out = (f, d) => fs.writeFileSync(new URL(f, import.meta.url), d);
out('kasa.html', page('', ''));
fs.mkdirSync(new URL('telefon', import.meta.url), { recursive: true });
const web = page("; worker-src 'self'; manifest-src 'self'; img-src 'self'", `
<meta name="robots" content="noindex"><meta name="theme-color" content="#0c6b52"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Kasa">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">`);
out('telefon/index.html', web);
out('telefon/manifest.webmanifest', JSON.stringify({ name: 'Kasa', short_name: 'Kasa', lang: 'tr', id: './', start_url: './', scope: './', display: 'standalone', background_color: '#eef1f0', theme_color: '#0c6b52',
  icons: [192, 512].map(n => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) }));
out('telefon/sw.js', `const C='kasa-${createHash('sha256').update(web).digest('hex').slice(0, 12)}',F=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()&&caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kasa-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;e.respondWith(caches.open(C).then(async c=>(await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true}))||fetch(r)))});
`);
out('telefon/.htaccess', `<IfModule mod_headers.c>
Header always set X-Frame-Options "DENY"
Header always set X-Content-Type-Options "nosniff"
Header always set Cache-Control "no-cache"
</IfModule>
AddType application/manifest+json .webmanifest
`);
