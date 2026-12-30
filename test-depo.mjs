// Eski sürümden taşıma, iki sekme çakışması ve ezme koruması
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright'); const ok = m => console.log('ok  ' + m), PW = 'kotami-rebolu-sunaki';
const idb = (p, fn, arg) => p.evaluate(([fn, arg]) => new Promise((ok, no) => { const q = indexedDB.open('kasa', 1); q.onerror = () => no(q.error); q.onsuccess = () => { const d = q.result, t = d.transaction('kasa', 'readwrite'), o = t.objectStore('kasa'), g = o.get('vault'); let r; g.onsuccess = () => { r = JSON.stringify(g.result); if (fn === 'clear') o.clear(); if (fn === 'put') o.put(arg, 'vault'); }; t.oncomplete = () => { d.close(); ok(r); }; }; }), [fn, arg]);
const url = new URL('kasa.html', import.meta.url).href, b = await chromium.launch(), c = await b.newContext(), p = await c.newPage(), errs = [];
const on = p => { p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); return n => p.getByRole('button', { name: n, exact: true }); };
const B = on(p), create = async (p, B) => { await p.getByLabel('Ana parola', { exact: true }).fill(PW); await p.getByLabel('Ana parola (tekrar)').fill(PW); await B('Kasayı oluştur').click(); const k = await p.locator('#rec').textContent(); await p.getByLabel(/son 4/).fill(k.slice(-4)); await B('Kâğıda yazdım, devam et').click(); };
const open = async (p, B) => { await p.getByLabel('Ana parola', { exact: true }).fill(PW); await B('Kilidi aç').click(); await B('Yeni').waitFor(); };
const add = async (p, B, t) => { await B('Yeni').click(); await p.locator('dialog').getByRole('button', { name: 'Giriş / Site' }).click(); await p.getByLabel('Başlık').fill(t); await B('Kaydet').click(); };
await p.goto(url); const p2 = await c.newPage(), B2 = on(p2); await p2.goto(url); await p2.getByText('Kasanı oluştur').waitFor();
await create(p, B); await B('Yeni').waitFor(); await add(p, B, 'Bir'); await p.getByText('Kaydedildi.').waitFor(); const before = await idb(p);
await create(p2, B2); await p2.getByText(/başka bir sekmede değişti/).waitFor(); assert.equal(await idb(p), before); ok('boş görünen ekrandan var olan kasa ezilemiyor');
await p2.reload(); await open(p2, B2); await add(p2, B2, 'İki'); await p2.getByText('Kaydedildi.').waitFor(); await add(p, B, 'Üç'); await p.getByText(/başka bir sekmede değişti/).waitFor(); ok('eski sekme yeni kaydı ezemiyor');
const v = await idb(p); await idb(p, 'clear'); await p.evaluate(v => localStorage.setItem('kasa.v1', v), v); await p.reload(); await open(p, B); assert.equal(await p.locator('.items .item').count(), 2); assert.equal(await p.evaluate(() => localStorage.getItem('kasa.v1')), null); assert.equal(await idb(p), v); ok('eski sürümün kayıtları taşındı');
assert.deepEqual(errs, []); await b.close();
