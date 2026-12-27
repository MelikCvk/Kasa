import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), T = Array.from({ length: 24 }, (_, n) => `<path d="M50 17v${n % 6 ? 4 : 7}" stroke="#8fb3bd" stroke-width="1.8" transform="rotate(${n * 15} 50 50)"/>`).join(''), H = [0, 120, 240].map(r => `<path d="M50 50V27" stroke="#fff" stroke-width="6.5" transform="rotate(${r} 50 50)"/>`).join('');
for (const n of [192, 512]) { const p = await b.newPage({ viewport: { width: n, height: n } });
  await p.setContent(`<body style="margin:0"><svg viewBox="0 0 100 100" width="${n}" height="${n}" style="display:block" stroke-linecap="round"><rect width="100" height="100" fill="#0b2f3a"/>${T}<circle cx="50" cy="50" r="18.5" fill="#fff"/>${H}<circle cx="50" cy="50" r="5.5" fill="#0b2f3a"/></svg>`);
  await p.screenshot({ path: `telefon/icon-${n}.png` }); }
await b.close();
