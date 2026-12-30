// --- Para birimi, toplu müşteri ekleme, rapor, takvim aboneliği ---
const KUR = ['TL', 'USD', 'EUR'];
const kurOf = i => i.f?.kur || 'TL';
const sums = l => { const o = {}; for (const [n, k] of l) o[k] = Math.round(100 * ((o[k] || 0) + n)) / 100; return o; };
const money2 = o => KUR.filter(k => o[k]).map(k => tl(o[k], k)).join(' + ') || tl(0); // farklı para birimleri toplanmaz
const inYear = (l, y) => (l || []).filter(q => q.d.startsWith(y)).map(q => [q.n, q.c || 'TL']);
const net2 = (a, b) => sums([...Object.entries(sums(a)).map(([k, n]) => [n, k]), ...Object.entries(sums(b)).map(([k, n]) => [-n, k])]);

function fileBytes(accept) {
  return new Promise(res => { const i = h('input', { type: 'file', accept, onchange: async () => res(i.files[0] ? new Uint8Array(await i.files[0].arrayBuffer()) : null) }); i.click(); });
}
function unzip(u) {
  const v = new DataView(u.buffer, u.byteOffset, u.length), dec8 = new TextDecoder(); let e = u.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('Dosya açılamadı.');
  const files = {}; let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n--;) { const nl = v.getUint16(p + 28, true); files[dec8.decode(u.subarray(p + 46, p + 46 + nl))] = [v.getUint16(p + 10, true), v.getUint32(p + 20, true), v.getUint32(p + 42, true)]; p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  const text = async name => {
    const f = files[name]; if (!f) return null; const s = f[2] + 30 + v.getUint16(f[2] + 26, true) + v.getUint16(f[2] + 28, true), raw = u.subarray(s, s + f[1]);
    if (f[0] === 0) return dec8.decode(raw);
    let text = ''; {
      const r = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), d = new TextDecoder(); let size = 0;
      for (;;) { const { done, value } = await r.read(); if (done) break; if ((size += value.length) > 3e7) throw Error('Dosya çok büyük.'); text += d.decode(value, { stream: true }); }
    }
    return text;
  };
  return { names: Object.keys(files), text };
}
// .xlsx bir zip dosyasıdır; ilk sayfayı okur
async function readXlsx(u) {
  const z = unzip(u), open = async n => { const t = await z.text(n); return t && new DOMParser().parseFromString(t, 'application/xml'); };
  const tags = (x, t) => x ? [...x.getElementsByTagNameNS('*', t)] : [], txt = x => tags(x, 't').map(t => t.textContent).join('');
  const shared = tags(await open('xl/sharedStrings.xml'), 'si').map(txt);
  const sheet = z.names.filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => a.match(/\d+/) - b.match(/\d+/))[0];
  return tags(await open(sheet), 'row').map(r => { const out = [];
    for (const c of tags(r, 'c')) { let col = 0; for (const ch of c.getAttribute('r').replace(/\d/g, '')) col = col * 26 + ch.charCodeAt(0) - 64;
      const t = c.getAttribute('t'), val = tags(c, 'v')[0]?.textContent; if (col > 200) continue;
      out[col - 1] = t === 's' ? shared[+val] : t === 'inlineStr' ? txt(c) : val === undefined ? '' : t === 'str' || t === 'b' || t === 'e' ? val : Number(val); }
    return Array.from(out, x => x ?? ''); });
}
const COLS = { title: ['müşteri', 'müşteri adı', 'firma', 'firma adı', 'şirket', 'ad', 'ad soyad', 'isim', 'başlık'], who: ['yetkili', 'yetkili kişi', 'ilgili kişi'], tel: ['telefon', 'tel', 'gsm', 'cep', 'cep telefonu', 'telefon numarası'], mail: ['e-posta', 'eposta', 'mail', 'e-mail', 'email'],
  url: ['web sitesi', 'site', 'web', 'website', 'site adresi', 'adres', 'domain', 'alan adı'], pack: ['paket', 'hizmet', 'paket / hizmet', 'ürün'], start: ['başlangıç', 'başlangıç tarihi', 'başlama tarihi'], end: ['bitiş', 'bitiş tarihi', 'yenileme tarihi', 'son tarih'],
  fee: ['ücret', 'ücret (tl)', 'tutar', 'fiyat', 'bedel'], kur: ['para birimi', 'döviz', 'kur'], per: ['dönem', 'ödeme dönemi', 'periyot'], paid: ['ödeme durumu', 'ödeme', 'ödendi mi', 'durum'], admin: ['panel adresi', 'yönetim paneli', 'yönetim paneli adresi'], user: ['kullanıcı adı', 'panel kullanıcı adı', 'kullanıcı'], pass: ['parola', 'şifre', 'panel parolası', 'panel şifresi'], note: ['not', 'notlar', 'açıklama'] };
const low = s => String(s ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr');
function toDate(v) {
  if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : '';
  const s = String(v).trim(), m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/), iso = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s.slice(0, 10), t = Date.parse(iso + 'T00:00:00Z');
  return ISO.test(iso) && !isNaN(t) && new Date(t).toISOString().slice(0, 10) === iso ? iso : '';
}
function toNum(v) {
  if (typeof v === 'number') return v; let s = String(v).replace(/[^\d.,-]/g, '');
  if (s.includes(',')) s = s.lastIndexOf('.') > s.lastIndexOf(',') ? s.replaceAll(',', '') : s.replaceAll('.', '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replaceAll('.', '');
  return s && Number(s) >= 0 ? Number(s) : NaN;
}
const toKur = v => /usd|dolar|\$/i.test(v) ? 'USD' : /eur|avro|euro|€/i.test(v) ? 'EUR' : 'TL';
async function importCustomers() {
  const u = await fileBytes('.xlsx,.csv'); if (!u) return;
  let rows; try {
    if (u[0] === 0x50 && u[1] === 0x4b) rows = await readXlsx(u);
    else if (u[0] === 0xd0 && u[1] === 0xcf) throw Error('Bu eski bir .xls dosyası. Excel’de .xlsx olarak kaydet.');
    else { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { t = new TextDecoder('windows-1254').decode(u); } const l = t.split('\n', 1)[0]; rows = parseCsv(t, l.split(';').length > l.split(',').length ? ';' : l.includes('\t') ? '\t' : ','); }
  } catch (e) { return toast(e.message || 'Dosya okunamadı.'); }
  const hi = rows.slice(0, 10).findIndex(r => r.some(c => COLS.title.includes(low(c)))); if (hi < 0) return toast('Listede “Müşteri” başlıklı bir sütun bulunamadı. Örnek listeyi indirip ona göre düzenle.');
  const map = Object.fromEntries(Object.entries(COLS).map(([k, l]) => [k, rows[hi].findIndex(c => l.includes(low(c)))]).filter(x => x[1] >= 0));
  const have = new Set(S.data.items.filter(i => i.type === 'musteri').map(i => low(i.title))), add = []; let dup = 0; const warn = [];
  for (const r of rows.slice(hi + 1)) {
    const g = k => map[k] === undefined ? '' : r[map[k]] ?? '', title = String(g('title')).trim(); if (!title) continue;
    if (have.has(low(title))) { dup++; continue; } have.add(low(title));
    const f = {}; for (const k of ['who', 'tel', 'mail', 'url', 'pack', 'admin', 'user', 'pass']) { const v = String(g(k)).trim(); if (v) f[k] = v; }
    if (/^5\d{9}$/.test(f.tel || '')) f.tel = '0' + f.tel; // Excel baştaki sıfırı siler
    for (const k of ['url', 'admin']) if (f[k] && /^[\w-]+(\.[\w-]+)+/.test(f[k])) f[k] = 'https://' + f[k];
    for (const k of ['start', 'end']) if (g(k) !== '') { const d = toDate(g(k)); if (d) f[k] = d; else warn.push(title); }
    if (g('fee') !== '') { const n = toNum(g('fee')); if (n >= 0) f.fee = String(n); else warn.push(title); }
    f.kur = toKur(`${g('kur')} ${g('fee')}`); const per = low(g('per')); f.per = Object.keys(PERIOD).find(p => low(p) === per) || (per ? '' : 'Yıllık'); if (!f.per) { f.per = 'Yıllık'; warn.push(title); }
    f.paid = ['ödendi', 'evet', 'ödenmiş', 'alındı', 'tamam'].includes(low(g('paid'))) ? 'Ödendi' : 'Bekliyor'; f.state = 'Aktif';
    add.push({ id: crypto.randomUUID(), type: 'musteri', title, f, x: [], note: String(g('note')).trim(), at: Date.now() });
  }
  if (!add.length) return toast(dup ? 'Listedeki müşterilerin hepsi zaten kayıtlı.' : 'Listede müşteri bulunamadı.');
  const w = [...new Set(warn)], label = k => k === 'title' ? 'Müşteri' : k === 'note' ? 'Not' : T.musteri[1].find(z => z[0] === k)[1];
  if (!await ask(`${add.length} müşteri eklensin mi?`, `Okunan sütunlar: ${Object.keys(map).map(label).join(', ')}.` + (dup ? ` Zaten kayıtlı ${dup} müşteri atlanacak.` : '') + (w.length ? ` Tarih, ücret veya dönemi anlaşılamayanlar: ${w.slice(0, 5).join(', ')}${w.length > 5 ? '…' : ''}. Eklenince kontrol et.` : ''), 'Evet, ekle')) return;
  try { await commit(d => (d.items.push(...add), d.dirty += add.length, d)); go('musteri'); toast(`${add.length} müşteri eklendi.`); } catch (e) { toast(e.message); }
}
// Türkçe Excel noktalı virgül ve BOM bekler; formül gibi başlayan hücreler etkisizleştirilir
function saveCsv(name, rows) {
  const cell = v => typeof v === 'number' ? String(v).replace('.', ',') : `"${String(v ?? '').replace(/^[=+\-@\t]/, "'$&").replaceAll('"', '""')}"`;
  const u = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv' }));
  h('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
}
const sample = () => saveCsv('kasa-ornek-liste.csv', [['Müşteri', 'Yetkili', 'Telefon', 'E-posta', 'Web sitesi', 'Paket', 'Başlangıç tarihi', 'Bitiş tarihi', 'Dönem', 'Ücret', 'Para birimi', 'Ödeme durumu', 'Not'], ['Örnek Firma', 'Ad Soyad', '0555 000 00 00', 'ornek@ornek.com', 'ornek.com', 'Kurumsal site', '01.01.2027', '01.01.2028', 'Yıllık', '10.000,00', 'TL', 'Bekliyor', '']]);

const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const monthSum = (l, p, k) => l.filter(q => q.d.startsWith(p) && (q.c || 'TL') === k).reduce((a, q) => a + q.n, 0);
// rows: [ay adı, [gelir, gider?]]; dokununca veya üstüne gelince tutar altta yazar
function chart(rows, k, idle) {
  const max = Math.max(1, ...rows.flatMap(r => r[1])), say = h('p', { className: 'say', 'aria-live': 'polite' }, idle), text = v => `${tl(v[0], k)} gelir${v.length > 1 ? `, ${tl(v[1], k)} gider` : ''}`;
  const bar = (v, c) => { const b = h('i', { className: c }); b.style.height = v ? Math.max(2, 100 * v / max) + '%' : '0'; return b; };
  const el = h('div', { className: 'chart' }, rows.map(([t, v]) => h('button', { type: 'button', 'aria-label': `${t}: ${text(v)}`, ...Object.fromEntries(['onpointerenter', 'onfocus', 'onclick'].map(ev => [ev, () => { say.textContent = `${t}: ${text(v)}`; }])), onpointerleave: () => { say.textContent = idle; } },
    h('span', {}, v.map((x, n) => bar(x, n ? 'gid' : 'gel'))), h('small', {}, rows.length > 6 ? t.slice(0, 1) : t.slice(0, 3)))));
  el.style.gridTemplateColumns = `repeat(${rows.length},minmax(0,1fr))`; return [el, say];
}
function report() {
  const all = S.data.items.filter(i => i.type === 'musteri'), pays = all.flatMap(i => (i.pay || []).map(q => ({ ...q, who: i.title }))), outs = all.flatMap(i => (i.out || []).map(q => ({ ...q, who: i.title })));
  const now = today().slice(0, 4), years = [...new Set([now, ...[...pays, ...outs].map(q => q.d.slice(0, 4))])].sort().reverse(), y = S.repY = years.includes(S.repY) ? S.repY : now;
  const kurs = KUR.filter(k => [...pays, ...outs].some(q => q.d.startsWith(y) && (q.c || 'TL') === k)), k = S.repK = kurs.includes(S.repK) ? S.repK : kurs[0] || 'TL';
  const m = AY.map((_, n) => { const p = `${y}-${String(n + 1).padStart(2, '0')}`; return [monthSum(pays, p, k), monthSum(outs, p, k)]; });
  const tot = [0, 1].map(j => m.reduce((a, r) => a + r[j], 0));
  const pick = (label, opts, v, set) => h('label', {}, label, h('select', { onchange: e => { set(e.target.value); report(); } }, opts.map(o => h('option', { value: o, selected: o === v }, o))));
  const best = Math.max(...m.map(z => z[0])), [plot, say] = chart(m.map((v, n) => [AY[n], v]), k, `En yüksek ay: ${tot[0] ? `${AY[m.findIndex(z => z[0] === best)]}, ${tl(best, k)}` : 'henüz ödeme yok'}`);
  pane(true, 'Rapor', null, h('div', { className: 'filters' }, pick('Yıl', years, y, v => S.repY = v), kurs.length > 1 && pick('Para birimi', kurs, k, v => S.repK = v)),
    h('section', {}, h('div', { className: 'fee' }, h('b', {}, tl(tot[0] - tot[1], k)), h('span', { className: 'mut' }, `${y} net kazanç`)), h('p', { className: 'key2' }, h('span', { className: 'gel' }), `Gelir ${tl(tot[0], k)}`, h('span', { className: 'gid' }), `Gider ${tl(tot[1], k)}`), plot, say),
    h('section', {}, h('table', {}, h('thead', {}, h('tr', {}, ['Ay', 'Gelir', 'Gider', 'Net'].map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, m.map((r, n) => h('tr', {}, h('th', { scope: 'row' }, AY[n]), [r[0], r[1], r[0] - r[1]].map(v => h('td', {}, v ? tl(v, '') : '–'))))))),
    h('section', {}, h('h3', {}, 'Excel’e aktar'), h('p', { className: 'mut' }, 'Bu dosyalarda şifre yoktur, ama müşteri bilgileri açık yazılır. İşin bitince sil.'), h('div', { className: 'row' },
      btn('Ödeme ve giderler', () => saveCsv(`kasa-hareketler-${y}.csv`, [['Tarih', 'Tür', 'Müşteri', 'Açıklama', 'Tutar', 'Para birimi'], ...[...pays.map(q => [q.d, 'Gelir', q.who, 'Ödeme', q.n, q.c || 'TL']), ...outs.map(q => [q.d, 'Gider', q.who, q.t, q.n, q.c || 'TL'])].filter(r => r[0].startsWith(y)).sort((a, b) => a[0].localeCompare(b[0])).map(r => [trDate(r[0]), ...r.slice(1)])]), 'main'),
      btn('Müşteri listesi', () => saveCsv('kasa-musteriler.csv', [['Müşteri', 'Yetkili', 'Telefon', 'E-posta', 'Web sitesi', 'Paket', 'Başlangıç tarihi', 'Bitiş tarihi', 'Dönem', 'Ücret', 'Para birimi', 'Ödeme durumu', 'Kalan borç', 'Müşteri durumu'], ...all.map(i => [i.title, i.f.who, i.f.tel, i.f.mail, i.f.url, i.f.pack, trDate(i.f.start || ''), trDate(i.f.end || ''), i.f.per, Number(i.f.fee) || 0, kurOf(i), i.f.paid, owed(i), i.f.state])])))));
}

// Takvim aboneliği: sunucuya yalnızca bitiş günleri gider, isim gitmez
const calDays = () => [...new Set(S.data.items.filter(i => endOf(i) && !isOld(i) && days(endOf(i)) >= -1).map(i => endOf(i)))].sort();
let calSent = null;
async function syncCal() {
  const t = S.data.sync?.cal; if (!t) return; const g = calDays(), s = t + g.join(); if (s === calSent) return;
  await api('takvim', S.data.sync.code, { takvim: t, gunler: g }); calSent = s;
}
async function calOn() {
  if (!S.data.sync) return toast('Önce yukarıdan eşitlemeyi başlat.');
  const cal = cleanRec(newRecovery());
  try { await api('takvim', S.data.sync.code, { takvim: cal, gunler: calDays() }); await commit(d => (d.sync = { ...d.sync, cal }, d)); settings(); toast('Hazır. Şimdi takvimine ekle.'); } catch (e) { toast(e.message); }
}
async function calOff() {
  if (!await ask('Otomatik hatırlatma kapatılsın mı?', 'Takvim bağlantısı çalışmaz olur.', 'Evet, kapat', true)) return;
  try { await api('takvim', S.data.sync.code, { takvim: null }); await commit(d => { delete d.sync.cal; return d; }); settings(); toast('Kapatıldı.'); } catch (e) { toast(e.message); }
}
function calCard() {
  if (!web) return null; const t = S.data.sync?.cal;
  if (!t) return h('section', {}, h('h3', {}, 'Otomatik hatırlatma'), h('p', { className: 'mut' }, 'Takvimine bir kez eklersin, sonra her üyelik için bitişten 7 gün önce ve bitiş günü kendiliğinden görünür. Müşteri adı yazılmaz.' + (S.data.sync ? '' : ' Önce eşitlemeyi başlat.')), h('div', { className: 'row' }, btn('Hatırlatmayı aç', calOn, S.data.sync ? 'main' : '')));
  const u = `${new URL('api.php', location.href).href}?takvim=${t}`, cast = u.replace(/^https?/, 'webcal');
  return h('section', {}, h('h3', {}, 'Otomatik hatırlatma açık'), h('p', { className: 'mut' }, 'Takvimin yeni tarihleri kendi çeker, bu bir gün sürebilir. Google Takvim’e bilgisayardan ekle ve o takvimin ayarlarından bildirimi aç.'),
    h('div', { className: 'row' }, btn('Google Takvim’e ekle', () => window.open(`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(cast)}`, '_blank', 'noopener,noreferrer'), 'main'), btn('iPhone takvimine ekle', () => { location.href = cast; }), btn('Bağlantıyı kopyala', () => copy(u)), btn('Kapat', calOff, 'bad')));
}
