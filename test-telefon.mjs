import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import http from 'node:http'; import assert from 'node:assert/strict';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ok = m => console.log('ok  ' + m), dir = fs.mkdtempSync(os.tmpdir() + '/kasa-');
const srv = http.createServer((q, r) => { const f = q.url.split('?')[0].replace(/^\/$/, '/index.html'); try { const d = fs.readFileSync(new URL('telefon' + f, import.meta.url)); r.setHeader('content-type', { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' }[f.split('.').pop()]); r.end(d); } catch { r.statusCode = 404; r.end(); } });
await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch(), PW = 'kotami-rebolu-sunaki', errs = [];
const dev = async o => { const c = await b.newContext({ ...o, acceptDownloads: true }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('dialog', d => d.accept());
  const B = n => p.getByRole('button', { name: n, exact: true }); return { c, p, B,
  make: async () => { await p.getByLabel('Ana parola', { exact: true }).fill(PW); await p.getByLabel('Ana parola (tekrar)').fill(PW); await B('Kasayı oluştur').click(); const k = await p.locator('#rec').textContent(); await p.getByLabel(/son 4/).fill(k.slice(-4)); await B('Kâğıda yazdım, devam et').click(); await B('Yeni').waitFor(); },
  nav: n => p.locator('nav').getByRole('button', { name: n }).click(),
  backup: async f => { const d = p.waitForEvent('download'); await B('Yedek indir').click(); await (await d).saveAs(f); await p.getByText('Yedek indirildi').waitFor(); },
  merge: async f => { const w = p.waitForEvent('filechooser'); await B('Yedekle birleştir').click(); await (await w).setFiles(f); await p.getByLabel('Yedeğin ana parolası').fill(PW); await B('Birleştir').click(); await p.getByText(/Birleştirildi/).waitFor(); } }; };
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }, tr = s => s.split('-').reverse().join('.');
const ip = await dev(devices['iPhone 13']); await ip.p.goto(url); await ip.p.getByText('Ana Ekrana Ekle').waitFor(); assert.equal(await ip.p.locator('input').count(), 0); ok('iPhone: önce kurulum istiyor'); await ip.c.close();
const A = await dev(devices['Pixel 7']); await A.p.goto(url); await A.B('Kurmadan devam et').click(); await A.make();
await A.p.evaluate(() => navigator.serviceWorker.ready); const cdp = await A.c.newCDPSession(A.p); const inst = await cdp.send('Page.getInstallabilityErrors'); console.log('    kurulabilirlik:', JSON.stringify(inst.installabilityErrors)); 
const cust = async (t, end, fee, start = iso(-300)) => { await A.B('Yeni').click(); await A.p.getByLabel('Tür').selectOption('musteri'); await A.p.getByLabel('Başlık').fill(t); await A.p.getByLabel('Başlangıç tarihi').fill(start); await A.p.getByLabel('Bitiş tarihi').fill(end); await A.p.getByLabel('Ödeme dönemi').selectOption('Yıllık'); await A.p.getByLabel('Ücret (TL)').fill(fee); await A.p.getByLabel('Telefon').fill('0555 111 22 33'); await A.p.getByLabel('Panel parolası').fill('Panel-Gizli-1'); await A.B('Kaydet').click(); };
await cust('Hatalı', iso(-400), '1'); await A.p.getByText('başlangıçtan önce').waitFor(); await A.B('Vazgeç').click(); ok('ters tarih reddedildi');
await cust('Demir Mobilya', iso(10), '12500'); await A.p.getByText(/10 gün kaldı/).first().waitFor(); await A.p.screenshot({ path: 'shots/musteri.png', fullPage: false });
await A.B('Listeye dön').click(); await cust('Ada Kafe', iso(-3), '6000.50'); await A.B('Listeye dön').click();
await A.nav('Takip'); await A.p.getByText('Bekleyen ödeme: 18.500,5 TL').waitFor(); await A.p.getByText('Süresi dolan: 1').waitFor(); await A.p.getByText('30 gün içinde dolacak: 1').waitFor(); await A.p.screenshot({ path: 'shots/takip.png' }); ok('takip toplamları doğru');
await A.p.locator('.detail').getByRole('button', { name: /Demir/ }).first().click(); await A.B('12.500 TL ödeme alındı').click(); await A.p.getByText(`${tr(iso(0))}: 12.500 TL`).waitFor();
await A.p.getByRole('button', { name: /tarihine uzat/ }).click(); await A.p.getByText(/yeni dönemin ödemesi/).waitFor(); await A.p.getByText(/37[56] gün kaldı/).first().waitFor(); ok('ödeme ve uzatma');
await A.B('Düzenle').click(); await A.B('Kaydet').click(); await A.p.getByText(`${tr(iso(0))}: 12.500 TL`).waitFor(); ok('düzenleme ödeme geçmişini koruyor');
await A.B('Listeye dön').click(); assert(!(await A.p.evaluate(() => JSON.stringify(localStorage))).match(/Demir|Panel-Gizli|0555/)); ok('müşteri bilgisi depoda şifreli');
await A.nav('Ayarlar'); await A.backup(dir + '/a.kasa');
const P = await dev({ viewport: { width: 1280, height: 800 } }); await P.p.goto(new URL('kasa.html', import.meta.url).href); await P.make(); await P.nav('Ayarlar'); await P.merge(dir + '/a.kasa'); assert.equal(await P.p.locator('.items .item').count(), 2);
await P.p.locator('.items').getByRole('button', { name: /Ada/ }).click(); await P.B('Sil').click(); await P.p.getByText('Çöp kutusuna taşındı.').waitFor(); await P.B('Yeni').click(); await P.p.getByLabel('Başlık').fill('PC kaydı'); await P.B('Kaydet').click(); await P.p.getByText('Kaydedildi.').waitFor(); await P.nav('Ayarlar'); await P.backup(dir + '/p.kasa');
await A.merge(dir + '/p.kasa'); const l = (await A.p.locator('.items .item b').allTextContents()).sort(); assert.deepEqual(l, ['Demir Mobilya', 'PC kaydı']); ok('telefon ve bilgisayar iki yönlü birleşti, silinen geri gelmedi');
await new Promise(r => { srv.closeAllConnections(); srv.close(r); }); await A.p.reload(); await A.p.getByLabel('Ana parola', { exact: true }).fill(PW); await A.B('Kilidi aç').click(); await A.B('Yeni').waitFor(); ok('sunucu kapalıyken açıldı');
assert.deepEqual(errs, []); ok('hata yok'); await b.close(); fs.rmSync(dir, { recursive: true });
