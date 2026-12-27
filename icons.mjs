import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch();
for (const n of [192, 512]) { const p = await b.newPage({ viewport: { width: n, height: n } });
  await p.setContent(`<body style="margin:0"><svg viewBox="0 0 100 100" width="${n}" height="${n}" style="display:block"><rect width="100" height="100" fill="#0c6b52"/><rect x="25" y="25" width="50" height="50" rx="7" fill="#fff"/><circle cx="50" cy="50" r="13" fill="none" stroke="#0c6b52" stroke-width="5"/><path d="M50 50V40M50 50l8.7 5M50 50l-8.7 5" stroke="#0c6b52" stroke-width="4" stroke-linecap="round"/></svg>`);
  await p.screenshot({ path: `telefon/icon-${n}.png` }); }
await b.close();
