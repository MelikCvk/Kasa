// --- Panel: açılış ekranı, tek iş listesi, tür seçici, ayar grupları, uygulama (PWA) kısayolları ---
const WIDE = ['takip', 'rapor', 'ayar', 'denetim', 'cop']; // bilgisayarda liste sütunu olmadan tam genişlik
// Her müşteri listede bir kez görünür: önce süresi geçen, sonra yaklaşan, sonra yalnızca ödemesi bekleyen
const jobs = (u = due()) => [...new Set([...u.over, ...u.soon, ...u.unpaid])];
function waOpen(i) {
  const n = waNumber(i.f.tel || ''), t = waText(i); if (!n) return toast('Önce müşteriye geçerli bir telefon numarası ekle.');
  window.open(`https://wa.me/${n}` + (t ? `?text=${encodeURIComponent(t)}` : ''), '_blank', 'noopener,noreferrer');
}
function jobRow(i) {
  const o = owed(i), n = endOf(i) ? days(endOf(i)) : null, late = n !== null && n < 0;
  const t = h('span', {}, n !== null && n <= 30 ? h('span', { className: late ? 'late' : n <= 7 ? 'near' : '' }, left(i)) : o > 0 ? 'Ödeme bekliyor' : '', i.f.pack || i.f.per ? `, ${i.f.pack || i.f.per}` : '');
  return h('div', { className: 'job' }, row(i, t, o > 0 && h('b', { className: 'sum' }, tl(o, kurOf(i)))),
    i.type === 'musteri' && (o > 0 || i.f.tel || nextEnd(i)) && h('div', { className: 'acts' },
      o > 0 && h('button', { type: 'button', className: 'soft', 'aria-label': `Ödeme alındı: ${i.title}`, onclick: async () => {
        if (await ask('Ödeme alındı mı?', `${i.title}: ${tl(o, kurOf(i))} ödendi olarak işlenecek.`, 'Evet, alındı')) patch(i.id, x => takePay(x, owed(x)), 'Ödeme işlendi.', true);
      } }, icon('check'), 'Ödendi'),
      !o && nextEnd(i) && h('button', { type: 'button', className: 'soft', 'aria-label': `Süreyi uzat: ${i.title}`, onclick: async () => {
        if (await ask('Süre uzatılsın mı?', `${i.title}: yeni bitiş ${trDate(nextEnd(i))}. Yeni dönemin ödemesi beklemeye geçer.`, 'Evet, uzat')) extend(i, true);
      } }, icon('refresh-cw'), 'Uzat'),
      i.f.tel && h('button', { type: 'button', className: 'soft', 'aria-label': `WhatsApp: ${i.title}`, onclick: () => waOpen(i) }, icon('message-circle'), 'WhatsApp')));
}
function track() {
  const u = due(), all = jobs(u), y = today().slice(0, 4), cust = S.data.items.filter(i => i.type === 'musteri'), got = inYear(cust.flatMap(i => i.pay || []), y), spent = inYear(cust.flatMap(i => i.out || []), y);
  const active = cust.filter(i => !isOld(i)).length, shown = S.allJobs ? all : all.slice(0, 6);
  const stat = (v, t) => h('p', {}, h('b', {}, v), t), tile = (label, text, ic, f) => h('button', { type: 'button', 'aria-label': label, onclick: f }, icon(ic), text);
  const months = [...Array(6)].map((_, n) => addMonths(today().slice(0, 8) + '01', n - 5)), pays = cust.flatMap(i => i.pay || []);
  const k = KUR.find(c => pays.some(q => (q.c || 'TL') === c && q.d >= months[0])), [plot, say] = k ? chart(months.map(d => [AY[+d.slice(5, 7) - 1], [monthSum(pays, d.slice(0, 7), k)]]), k, 'Bir aya dokun, tutarı gör.') : [];
  pane(false, 'Panel', null, h('div', { className: 'board' },
    h('div', { className: 'hero' }, h('div', {}, h('span', {}, 'Bekleyen ödeme'), h('strong', {}, money2(sums(u.unpaid.map(i => [owed(i), kurOf(i)]))))),
      h('div', { className: 'stats' }, stat(money2(sums(got)), `${y} yılında alınan`), spent.length > 0 && stat(money2(net2(got, spent)), 'gider sonrası net'), stat(active, 'aktif müşteri'))),
    tipEl,
    h('div', { className: 'quick' }, tile('Müşteri ekle', 'Müşteri', 'user-plus', () => edit(null, 'musteri')), tile('Şifre ekle', 'Şifre', 'key-round', () => edit(null, 'giris')), tile('Kayıtlarda ara', 'Ara', 'search', findAny), tile('Aylık rapor', 'Rapor', 'chart-column', () => go('rapor'))),
    h('div', { className: 'todo' }, all.length ? h('section', { className: 'rows' }, h('h3', {}, `Yapılacaklar (${all.length})`), shown.map(jobRow), all.length > shown.length && h('div', { className: 'pad' }, btn(`Tümünü göster (${all.length})`, () => { S.allJobs = true; track(); }, 'soft')))
      : h('section', { className: 'empty' }, icon(active ? 'check' : 'users'), h('b', {}, active ? 'Bekleyen iş yok' : 'Henüz müşteri yok'), h('p', {}, active ? '30 gün içinde biten üyelik veya bekleyen ödeme görünmüyor.' : 'Müşteri ekle, bitiş tarihini ve ödemesini buradan izle.'))),
    !products().length && h('section', { className: 'half' }, h('h3', {}, 'Ürünlerini ekle'), h('p', { className: 'mut' }, 'QR Menü, Rendy, web sitesi… Müşteride seçer, listede ona göre süzersin.'), tbtn('Hazır listeden ekle', 'package', addReady, 'soft')),
    plot && h('section', { className: 'half' }, h('h3', {}, `Son 6 ayda alınan${k === 'TL' ? '' : ` (${k})`}`), plot, say)));
  navigator.setAppBadge?.(all.length).catch(() => {}); // yalnızca sayı, isim yok
}
function findAny() { S.sel = null; go('hepsi'); const q = appEl.querySelector('.find input'); q.focus(); q.select(); }
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S && appEl?.isConnected && !dirty && !document.querySelector('dialog')) { e.preventDefault(); findAny(); } });

function newItem() { // bir bölümdeysek doğrudan o tür, değilsek önce ne ekleneceğini sor
  if (T[S.cat]) return edit(null);
  const d = h('dialog', { className: 'pick', 'aria-label': 'Ne eklemek istiyorsun?', onclose: () => d.remove() }, h('h2', {}, 'Ne eklemek istiyorsun?'),
    h('div', { className: 'types' }, Object.entries(T).map(([k, t]) => h('button', { type: 'button', className: ['musteri', 'urun'].includes(k) ? 'first' : '', onclick: () => { d.close(); edit(null, k); } }, h('span', { className: 'face' }, icon(IC[k])), t[0]))), btn('Vazgeç', () => d.close(), 'wide'));
  d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal();
}
// Ayar grubu: başlıkta durum yazar, açık kalan grup yeniden çizimde açık kalır
function group(id, ic, title, state, ...kids) {
  const open = S.open ||= new Set(), d = h('details', { className: 'set', open: open.has(id), ontoggle: () => d.open ? open.add(id) : open.delete(id) },
    h('summary', {}, h('span', { className: 'face' }, icon(ic)), h('span', { className: 'txt' }, h('b', {}, title), h('small', {}, state)), icon('chevron-right')), ...kids.flat().filter(Boolean));
  return d;
}
const openSet = id => { (S.open ||= new Set()).add(id); S.sel = null; go('ayar'); };

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function installCard() {
  if (!web || installed() || !(installer || isIOS)) return null;
  return group('kur', 'download', 'Uygulamayı kur', 'Kendi penceresinde, internetsiz de açılır', h('section', {}, h('p', { className: 'mut' }, isIOS ? 'Safari’de Paylaş düğmesine dokun, Ana Ekrana Ekle’yi seç. Ana ekrandaki Kasa ayrı bir kasadır, kayıtların için eşitlemeyi kullan.' : 'Kasa, telefonunda veya bilgisayarında ayrı bir uygulama gibi açılır.'), !isIOS && h('div', { className: 'row' }, btn('Kur', () => installer?.prompt(), 'main'))));
}
// Simgeye basılı tutunca çıkan kısayollar: index.html#musteri, #giris, #rapor
function shortcut() {
  const id = location.hash.slice(1); if (!id) return; history.replaceState(null, '', location.pathname + location.search);
  if (id === 'rapor') go('rapor'); else if (T[id]) edit(null, id);
}
addEventListener('hashchange', () => { if (S && appEl?.isConnected && !dirty) shortcut(); });
let fresh = false;
if (web && navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { fresh = true; if (S && appEl?.isConnected && !dirty) drawNav(); });
