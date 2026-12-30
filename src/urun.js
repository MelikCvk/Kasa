// --- Ürünler: bir kez tanımlanır, müşteride dokunarak seçilir, müşteri listesi ürüne göre süzülür ---
// Müşteride ürün adları virgülle durur ("QR menü, Web sitesi"); ürün silinse de müşterideki ad kalır
const packsOf = i => [...new Map(String(i.f?.pack || '').split(',').map(s => s.trim()).filter(Boolean).map(s => [low(s), s])).values()];
const products = () => S.data.items.filter(i => i.type === 'urun').sort((a, b) => a.title.localeCompare(b.title, 'tr'));
const hasPack = (i, name) => packsOf(i).some(s => low(s) === low(name));
const buyers = name => S.data.items.filter(i => i.type === 'musteri' && hasPack(i, name));
function packNames(extra = []) { // tanımlı ürünler + müşterilerde elle yazılmış olanlar
  const m = new Map(); for (const s of [...products().map(p => p.title), ...S.data.items.filter(i => i.type === 'musteri').flatMap(packsOf), ...extra]) if (!m.has(low(s))) m.set(low(s), s);
  return [...m.values()].sort((a, b) => a.localeCompare(b, 'tr'));
}
function checkProduct(title, id) {
  if (title.includes(',')) throw Error('Ürün adında virgül kullanma.');
  if (products().some(p => p.id !== id && low(p.title) === low(title))) throw Error('Bu isimde bir ürün zaten var.');
}
// Ürünün adı değişince müşterilerdeki ad da değişir
const renamePack = (d, from, to) => { if (from !== to) for (const i of d.items) if (i.type === 'musteri' && hasPack(i, from)) { i.f.pack = packsOf(i).map(s => low(s) === low(from) ? to : s).join(', '); i.at = Date.now(); } };
function newProduct(done) {
  const t = h('input', { autocomplete: 'off', placeholder: 'QR menü, web sitesi…' }), n = money(), k = h('select', {}, KUR.map(o => h('option', { value: o }, o))), p = h('select', {}, Object.keys(PERIOD).map(o => h('option', { value: o, selected: o === 'Yıllık' }, o)));
  askForm('Yeni ürün', [h('label', {}, 'Ürün adı', t), h('label', {}, 'Standart ücret (istersen)', n), h('label', {}, 'Ücretin para birimi', k), h('label', {}, 'Ne sıklıkla ödenir', p)], 'Ürünü kaydet', async () => {
    const title = t.value.trim(); if (!title) throw Error('Ürün adı yaz.'); checkProduct(title); const fee = n.value === '' ? '' : String(amount(n));
    await commit(d => (d.items.push({ id: crypto.randomUUID(), type: 'urun', title, f: { ...(fee && { fee }), kur: k.value, per: p.value }, x: [], note: '', at: Date.now() }), d.dirty++, d)); drawNav(); done(title); toast('Ürün kaydedildi.');
  });
}
// Müşteri formundaki seçim. Ücret elle yazılmadıysa seçilen ürünlerin toplamı yazılır.
function packField(vals, redraw, auto) {
  const box = h('div', { className: 'packs', role: 'group', 'aria-label': 'Paket / hizmet' }), free = k => !vals[k] || vals[k] === auto[k];
  const set = list => {
    vals.pack = list.join(', '); const l = products().filter(p => list.some(s => low(s) === low(p.title))), main = l.find(p => Number(p.f.fee) > 0) || l[0], k = main && kurOf(main), same = l.filter(p => kurOf(p) === k);
    if (free('fee') && Number(main?.f.fee) > 0) vals.kur = k;
    for (const f of ['fee', 'cdom', 'chost']) if (free(f)) { const n = r2(same.reduce((a, p) => a + (Number(p.f[f]) || 0), 0)); vals[f] = auto[f] = n ? String(n) : ''; }
    const per = (l.find(p => PERIOD[p.f.per]) || l[0])?.f.per; if (per && free('per')) vals.per = auto.per = per;
    dirty = true; redraw();
  };
  const on = packsOf({ f: vals });
  box.append(...packNames(on).map(s => { const y = on.some(z => low(z) === low(s)), b = h('button', { type: 'button', onclick: () => { set(y ? on.filter(z => low(z) !== low(s)) : [...on, s]); [...document.querySelectorAll('.packs button')].find(z => z.textContent === s)?.focus(); } }, y && icon('check'), s); b.setAttribute('aria-pressed', y); return b; }),
    tbtn('Yeni ürün', 'plus', () => newProduct(s => set([...on, s])), 'new'));
  return h('div', { className: 'lbl' }, h('span', {}, 'Paket / hizmet'), box);
}
// Müşteri listesinin üstündeki ürün süzgeci
function packFilter() {
  const all = S.data.items.filter(i => i.type === 'musteri'), names = S.cat === 'musteri' ? packNames().filter(s => all.some(i => hasPack(i, s))) : [];
  if (S.pack && S.pack !== '-' && !names.some(s => low(s) === low(S.pack))) S.pack = null;
  const none = all.filter(i => !packsOf(i).length).length, b = (v, t, c) => { const e = h('button', { type: 'button', onclick: () => { S.pack = v; drawList(); packEl.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); } }, t, ' ', h('i', {}, c)); e.setAttribute('aria-pressed', (S.pack || null) === v); return e; };
  const at = packEl.scrollLeft; packEl.hidden = !names.length; if (!names.length) return packEl.replaceChildren();
  packEl.replaceChildren(b(null, 'Tüm ürünler', all.length), ...names.map(s => b(s, s, buyers(s).length)), ...(none ? [b('-', 'Ürünü yok', none)] : [])); packEl.scrollLeft = at;
}
const inPack = i => S.cat !== 'musteri' || !S.pack || (S.pack === '-' ? !packsOf(i).length : hasPack(i, S.pack));
const packSum = l => { const o = sums(l.map(i => [owed(i), kurOf(i)])), any = Object.values(o).some(Boolean); return h('p', { className: 'mut packsum' }, `${l.length} müşteri${any ? `, bekleyen ${money2(o)}` : ', bekleyen ödeme yok'}`); };
function productPage(i) {
  const l = buyers(i.title).sort((a, b) => a.title.localeCompare(b.title, 'tr'));
  return h('section', { className: 'rows' }, h('h3', {}, `Bu ürünü alan müşteriler (${l.length})`), l.length ? packSum(l) : h('p', { className: 'mut' }, 'Müşteri eklerken veya düzenlerken bu ürünü seç.'), l.map(c => row(c, sub(c), pill(c), i.id)),
    h('div', { className: 'pad' }, tbtn('Bu ürünle müşteri ekle', 'user-plus', () => edit(null, 'musteri', '', { pack: i.title }), 'soft')));
}
// cevikpos.com'da herkese açık yazan ürün ve hizmetler. Fiyatlar sitede olmadığı için burada da yok.
const HAZIR = [['Ürünler', 'Yıllık', ['İadeGo', 'QR Menü', 'Online Davetiye', 'Rendy', 'FirmaRadar', 'ÇevikPOS']],
  ['Web hizmetleri', 'Tek seferlik', ['Kurumsal web sitesi', 'E-ticaret sitesi', 'Tanıtım sitesi', 'Özel yazılım', 'Stok takip programı', 'Mobil uygulama']], ['Yıllık hizmetler', 'Yıllık', ['Alan adı ve hosting', 'Bakım ve destek']]];
const readyLeft = () => { const have = new Set(products().map(p => low(p.title))); return HAZIR.map(([t, per, l]) => [t, per, l.filter(s => !have.has(low(s)))]).filter(g => g[2].length); };
function addReady() {
  const rows = [], groups = readyLeft().map(([t, per, l]) => [h('h3', {}, t), l.map(s => {
    const c = h('input', { type: 'checkbox', checked: s !== 'ÇevikPOS' }), n = money(); n.placeholder = 'Ücret (TL)'; n.setAttribute('aria-label', `${s} ücreti`); n.addEventListener('input', () => { if (n.value) c.checked = true; });
    rows.push([s, per, c, n]); return h('div', { className: 'pickrow' }, h('label', {}, c, h('span', {}, s)), n); })]);
  askForm('Hazır ürünlerim', [h('p', { className: 'mut' }, 'Satmadığının işaretini kaldır. Ücreti boş bırakıp sonra da yazabilirsin.'), ...groups.flat(2)], 'İşaretlileri ekle', async () => {
    const add = rows.filter(r => r[2].checked).map(([title, per, , n]) => ({ id: crypto.randomUUID(), type: 'urun', title, f: { ...(n.value !== '' && { fee: String(amount(n)) }), kur: 'TL', per }, x: [], note: '', at: Date.now() }));
    if (!add.length) throw Error('En az bir ürün işaretle.');
    await commit(d => (d.items.push(...add), d.dirty += add.length, d)); S.sel = null; go('urun'); toast(`${add.length} ürün eklendi.`);
  });
}
