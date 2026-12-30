const LS = 'kasa.v1';
const PERIOD = { 'Aylık': 1, '3 aylık': 3, '6 aylık': 6, 'Yıllık': 12, 'Tek seferlik': 0 };
const T = {
  musteri: ['Müşteri', [['who','Yetkili kişi'],['tel','Telefon'],['mail','E-posta'],['url','Web sitesi','url'],['pack','Paket / hizmet','pack'],['start','Başlangıç tarihi','date'],['end','Bitiş tarihi','date'],['per','Ödeme dönemi',Object.keys(PERIOD)],['fee','Ücret','num'],['kur','Para birimi',['TL','USD','EUR']],['paid','Ödeme durumu',['Bekliyor','Ödendi']],['state','Müşteri durumu',['Aktif','Artık müşterim değil']],['cdom','Domain parası','num'],['chost','Sunucu parası','num'],['cother','Diğer masraf','num'],['admin','Yönetim paneli adresi','url'],['user','Panel kullanıcı adı'],['pass','Panel parolası','pw'],['host','Hosting / FTP bilgileri','area']]],
  urun: ['Ürün', [['fee','Ücret','num'],['kur','Para birimi',['TL','USD','EUR']],['per','Ödeme dönemi',Object.keys(PERIOD)],['cdom','Domain parası','num'],['chost','Sunucu parası','num']]],
  giris: ['Giriş / Site', [['url','Adres','url'],['user','Kullanıcı adı'],['pass','Parola','pw'],['codes','2FA kurtarma kodları','area']]],
  eposta: ['E-posta', [['user','E-posta adresi'],['pass','Parola','pw'],['app','Uygulama parolası','pw'],['rec','Kurtarma e-postası / telefon'],['imap','IMAP / SMTP sunucusu'],['codes','2FA kurtarma kodları','area']]],
  sosyal: ['Sosyal medya', [['url','Profil adresi','url'],['user','Kullanıcı adı'],['mail','Bağlı e-posta / telefon'],['pass','Parola','pw'],['codes','2FA kurtarma kodları','area']]],
  google: ['Google', [['user','Hesap'],['pass','Parola','pw'],['proj','Proje kimliği'],['cid','OAuth istemci kimliği'],['cs','OAuth istemci sırrı','pw'],['key','API anahtarı','pw'],['json','Servis hesabı JSON','area'],['codes','Yedek kodlar','area']]],
  api: ['API anahtarı', [['url','Panel adresi','url'],['id','Anahtar kimliği'],['key','API anahtarı','pw'],['sec','Gizli anahtar','pw'],['env','Ortam (test / canlı)'],['exp','Bitiş tarihi','date']]],
  sunucu: ['Sunucu / SSH', [['host','IP / alan adı'],['port','Port'],['user','Kullanıcı'],['pass','Parola','pw'],['ssh','SSH özel anahtarı','area'],['phrase','Anahtar parolası','pw'],['url','Yönetim paneli','url']]],
  db: ['Veritabanı', [['host','Sunucu'],['port','Port'],['name','Veritabanı adı'],['user','Kullanıcı'],['pass','Parola','pw'],['uri','Bağlantı adresi','pw']]],
  hosting: ['Domain / Hosting', [['dom','Alan adı'],['url','Panel adresi','url'],['user','Kullanıcı'],['pass','Parola','pw'],['ftp','FTP bilgileri','area'],['exp','Yenileme tarihi','date']]],
  kart: ['Kredi kartı', [['bank','Banka'],['holder','Kart sahibi'],['no','Kart numarası','pw'],['exp','Son kullanma (AA/YY)'],['cvv','CVV','pw'],['pin','PIN','pw']]],
  banka: ['Banka hesabı', [['bank','Banka'],['iban','IBAN'],['no','Müşteri numarası'],['pass','İnternet şifresi','pw'],['url','Adres','url']]],
  kripto: ['Kripto cüzdan', [['net','Cüzdan / ağ'],['addr','Adres'],['pass','Parola','pw'],['seed','Kurtarma kelimeleri','area']]],
  wifi: ['Wi-Fi / Modem', [['ssid','Ağ adı'],['pass','Wi-Fi parolası','pw'],['url','Modem arayüzü','url'],['user','Modem kullanıcısı'],['admin','Modem parolası','pw']]],
  lisans: ['Yazılım lisansı', [['prod','Ürün'],['key','Lisans anahtarı','pw'],['mail','Kayıtlı e-posta'],['exp','Bitiş tarihi','date']]],
  kimlik: ['Kimlik / Resmî', [['name','Ad soyad'],['no','Belge / TC no','pw'],['serial','Seri no','pw'],['exp','Geçerlilik'],['pass','e-Devlet / kurum şifresi','pw']]],
  not: ['Güvenli not', [['text','Not','area']]],
};
let S = null; // { vault, dek, data, cat, sel }
let last = Date.now(), clipDirty = false, clipTimer, busy = Promise.resolve();
const root = document.getElementById('root'), toastEl = document.getElementById('toast');

function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e) e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(x => x != null && x !== false));
  if (tag === 'label' && typeof kids[0] === 'string') e.querySelector('input,select,textarea')?.setAttribute('aria-label', kids[0]);
  return e;
}
const btn = (t, f, c = '') => h('button', { type: 'button', className: c, onclick: f }, t);
let tt; function toast(m) { toastEl.textContent = m; toastEl.hidden = false; clearTimeout(tt); tt = setTimeout(() => toastEl.hidden = true, 4000); }
const IC = { musteri: 'users', urun: 'package', giris: 'globe', eposta: 'mail', sosyal: 'share-2', google: 'cloud', api: 'key-round', sunucu: 'server', db: 'database', hosting: 'link', kart: 'credit-card', banka: 'landmark', kripto: 'wallet', wifi: 'wifi', lisans: 'badge-check', kimlik: 'id-card', not: 'sticky-note', hepsi: 'vault', takip: 'layout-dashboard', rapor: 'chart-column', ayar: 'settings', denetim: 'shield-check', cop: 'trash-2' };
function svg(tag, attrs, ...kids) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; }
const icon = n => svg('svg', { viewBox: '0 0 24 24', class: 'ic', 'aria-hidden': 'true' }, ...ICONS[n].map(([t, a]) => svg(t, a)));
const ibtn = (label, ic, f, c = '') => h('button', { type: 'button', className: 'ib ' + c, 'aria-label': label, title: label, onclick: f }, icon(ic));
const tbtn = (t, ic, f, c = '') => h('button', { type: 'button', className: c, onclick: f }, icon(ic), t);
const mark = () => svg('svg', { viewBox: '0 0 100 100', class: 'mark', 'aria-hidden': 'true' },
  svg('circle', { cx: 50, cy: 50, r: 46, class: 'm1' }), ...Array.from({ length: 24 }, (_, n) => svg('path', { d: n % 6 ? 'M50 9v5' : 'M50 9v9', class: 'm2', transform: `rotate(${n * 15} 50 50)` })),
  svg('circle', { cx: 50, cy: 50, r: 24, class: 'm3' }), ...[0, 120, 240].map(r => svg('path', { d: 'M50 50V20', class: 'm4', transform: `rotate(${r} 50 50)` })), svg('circle', { cx: 50, cy: 50, r: 7, class: 'm5' }));
function ask(title, text, yes, bad) { // tarayıcının kendi onay kutusu yerine
  return new Promise(res => {
    const d = h('dialog', { 'aria-label': title, onclose: () => { d.remove(); res(d.returnValue === 'y'); } }, h('h2', {}, title), h('p', {}, text),
      h('div', { className: 'row' }, btn('Vazgeç', () => d.close('')), btn(yes, () => d.close('y'), bad ? 'main bad' : 'main')));
    document.body.append(d); d.showModal();
  });
}
function askForm(title, inputs, yes, submit) { // submit hata fırlatırsa pencere açık kalır
  const d = h('dialog', { 'aria-label': title, onclose: () => d.remove() }), f = form(inputs, yes, async () => { await submit(); d.close(); });
  d.append(h('h2', {}, title), f, btn('Vazgeç', () => d.close(), 'wide')); document.body.append(d); d.showModal();
}
const secretIn = (props = {}) => h('input', { type: 'password', autocomplete: 'off', spellcheck: false, ...props });
function eye(set) {
  let on = false; const b = ibtn('Göster', 'eye', () => b.flip(!on));
  b.flip = v => { on = v; set(on); b.replaceChildren(icon(on ? 'eye-off' : 'eye')); b.ariaLabel = b.title = on ? 'Gizle' : 'Göster'; }; return b;
}
function withShow(i) {
  const b = eye(on => { i.type = on ? 'text' : 'password'; }), w = h('div', { className: 'in' }, i, b); w.eye = b; return w;
}

// --- Tarih ve ücret ---
const ISO = /^\d{4}-\d\d-\d\d$/, today = () => new Date().toLocaleDateString('sv-SE');
const days = d => Math.round((Date.parse(d) - Date.parse(today())) / 864e5);
const trDate = d => ISO.test(d) ? d.split('-').reverse().join('.') : d;
const tl = (n, k = 'TL') => (Number(n || 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' ' + k).trim();
function addMonths(d, n) { // 31 Ocak + 1 ay = 28/29 Şubat
  const [y, m, g] = d.split('-').map(Number), lastDay = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(g, lastDay))).toISOString().slice(0, 10);
}
const endOf = i => { const d = i.f.end || i.f.exp; return d && ISO.test(d) && ['musteri', 'api', 'hosting', 'lisans'].includes(i.type) ? d : null; };
const left = i => { const n = days(endOf(i)); return n < 0 ? `${-n} gün önce bitti` : n === 0 ? 'bugün bitiyor' : `${n} gün kaldı`; };
const left30 = t => Date.now() - t < 30 * 864e5; // çöp kutusu süresi
const isOld = i => i.type === 'musteri' && i.f.state === 'Artık müşterim değil';
// Borç: önceki dönemlerden devreden (debt) + bu dönemin ücreti - bu dönemde alınan ödemeler
const cur = i => i.f.end || '', r2 = n => Math.round(100 * n) / 100;
const rawOwed = i => Math.max(0, r2((i.debt || 0) + (Number(i.f.fee) || 0) - (i.pay || []).filter(q => q.p === cur(i) && (q.c || 'TL') === kurOf(i)).reduce((a, q) => a + q.n - (q.b || 0), 0)));
const owed = i => i.type !== 'musteri' || i.f.paid === 'Ödendi' ? 0 : rawOwed(i);
function takePay(x, n) {
  (x.pay ||= []).push({ id: crypto.randomUUID(), d: today(), n, p: cur(x), c: kurOf(x) }); if (!owed(x)) x.f.paid = 'Ödendi';
}
function dropPay(x, q) { // eski dönemin ödemesi silinirse tutarı borca döner
  x.pay = x.pay.filter(z => z !== q); if (q.id) (x.rm ||= []).push(q.id);
  if (q.p !== undefined && q.p !== cur(x)) x.debt = r2((x.debt || 0) + q.n); else if (q.b) x.debt = r2((x.debt || 0) + q.b);
  x.f.paid = 'Bekliyor';
}
function due() {
  const e = S.data.items.filter(i => endOf(i) && !isOld(i)).sort((a, b) => endOf(a).localeCompare(endOf(b)));
  return { over: e.filter(i => days(endOf(i)) < 0), soon: e.filter(i => { const n = days(endOf(i)); return n >= 0 && n <= 30; }),
    unpaid: S.data.items.filter(i => i.type === 'musteri' && !isOld(i) && owed(i) > 0) };
}

// --- Kaydetme ve kilit ---
// Kasa IndexedDB'de durur. Yazma yalnızca depodaki sürüm bizim bildiğimiz sürümse yapılır;
// böylece başka sekme ya da geçici boş görünen depo yüzünden var olan kasa ezilmez.
let known = null; // depoda olduğunu bildiğimiz sürümün IV'si
const verOf = v => v?.data?.iv ?? null;
const openDb = () => new Promise((ok, no) => {
  const q = indexedDB.open('kasa', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('kasa'); q.onsuccess = () => ok(q.result);
  q.onerror = q.onblocked = () => no(Error('Tarayıcı depolaması açılamadı.'));
});
const legacy = () => { const t = localStorage.getItem(LS); return t ? JSON.parse(t) : null; };
async function store(vault) {
  const db = await openDb();
  try {
    await new Promise((ok, no) => {
      const t = db.transaction('kasa', 'readwrite', { durability: 'strict' }), o = t.objectStore('kasa'), g = o.get('vault');
      let clash = false;
      g.onsuccess = () => {
        const cur = g.result ?? (known === null ? legacy() : null);
        if (cur && verOf(cur) !== known || !cur && known !== null) { clash = true; t.abort(); } else o.put(vault, 'vault');
      };
      t.oncomplete = ok;
      t.onabort = () => no(Error(clash ? 'Kaydedilmedi: kasa başka bir sekmede değişti. Yazdığını kopyala, sayfayı yenile ve tekrar dene.' : 'Kaydedilemedi: tarayıcı depolaması dolu veya kapalı.'));
    });
    known = verOf(vault);
  } finally { db.close(); }
}
async function readDb() {
  const db = await openDb();
  try { return await new Promise((ok, no) => { const g = db.transaction('kasa').objectStore('kasa').get('vault'); g.onsuccess = () => ok(g.result ?? null); g.onerror = () => no(Error('Kasa okunamadı.')); }); }
  finally { db.close(); }
}
async function load() {
  let v = await readDb();
  for (let n = 0; !v && n < 3; n++) { // önceki sürümün deposundan taşı
    const old = legacy();
    if (old) {
      const db = await openDb();
      try { await new Promise((ok, no) => { const t = db.transaction('kasa', 'readwrite', { durability: 'strict' }); t.objectStore('kasa').add(old, 'vault'); t.oncomplete = ok; t.onabort = () => no(Error('Kasa taşınamadı. Sayfayı yenile.')); }); } finally { db.close(); }
      v = await readDb(); if (verOf(v) === verOf(old)) localStorage.removeItem(LS);
    } else { await new Promise(r => setTimeout(r, 150)); v = await readDb(); }
  }
  known = verOf(v); return v;
}
function commit(change) { // sırayla çalışır; ekran ancak kayıt başarılıysa değişir
  const run = async () => {
    const data = change(structuredClone(S.data));
    data.trash = (data.trash || []).filter(x => left30(x.del));
    const vault = { ...S.vault, data: await sealData(S.dek, data) };
    await store(vault); S.vault = vault; S.data = data; syncSoon();
  };
  return busy = busy.catch(() => {}).then(run);
}
async function lock() {
  await busy.catch(() => {});
  if (netTimer) { clearTimeout(netTimer); await Promise.race([sync(), new Promise(r => setTimeout(r, 2500))]); } // son değişikliği gönder
  if (clipDirty) await navigator.clipboard.writeText('').catch(() => {});
  location.reload(); // açık veriyi bellekten bırakmanın en temiz yolu
}
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => {
  if (S && expired()) return lock(); last = Date.now();
}, { passive: true, capture: true });
const expired = () => Date.now() - last > (S.data.lockMin || 5) * 60000;
setInterval(() => { if (S && expired()) lock(); }, 5000);
document.addEventListener('visibilitychange', () => { // uygulama değiştiricide içerik görünmesin
  document.body.classList.toggle('veil', document.hidden);
  if (!document.hidden && S && expired()) lock();
});

async function clearClip() { try { await navigator.clipboard.writeText(''); clipDirty = false; } catch {} }
async function copy(v) {
  try { await navigator.clipboard.writeText(v); } catch { return toast('Kopyalanamadı. Göster deyip elle seç.'); }
  clipDirty = true; clearTimeout(clipTimer); clipTimer = setTimeout(clearClip, 30000);
  toast('Kopyalandı. 30 saniye sonra panodan silinecek.');
}
addEventListener('focus', () => { if (clipDirty) { clearTimeout(clipTimer); clipTimer = setTimeout(clearClip, 15000); } });

// --- Giriş ekranları ---
function gate(...kids) { paint(false); root.replaceChildren(h('main', { className: 'gate' }, mark(), kids)); root.querySelector('input')?.focus(); }
// Görünüm bu cihazda saklanır, kasa açılmadan da bilinir. Seçilmemişse gündüz.
const nightNow = matchMedia('(prefers-color-scheme:dark)');
let theme = 'gunduz', deepNow = false; try { theme = localStorage.getItem('kasa.gorunum') || theme; } catch {}
const isNight = () => theme === 'gece' || (theme === 'oto' && nightNow.matches);
function paint(deep = deepNow) { // kilit ekranı ve telefonun üst çubuğu
  deepNow = deep; const n = isNight(), r = document.documentElement; r.style.colorScheme = n ? 'dark' : 'light'; r.classList.toggle('gece', n); document.body.classList.toggle('deep', deep && n);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = !n ? '#f3f4f2' : deep ? '#0b2f3a' : '#101617';
}
nightNow.addEventListener('change', () => paint());
function setTheme(v) { theme = v; try { localStorage.setItem('kasa.gorunum', v); } catch {} paint(); }
const themeBtn = (text, c = '') => { const b = h('button', { type: 'button', className: 'tema ' + c, 'aria-label': 'Gündüz / gece görünümü', title: 'Gündüz / gece görünümü', onclick: () => setTheme(isNight() ? 'gunduz' : 'gece') }, icon('moon'), icon('sun'), text); return b; };
function form(kids, label, submit) {
  const err = h('p', { className: 'err', role: 'alert' }), b = h('button', { className: 'main' }, label);
  return h('form', { onsubmit: async e => {
    e.preventDefault(); err.textContent = ''; b.disabled = true; b.textContent = 'Bekle…';
    await new Promise(r => setTimeout(r, 30));
    try { await submit(); } catch (x) { err.textContent = x.message; } finally { b.disabled = false; b.textContent = label; }
  } }, kids, err, b);
}
function weakMaster(p) {
  if (p.length < 14) return 'Ana parola en az 14 karakter olmalı.';
  if (new Set(p).size < 8) return 'Ana parola çok tekrarlı.';
  if (/12345|qwert|asdf|password|parola|sifre|şifre/i.test(p)) return 'Ana parola tahmin edilebilir bir kalıp içeriyor.';
}
function newPassword(title, text, label, data, extra) {
  const a = secretIn(), b = secretIn(), sug = h('p', { className: 'key mono', hidden: true });
  gate(h('h1', {}, title), h('p', { className: 'mut' }, text), form([
    h('label', {}, 'Ana parola', withShow(a)), h('label', {}, 'Ana parola (tekrar)', withShow(b)),
    h('div', { className: 'row' }, btn('Bana güçlü bir parola öner', () => { sug.textContent = genPhrase(); sug.hidden = false; })), sug,
    h('p', { className: 'mut' }, 'Başka hiçbir yerde kullanmadığın bir parola seç. Unutursan kimse sıfırlayamaz.')],
    label, async () => {
      const w = weakMaster(a.value); if (w) throw Error(w);
      if (a.value !== b.value) throw Error('İki parola aynı değil.');
      const r = await createVault(a.value, data); showRecovery(r, data);
    }), extra);
}
function showRecovery(r, data) {
  const i = h('input', { autocomplete: 'off' });
  const tail = r.recovery.slice(-4);
  gate(h('h1', {}, 'Kurtarma anahtarın'),
    h('p', {}, 'Bunu kâğıda yaz ve evde güvenli bir yerde sakla. Ana parolanı unutursan kasayı açan tek şey bu. Bir daha gösterilmez.'),
    h('p', { className: 'key mono', id: 'rec' }, r.recovery),
    h('p', { className: 'mut' }, 'Fotoğrafını çekme, e-postana atma. Bu anahtarı bulan kişi, kasa dosyana da ulaşırsa her şeyi okur.'),
    form([h('label', {}, 'Yazdığını doğrula: son 4 karakter', i)], 'Kâğıda yazdım, devam et', async () => {
      if (cleanRec(i.value) !== tail) throw Error('Son 4 karakter eşleşmiyor.');
      await store(r.vault); navigator.storage?.persist?.(); enter(r.vault, r.dek, data);
    }));
}
function enter(vault, dek, data, viaBio) { if (!viaBio) bioTouch(); S = { vault, dek, data, cat: 'takip', sel: null, q: '' }; last = Date.now();
  net = { rev: null, remote: null, wrap: null }; netState = { t: 0, err: '', need: null }; shell(); syncSoon(0);
  if ((data.trash || []).some(x => !left30(x.del))) commit(d => d).catch(e => toast(e.message)); }
async function afterOpen(vault, r) {
  if (r.via === 'rec') prevDek = r.dek, newPassword('Yeni ana parola belirle', 'Kurtarma anahtarıyla açıldı. Kasa yeni bir anahtarla baştan şifrelenecek.', 'Parolayı değiştir', r.data);
  else { if (verOf(vault) !== known) await store(vault); enter(vault, r.dek, r.data); }
}
function welcome() {
  newPassword('Kasanı oluştur', web ? 'Kayıtların bu cihazda şifrelenir. Ana parolan hiçbir yere gönderilmez.' : 'Şifrelerin yalnızca bu cihazda, şifrelenmiş olarak durur. Uygulama internete bağlanmaz.', 'Kasayı oluştur',
    { items: [], lockMin: 5, dirty: 0, backup: 0 }, h('div', { className: 'row' }, web && btn('Diğer cihaza bağlan', connect), btn('Yedekten geri yükle', restore)));
}
function unlock(vault) {
  const p = secretIn();
  gate(h('h1', {}, 'Kasa kilitli'), h('p', { className: 'mut' }, 'Açmak için ana parolanı yaz.'), form([h('label', {}, 'Ana parola', withShow(p))], 'Kilidi aç', async () => {
    vault = checkVault(await load() ?? vault); // başka sekme değiştirmiş olabilir
    const r = await openVault(vault, p.value); await afterOpen(vault, r);
  }), h('p', { className: 'mut' }, 'Parolanı unuttuysan bu alana kurtarma anahtarını yaz.'));
  paint(true); bioButton(vault);
}
function readFile(accept) {
  return new Promise(res => { const i = h('input', { type: 'file', accept, onchange: async () => res(i.files[0] ? await i.files[0].text() : null) }); i.click(); });
}
async function restore() {
  const txt = await readFile(''); if (txt == null) return;
  let v; try { v = checkVault(JSON.parse(txt)); } catch { return toast('Bu dosya geçerli bir Kasa yedeği değil.'); }
  if (S && !await ask('Yedek geri yüklensin mi?', `Şu anki kasadaki ${S.data.items.length} kaydın yerine yedek geçecek.`, 'Evet, geri yükle', true)) return;
  const p = secretIn();
  gate(h('h1', {}, 'Yedeği aç'), form([h('label', {}, 'Yedeğin ana parolası veya kurtarma anahtarı', withShow(p))], 'Geri yükle', async () => {
    const r = await openVault(v, p.value); await afterOpen(v, r);
  }), h('div', { className: 'row' }, btn('Vazgeç', () => S ? shell() : boot())));
}

async function merge() {
  const txt = await readFile(''); if (txt == null) return;
  let v; try { v = checkVault(JSON.parse(txt)); } catch { return toast('Bu dosya geçerli bir Kasa yedeği değil.'); }
  const p = secretIn();
  gate(h('h1', {}, 'Diğer cihazın yedeğini aç'), form([h('label', {}, 'Yedeğin ana parolası', withShow(p))], 'Birleştir', async () => {
    const r = await openVault(v, p.value), before = S.data.items.length;
    await commit(d => { mergeData(d, r.data); d.dirty++; return d; });
    shell(); toast(`Birleştirildi. Kayıt sayısı ${before} iken ${S.data.items.length} oldu.`);
  }), h('div', { className: 'row' }, btn('Vazgeç', shell)));
}

// --- Ana ekran ---
const small = matchMedia('(max-width:860px)');
let navEl, listEl, detEl, appEl, noteEl, tipEl, packEl, chipEl, tabEl, dirty = false;
function shell() {
  paint(false); history.replaceState(null, '');
  navEl = h('nav', { className: 'side', 'aria-label': 'Bölümler' }); listEl = h('div', { className: 'items' }); detEl = h('main', { className: 'detail' }); noteEl = h('div'); packEl = h('div', { className: 'packbar', role: 'group', 'aria-label': 'Ürüne göre süz' }); tipEl = h('div', { className: 'tip' });
  chipEl = h('nav', { className: 'chips', 'aria-label': 'Kategoriler' }); tabEl = h('nav', { className: 'tabs', 'aria-label': 'Ana menü' });
  const q = h('input', { type: 'search', placeholder: 'Ara', 'aria-label': 'Ara', value: S.q || '', oninput: () => { S.q = q.value; drawList(); } });
  appEl = h('div', { className: 'app' }, navEl, h('div', { className: 'list' },
    h('div', { className: 'bar only-m' }, h('h2', {}, 'Kayıtlar'), ibtn('Kilitle', 'lock', lock)),
    h('div', { className: 'top' }, h('div', { className: 'find' }, icon('search'), q)), chipEl, packEl, noteEl, listEl), detEl, tabEl);
  root.replaceChildren(appEl); go(S.cat); shortcut();
}
// Telefonda kayıt ayrıntısı üst üste açılan sayfadır; telefonun geri tuşu onu kapatır
function setSub(on) {
  appEl.classList.toggle('sub', on);
  if (on && small.matches && !history.state?.sub) history.pushState({ sub: 1 }, '');
}
function closeSub() {
  const up = S.up; S.up = null; if (up && S.sel && S.data.items.some(i => i.id === up)) return view(up);
  S.sel = null; go(S.cat === 'rapor' ? 'takip' : small.matches && ['denetim', 'cop'].includes(S.cat) ? 'ayar' : S.cat); }
const back = () => small.matches && history.state?.sub ? history.back() : closeSub();
addEventListener('popstate', async () => {
  if (!S || !appEl?.isConnected || !appEl.classList.contains('sub')) return;
  if (dirty) {
    history.pushState({ sub: 1 }, '');
    if (await ask('Kaydetmeden çıkılsın mı?', 'Yazdığın değişiklikler kaybolur.', 'Evet, çık', true)) { dirty = false; history.back(); }
    return;
  }
  closeSub();
});
function go(cat) {
  if (cat !== 'musteri') S.pack = null; S.cat = cat; draw();
  ({ ayar: settings, denetim: audit, cop: trash, rapor: report, takip: track, hepsi: blank })[cat]?.() ?? (T[cat] && blank());
}
function draw() { drawNav(); drawList(); }
function drawNav() {
  const items = S.data.items, u = due(), n = jobs(u).length, bin = (S.data.trash || []).filter(x => left30(x.del)).length;
  const b = (id, t, c, cur = S.cat === id) => h('button', { type: 'button', 'aria-current': String(cur), onclick: () => { S.sel = null; dirty = false; go(id); } }, icon(IC[id]), h('span', {}, t), c ? h('i', {}, c) : null);
  const count = k => items.filter(i => i.type === k).length;
  navEl.replaceChildren(h('div', { className: 'brand' }, mark(), 'Kasa'), tbtn('Yeni', 'plus', newItem, 'main'), b('takip', 'Panel', n), b('rapor', 'Rapor'), h('hr'), b('hepsi', 'Tümü', items.length),
    ...Object.entries(T).filter(([k]) => S.allTypes || count(k) || S.cat === k).map(([k, t]) => b(k, t[0], count(k))), tbtn(S.allTypes ? 'Boş türleri gizle' : 'Diğer türler', 'chevron-right', () => { S.allTypes = !S.allTypes; drawNav(); }, S.allTypes ? 'more up' : 'more'),
    h('hr'), b('denetim', 'Güvenlik kontrolü'), b('cop', 'Çöp kutusu', bin), b('ayar', 'Ayarlar'), themeBtn('Gündüz / gece'), tbtn('Kilitle', 'lock', lock));
  chipEl.replaceChildren(b('hepsi', 'Tümü', items.length), ...Object.entries(T).filter(([k]) => count(k) || S.cat === k).sort((x, y) => count(y[0]) - count(x[0])).map(([k, t]) => b(k, t[0], count(k))));
  tabEl.replaceChildren(b('takip', 'Panel', n), b('hepsi', 'Kayıtlar', 0, S.cat === 'hepsi' || !!T[S.cat]), tbtn('Yeni', 'plus', newItem, 'add'), b('ayar', 'Ayarlar', 0));
  const wide = WIDE.includes(S.cat); appEl.classList.toggle('wide', wide); appEl.dataset.tab = ['takip', 'rapor'].includes(S.cat) ? 'takip' : wide ? 'ayar' : 'liste';
  noteEl.replaceChildren(...(wide ? [] : backupNote())); tipEl.replaceChildren(...(wide ? backupNote() : []));
}
const backupNote = () => fresh ? [h('button', { type: 'button', className: 'note', onclick: lock }, icon('download'), h('span', {}, 'Yeni sürüm hazır. Yenilemek için dokun.'))] : netState.need ? [h('button', { type: 'button', className: 'note', onclick: rejoin }, icon('lock'), h('span', {}, 'Ana parola başka cihazda değişti. Yeni parolayı gir.'))]
  : ['Eşitleme kodu geçersiz.', 'Sunucuda kasa yok.'].includes(netState.err) ? [h('button', { type: 'button', className: 'note', onclick: () => openSet('esit') }, icon('x'), h('span', {}, `Eşitleme durdu. ${netState.err}`))] : S.data.dirty >= 5 ? [h('button', { type: 'button', className: 'note', onclick: () => openSet('yedek') }, icon('download'), h('span', {}, `${S.data.dirty} değişiklik yedeklenmedi. Yedek al.`))] : [];
const initials = t => t.split(/\s+/).filter(Boolean).slice(0, 2).map(w => [...w][0]).join('').toLocaleUpperCase('tr');
const face = i => h('span', { className: 'face' }, i.type === 'musteri' ? initials(i.title) : icon(IC[i.type]));
function pill(i) {
  const n = endOf(i) ? days(endOf(i)) : null, p = (c, t) => h('span', { className: 'pill ' + c }, t);
  if (isOld(i)) return p('', 'Eski müşteri');
  if (n !== null && n < 0) return p('bad', 'Süresi doldu');
  if (owed(i) > 0) return p('warn', 'Ödeme bekliyor');
  if (n !== null && n <= 30) return p('warn', 'Yakında bitiyor');
  return i.type === 'musteri' ? p('ok', 'Aktif') : null;
}
const row = (i, t, end, up) => h('button', { type: 'button', className: 'item', 'aria-current': String(S.sel === i.id), onclick: () => view(i.id, up) }, face(i), h('span', { className: 'txt' }, h('b', {}, i.title), h('small', {}, t)), end);
const sub = i => i.type === 'urun' ? `${buyers(i.title).length} müşteri${i.f.fee ? `, ${tl(i.f.fee, kurOf(i))} ${low(i.f.per)}` : ''}` : isOld(i) ? 'Eski müşteri' : endOf(i) ? `${trDate(endOf(i))}, ${left(i)}` : i.f.pack || i.f.user || i.f.host || i.f.bank || i.f.dom || i.f.ssid || i.f.url || T[i.type][0];
function drawList() {
  const n = s => String(s).toLocaleLowerCase('tr'), q = n(S.q || '');
  const pub = i => [i.title, T[i.type][0], ...T[i.type][1].filter(f => !['pw', 'area'].includes(f[2])).map(f => i.f[f[0]] || '')].join(' ');
  const l = S.data.items.filter(i => (!T[S.cat] || i.type === S.cat) && inPack(i) && n(pub(i)).includes(q)).sort((a, b) => a.title.localeCompare(b.title, 'tr'));
  packFilter(); listEl.replaceChildren(...(S.cat === 'musteri' && S.pack && l.length ? [packSum(l)] : []), ...l.map(i => row(i, sub(i), pill(i))));
  if (!l.length) listEl.append(q || (S.cat === 'musteri' && S.pack) ? h('p', { className: 'empty' }, 'Eşleşen kayıt yok.') : empty());
  if (S.cat === 'urun' && !q && readyLeft().length) listEl.append(h('div', { className: 'pad' }, tbtn('Hazır listeden ekle', 'plus', addReady, 'soft')));
}
function empty() {
  const t = T[S.cat];
  return h('div', { className: 'empty' }, icon(IC[t ? S.cat : 'hepsi']), h('b', {}, t ? `${t[0]} kaydı yok` : 'Kasan boş'), h('p', {}, 'Eklediğin her şey şifrelenerek saklanır.'),
    h('div', { className: 'row' }, t ? btn('İlk kaydı ekle', () => edit(null), 'main') : [btn('Müşteri ekle', () => edit(null, 'musteri'), 'main'), btn('Şifre ekle', () => edit(null, 'giris'))]));
}
// sub: telefonda geri düğmeli sayfa mı, ana sekme mi
function pane(sub, title, actions, ...kids) {
  dirty = false; setSub(sub);
  detEl.replaceChildren(h('div', { className: 'bar' }, sub && ibtn('Geri', 'chevron-left', back, 'only-m'), title ? h('h2', {}, title) : h('span'), actions, !sub && h('span', { className: 'only-m' }, themeBtn('', 'ib'), ibtn('Kilitle', 'lock', lock))), ...[S.cat !== 'takip' && tipEl, ...kids].flat(9).filter(Boolean));
  detEl.scrollTop = 0;
}
const blank = () => pane(false, '', null, h('div', { className: 'empty' }, icon(IC[S.cat] || 'vault'), h('p', {}, 'Bir kayıt seç veya yeni bir kayıt ekle.')));

function view(id, up = null) {
  S.up = up; if (!small.matches && WIDE.includes(S.cat)) { S.sel = id; go('hepsi'); }
  const i = S.data.items.find(x => x.id === id), cust = i.type === 'musteri'; S.sel = id; drawList();
  const fld = (label, v, type) => {
    if (!v) return null;
    const plain = type === 'pack' || type === 'date' || type === 'num' || Array.isArray(type);
    if (type === 'date') v = trDate(v); if (type === 'num') v = tl(v, '');
    const sec = type === 'pw' || type === 'area', val = h('div', { className: 'val' + (sec ? ' mono' : '') }, sec ? '••••••••••' : v);
    return h('div', { className: 'field' }, h('div', {}, h('div', { className: 'mut' }, label), val), sec && eye(on => { val.textContent = on ? v : '••••••••••'; }),
      type === 'url' && /^https?:\/\//i.test(v) && ibtn(`Aç: ${label}`, 'external-link', () => window.open(v, '_blank', 'noopener,noreferrer')), !plain && ibtn(`Kopyala: ${label}`, 'copy', () => copy(v)));
  };
  const own = !cust && S.data.items.find(x => x.id === i.cust);
  const shown = cust ? ['end', 'per', 'fee', 'kur', 'paid', 'state', ...Object.keys(COST)] : [];
  const fields = [...T[i.type][1].filter(f => !shown.includes(f[0])).map(([k, l, t]) => fld(l, i.f[k], t)), ...i.x.map(x => fld(x.l, x.v, 'pw')), fld('Not', i.note, 'area')].filter(Boolean);
  pane(true, '', tbtn('Düzenle', 'pencil', () => edit(i), 'soft'),
    h('div', { className: 'who' }, face(i), h('div', {}, h('h2', {}, i.title), h('p', { className: 'mut' }, `${T[i.type][0]}, son değişiklik ${new Date(i.at).toLocaleDateString('tr-TR')}`), pill(i))),
    cust && quick(i), cust && member(i), i.type === 'urun' && productPage(i), fields.length && h('section', {}, fields),
    cust && linked(i), own && h('section', { className: 'rows' }, h('h3', {}, 'Bağlı müşteri'), row(own, sub(own), pill(own))),
    (i.hist || []).length > 0 && h('details', {}, h('summary', {}, icon('history'), `Eski şifreler (${i.hist.length})`), [...i.hist].reverse().map(q => fld(`${q.l}, ${trDate(q.d)} tarihine kadar`, q.v, 'pw'))),
    h('div', { className: 'row end' },
      cust && (isOld(i) ? btn('Yeniden müşterim', () => patch(i.id, x => { x.f.state = 'Aktif'; }, 'Müşteri yeniden takipte.'))
        : btn('Artık müşterim değil', async () => {
          if (await ask('Takipten çıkarılsın mı?', `"${i.title}" takip listesinden çıkar, bilgileri silinmez.` + (owed(i) ? ` Bekleyen ${tl(owed(i), kurOf(i))} da toplamdan düşer.` : ''), 'Evet, çıkar'))
            patch(i.id, x => { x.f.state = 'Artık müşterim değil'; }, 'Takipten çıkarıldı.'); })),
      tbtn('Sil', 'trash-2', async () => {
        if (!await ask('Kayıt silinsin mi?', `"${i.title}" çöp kutusuna taşınır. 30 gün içinde geri alabilirsin.`, 'Evet, sil', true)) return;
        try { await commit(d => {
          const now = Date.now(), x = d.items.find(z => z.id === id);
          d.items = d.items.filter(z => z.id !== id); d.trash = [...(d.trash || []).filter(z => z.id !== id), { ...x, del: now }];
          d.gone = { ...d.gone, [id]: now }; d.dirty++; return d;
        }); S.sel = null; back(); toast('Çöp kutusuna taşındı.'); } catch (e) { toast(e.message); }
      }, 'bad')));
}
function linked(i) {
  const l = S.data.items.filter(x => x.cust === i.id);
  return h('section', { className: 'rows' }, h('h3', {}, l.length ? `Bağlı kayıtlar (${l.length})` : 'Bağlı kayıtlar'), !l.length && h('p', { className: 'mut' }, 'Bu müşterinin domain, sunucu ve site şifrelerini buraya bağla.'),
    l.map(x => row(x, T[x.type][0], icon('chevron-right'), i.id)), h('div', { className: 'pad' }, tbtn('Kayıt bağla', 'plus', () => edit(null, 'giris', i.id), 'soft')));
}
async function patch(id, fn, msg, stay) {
  try { await commit(d => { const i = d.items.find(x => x.id === id); fn(i); i.at = Date.now(); d.dirty++; return d; }); draw(); stay ? track() : view(id); toast(msg); } catch (e) { toast(e.message); }
}
function waNumber(t) {
  let n = (t || '').replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2); else if (n.length === 11 && n[0] === '0') n = '9' + n; else if (n.length === 10 && n[0] === '5') n = '90' + n;
  return n.length >= 11 && n.length <= 15 ? n : null;
}
function waText(i) { // gönderecek bir şey yoksa null
  if (isOld(i)) return null;
  const e = endOf(i), n = e && days(e), fee = Number(i.f.fee) || 0, hi = `Merhaba${i.f.who ? ' ' + i.f.who : ''}, `;
  if (e && n <= 30) return hi + `${i.title} üyeliğiniz ${trDate(e)} tarihinde ${n < 0 ? 'sona erdi' : 'sona eriyor'}.` + (fee ? ` Yenileme ücreti ${tl(fee, kurOf(i))}.` : '') + ' Yenilemek ister misiniz?';
  return owed(i) ? hi + `${i.title} için ${tl(owed(i), kurOf(i))} tutarındaki ödemeniz bekleniyor. Teşekkürler.` : null;
}
function quick(i) {
  const tel = i.f.tel, t = waText(i), q = (label, text, ic, f) => h('button', { type: 'button', 'aria-label': label, onclick: f }, icon(ic), text), url = /^https?:\/\//i.test(i.f.url || '') && i.f.url;
  const all = [tel && q('Ara', 'Ara', 'phone', () => { location.href = 'tel:' + tel.replace(/[^\d+]/g, ''); }),
    tel && q(t ? 'WhatsApp mesajı hazırla' : 'WhatsApp sohbeti aç', 'WhatsApp', 'message-circle', () => waOpen(i)),
    url && q('Web sitesini aç', 'Site', 'globe', () => window.open(url, '_blank', 'noopener,noreferrer')),
    !isOld(i) && endOf(i) && days(endOf(i)) >= 0 && q('Takvime hatırlatma ekle', 'Hatırlat', 'calendar-plus', () => remind(i))].filter(Boolean);
  return all.length ? h('div', { className: 'quick' }, all) : null;
}
// Takvim buluta gidebilir: müşteri adı bilerek yazılmaz
async function remind(i) {
  const e = endOf(i), week = new Date(Date.parse(e) - 7 * 864e5).toISOString().slice(0, 10);
  const when = [week, e].filter(d => days(d) > 0), title = 'Kasa: bir üyelik bitiyor, Panel ekranına bak';
  if (!when.length) when.push(e);
  const at = (d, h) => d.replaceAll('-', '') + 'T' + h;
  if (/Android/.test(navigator.userAgent)) return window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${at(when[0], '100000')}/${at(when[0], '103000')}`, '_blank', 'noopener,noreferrer');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kasa//TR', ...when.flatMap(d => ['BEGIN:VEVENT', `UID:${crypto.randomUUID()}`, `DTSTAMP:${stamp}`, `DTSTART:${at(d, '100000')}`, `DTEND:${at(d, '103000')}`,
    `SUMMARY:${title.replace(',', '\\,')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Kasa', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n');
  const file = new File([ics], 'kasa-hatirlatma.ics', { type: 'text/calendar' });
  try {
    if (isIOS && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else { const u = URL.createObjectURL(file); h('a', { href: u, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000); toast('İndirilen dosyayı aç, takvimine eklensin.'); }
  } catch (x) { if (x.name !== 'AbortError') toast('Takvim dosyası açılamadı.'); }
}
function trash() {
  const l = (S.data.trash || []).filter(x => left30(x.del)).sort((a, b) => b.del - a.del);
  const act = async (fn, msg) => { try { await commit(fn); draw(); trash(); toast(msg); } catch (e) { toast(e.message); } };
  pane(true, 'Çöp kutusu', null, h('p', { className: 'mut' }, l.length ? 'Silinen kayıtlar 30 gün burada durur, sonra tamamen silinir.' : 'Çöp kutusu boş.'),
    l.length > 0 && h('section', {}, l.map(x => h('div', { className: 'field bin' }, h('div', {}, h('b', {}, x.title), h('div', { className: 'mut' }, `${T[x.type][0]}, ${Math.ceil(30 - (Date.now() - x.del) / 864e5)} gün sonra silinecek`)),
      btn('Geri al', () => act(d => {
        const { del, ...it } = d.trash.find(z => z.id === x.id); it.at = Math.max(Date.now(), del + 1);
        d.items.push(it); d.trash = d.trash.filter(z => z.id !== x.id); delete d.gone?.[x.id]; d.dirty++; return d;
      }, 'Geri alındı.')),
      btn('Tamamen sil', async () => { if (await ask('Tamamen silinsin mi?', `"${x.title}" kalıcı olarak silinir, geri alınamaz.`, 'Evet, tamamen sil', true)) act(d => {
        d.trash = d.trash.filter(z => z.id !== x.id); d.wiped = { ...d.wiped, [x.id]: Date.now() }; d.dirty++; return d;
      }, 'Tamamen silindi.'); }, 'bad')))));
}
// Domain ve sunucu parası, içinde bulunulan dönemin gideri olarak bir kez yazılır
const COST = { cdom: 'Domain', chost: 'Sunucu', cother: 'Diğer masraf' };
function putCost(x, k) {
  const n = Number(x.f[k]) || 0, id = `${k}:${cur(x)}`, old = (x.out || []).find(q => q.k === k && q.p === cur(x));
  if (old && n) Object.assign(old, { n, c: kurOf(x) }); else if (old) { x.out = x.out.filter(q => q !== old); (x.rm ||= []).push(old.id); }
  else if (n) (x.out ||= []).push({ id: (x.rm || []).includes(id) ? crypto.randomUUID() : id, k, p: cur(x), d: today(), t: COST[k], n, c: kurOf(x) });
}
const nextEnd = i => { const m = PERIOD[i.f.per], e = endOf(i); return m && e ? addMonths(e, m) : ''; };
const extend = (i, stay) => patch(i.id, x => { x.debt = owed(x); x.f.end = nextEnd(x); x.f.paid = 'Bekliyor'; if (x.f.per === 'Yıllık') for (const k of Object.keys(COST)) putCost(x, k); }, 'Süre uzatıldı, yeni dönemin ödemesi bekleniyor.' + (S.data.sync?.cal ? '' : ' Takvime yeni hatırlatma ekle.'), stay);
function member(i) {
  const y = today().slice(0, 4);
  const m = PERIOD[i.f.per], e = endOf(i), next = nextEnd(i), fee = Number(i.f.fee) || 0, owe = owed(i), k = kurOf(i), start = m && e ? addMonths(e, -m) : i.f.start;
  const used = e && ISO.test(start || '') && start < e ? Math.min(100, Math.max(0, 100 * -days(start) / (days(e) - days(start)))) : null;
  const fill = h('div'); if (used !== null) fill.style.width = used + '%';
  return h('section', { className: 'mem' },
    h('div', { className: 'fee' }, h('b', {}, fee ? tl(fee, k) : 'Ücret girilmedi'), h('span', { className: 'mut' }, i.f.per || '')),
    h('p', {}, e ? `Bitiş ${trDate(e)}, ${left(i)}` : 'Bitiş tarihi girilmedi'),
    used !== null && !isOld(i) && h('div', { className: 'meter' + (days(e) < 0 ? ' bad' : days(e) <= 30 ? ' warn' : ''), 'aria-hidden': 'true' }, fill),
    owe > 0 && owe !== fee && h('p', { className: 'debt' }, `Kalan borç ${tl(owe, k)}`),
    h('div', { className: 'row' },
      owe > 0 && btn(`${tl(owe, k)} ödeme alındı`, () => patch(i.id, x => takePay(x, owed(x)), 'Ödeme işlendi.'), 'main full'),
      !isOld(i) && next && btn(`${trDate(next)} tarihine uzat`, () => extend(i), 'soft full'),
      owe > 0 && btn('Kısmi ödeme', () => {
        const n = money();
        askForm('Kısmi ödeme', [h('label', {}, `Alınan tutar (${k})`, n)], 'Ödemeyi işle', async () => {
          const v = amount(n); if (v > owe) throw Error(`En fazla ${tl(owe, k)} girebilirsin.`);
          await patch(i.id, x => takePay(x, v), 'Ödeme işlendi.');
        });
      }, 'soft'),
      btn('Gider ekle', () => {
        const t = h('input', { autocomplete: 'off', placeholder: 'Domain, hosting…' }), n = money(), c = h('select', {}, KUR.map(o => h('option', { value: o, selected: o === k }, o)));
        askForm('Gider ekle', [h('label', {}, 'Gider adı', t), h('label', {}, 'Tutar', n), h('label', {}, 'Giderin para birimi', c)], 'Gideri kaydet', async () => {
          const v = amount(n); await patch(i.id, x => { (x.out ||= []).push({ id: crypto.randomUUID(), c: c.value, d: today(), t: t.value.trim() || 'Gider', n: v }); }, 'Gider kaydedildi.');
        });
      }, 'soft')),
    (i.pay || []).length + (i.out || []).length > 0 && h('p', { className: 'net' }, `Bu yıl: ${money2(sums(inYear(i.pay, y)))} gelir, ${money2(sums(inYear(i.out, y)))} gider, net ${money2(net2(inYear(i.pay, y), inYear(i.out, y)))}`),
    (i.pay || []).length > 0 && h('h3', {}, 'Alınan ödemeler'),
    (i.pay || []).map((q, n) => h('div', { className: 'field' }, h('div', {}, `${trDate(q.d)}: ${tl(q.n, q.c)}`), ibtn('Ödemeyi kaldır', 'x', async () => {
      if (await ask('Ödeme kaydı silinsin mi?', `${trDate(q.d)} tarihli ${tl(q.n, q.c)} silinir ve borca geri eklenir.`, 'Evet, sil', true)) patch(i.id, x => dropPay(x, x.pay[n]), 'Ödeme kaydı silindi.'); }))).reverse(),
    (i.out || []).length > 0 && h('h3', {}, 'Giderler'),
    (i.out || []).map((q, n) => h('div', { className: 'field' }, h('div', {}, `${trDate(q.d)}: ${q.t}, ${tl(q.n, q.c)}`), ibtn('Gideri kaldır', 'x', async () => {
      if (await ask('Gider silinsin mi?', `${q.t}, ${tl(q.n, q.c)}`, 'Evet, sil', true)) patch(i.id, x => { const [g] = x.out.splice(n, 1); if (g.id) (x.rm ||= []).push(g.id); }, 'Gider silindi.'); }))).reverse());
}
const money = () => h('input', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' });
const amount = i => { const v = Math.round(100 * Number(i.value)) / 100; if (!(v > 0)) throw Error('Geçerli bir tutar yaz.'); return v; };
function edit(item, want, cust = item?.cust || '', first) {
  let type = item?.type || want || (T[S.cat] ? S.cat : S.cat === 'takip' && small.matches ? 'musteri' : 'giris');
  const HEAD = { who: 'İletişim', pack: 'Üyelik ve ödeme', cdom: 'Senin masrafların', admin: 'Giriş bilgileri' };
  const vals = { ...(item?.f || {}), ...first }, extra = structuredClone(item?.x || []);
  // Otomatik dolan alanlar: kullanıcı elle değiştirdiği anda o alana bir daha dokunulmaz
  const auto = {}, refs = {}, net = h('p', { className: 'mut half' }), addCost = btn('Masrafı ücrete ekle', () => { vals.fee = String(r2(num('fee') + costs())); dirty = true; addCost.used = true; fields(); }, 'soft'), num = k => Number(vals[k]) || 0, costs = () => r2(num('cdom') + num('chost') + num('cother'));
  const fill = (k, v) => { if (vals[k] && vals[k] !== auto[k]) return; vals[k] = auto[k] = v; if (refs[k]) refs[k].value = v; };
  const smart = k => {
    if (type !== 'musteri') return; const m = PERIOD[vals.per], c = costs(), u = vals.kur || 'TL';
    if (!item && ISO.test(vals.start || '') && k !== 'end') fill('end', m ? addMonths(vals.start, m) : '');
    if (!item && k === 'end' && m && ISO.test(vals.end || '')) fill('start', addMonths(vals.end, -m));
    net.hidden = addCost.hidden = !c; addCost.disabled = !!addCost.used; net.textContent = `Masraf ${tl(c, u)}, sana kalan ${tl(num('fee') - c, u)}`;
  };
  const title = h('input', { value: item?.title || '', autocomplete: 'off' }), note = h('textarea', { value: item?.note || '' });
  const own = h('select', {}, h('option', { value: '' }, 'Yok'), S.data.items.filter(i => i.type === 'musteri').sort((a, b) => a.title.localeCompare(b.title, 'tr')).map(i => h('option', { value: i.id, selected: i.id === cust }, i.title)));
  const ownBox = h('label', {}, 'Bağlı müşteri', own);
  const titleBox = h('label', {}, 'Başlık', title), box = h('div', { className: 'grid' }), xbox = h('div');
  const area = (v, on) => { const t = h('textarea', { value: v, spellcheck: false, className: 'mono masked', oninput: () => on(t.value), onfocus: () => t.classList.remove('masked'), onblur: () => t.classList.add('masked') }); return t; };
  const fields = () => {
    const all = T[type][1], cut = type === 'musteri' ? all.findIndex(f => f[0] === 'admin') : all.length, rest = all.slice(cut);
    titleBox.firstChild.data = type === 'urun' ? 'Ürün adı' : 'Başlık'; title.setAttribute('aria-label', titleBox.firstChild.data); ownBox.hidden = ['musteri', 'urun'].includes(type) || own.options.length < 2;
    if (!item && type === 'musteri') { if (!vals.start) vals.start = auto.start = today(); if (!vals.per) vals.per = auto.per = 'Yıllık'; }
    box.replaceChildren(...all.slice(0, cut).flatMap(f => type === 'musteri' && HEAD[f[0]] ? [h('h3', {}, HEAD[f[0]]), one(f)] : f[0] === 'cother' ? [one(f), net, addCost] : [one(f)]),
      ...(rest.length ? [h('details', { open: rest.some(f => vals[f[0]]) }, h('summary', {}, 'Site giriş bilgileri', icon('chevron-right')), rest.map(one))] : [])); smart();
  };
  const one = ([k, l, t]) => {
    const on = v => { vals[k] = v; if (k !== 'end' && k !== 'start') delete auto[k]; else auto[k] = null; smart(k); };
    if (t === 'pack') return packField(vals, fields, auto);
    if (t === 'area') return h('label', {}, l, area(vals[k] || '', on));
    if (Array.isArray(t)) { vals[k] ||= t[0]; return h('label', { className: 'half' }, l, h('select', { onchange: e => on(e.target.value) }, t.map(o => h('option', { value: o, selected: o === vals[k] }, o)))); }
    const i = refs[k] = (t === 'pw' ? secretIn : p => h('input', { autocomplete: 'off', ...p }))({ ...(t === 'date' && (!vals[k] || ISO.test(vals[k])) ? { type: 'date' } : t === 'num' ? { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' } : {}), value: vals[k] || '', oninput: () => on(i.value) });
    if (t !== 'pw') return h('label', { className: ((t === 'date' || t === 'num') && type === 'musteri') || type === 'urun' ? 'half' : '' }, l, i);
    const w = withShow(i);
    if (['pass', 'admin', 'phrase'].includes(k)) w.append(btn('Üret', () => { i.value = genPassword(20, true); on(i.value); w.eye.flip(true); dirty = true; }));
    return h('label', {}, l, w);
  };
  const extras = () => xbox.replaceChildren(...extra.map((x, n) => {
    const a = h('input', { value: x.l, placeholder: 'Alan adı', 'aria-label': 'Alan adı', oninput: () => x.l = a.value }), b = secretIn({ value: x.v, placeholder: 'Değer', 'aria-label': 'Değer', oninput: () => x.v = b.value });
    return h('div', { className: 'row' }, a, withShow(b), btn('Kaldır', () => { extra.splice(n, 1); extras(); }));
  }));
  const sel = h('select', { onchange: () => { for (const [k, , t] of T[type][1]) if (Array.isArray(t) && !item?.f[k]) delete vals[k]; type = sel.value; fields(); } }, Object.entries(T).map(([k, t]) => h('option', { value: k, selected: k === type }, t[0])));
  fields(); extras();
  const f0 = form([
    h('label', {}, 'Tür', sel), titleBox, ownBox, box, h('label', {}, 'Not', note), xbox,
    h('div', { className: 'row' }, tbtn('Özel alan ekle', 'plus', () => { extra.push({ l: '', v: '' }); extras(); }), btn('Vazgeç', () => { dirty = false; item ? view(item.id) : cust ? view(cust) : back(); }))],
    'Kaydet', async () => {
      if (!title.value.trim()) throw Error('Başlık yaz.');
      if (type === 'urun') checkProduct(title.value.trim(), item?.id);
      if (type === 'musteri' && vals.start && vals.end && vals.end < vals.start) throw Error('Bitiş tarihi başlangıçtan önce olamaz.');
      const f = Object.fromEntries(Object.entries(vals).filter(([k, v]) => v && T[type][1].some(z => z[0] === k)));
      const lost = Object.entries(vals).filter(([k, v]) => v && !(k in f)); // tür değişince veri kaybolmasın
      const old = Object.values(T).flatMap(t => t[1]);
      const x = [...extra.filter(e => e.v).map(e => ({ l: e.l || 'Özel alan', v: e.v })), ...lost.map(([k, v]) => ({ l: (T[item?.type]?.[1] || old).find(z => z[0] === k)?.[1] || k, v }))];
      const it = { id: item?.id || crypto.randomUUID(), type, title: title.value.trim(), f, x, note: note.value, at: Date.now(), ...(!['musteri', 'urun'].includes(type) && own.value && { cust: own.value }) };
      const was = item && S.data.items.find(z => z.id === item.id); // eşitleme arada değiştirmiş olabilir
      if (was) {
        for (const k of ['pay', 'out', 'debt', 'rm']) if (was[k]) it[k] = structuredClone(was[k]);
        for (const q of [...(it.pay || []), ...(it.out || [])]) if (q.p !== undefined && q.p === cur(was)) q.p = cur(it); // tarih düzeltmesi ödemeyi düşürmesin
        const gone = T[was.type][1].filter(([k, , t]) => ['pw', 'area'].includes(t) && was.f[k] && was.f[k] !== it.f[k] && !it.x.some(e => e.v === was.f[k])).map(([k, l]) => ({ l, v: was.f[k], d: today() }));
        const hist = [...(was.hist || []), ...gone].slice(-10); if (hist.length) it.hist = hist;
      }
      if (type === 'musteri') for (const k of Object.keys(COST)) if ((was?.f[k] || '') !== (it.f[k] || '')) putCost(it, k);
      await commit(d => { const n = d.items.findIndex(z => z.id === it.id); n < 0 ? d.items.push(it) : d.items[n] = it; if (was && was.type === 'urun' && type === 'urun') renamePack(d, was.title, it.title); d.dirty++; return d; });
      if (T[S.cat] && S.cat !== type) S.cat = type; if (['ayar', 'denetim', 'cop', 'rapor'].includes(S.cat)) S.cat = 'hepsi';
      draw(); view(it.id, !item && it.cust ? it.cust : null); toast('Kaydedildi.');
    });
  f0.classList.add('edit'); f0.addEventListener('input', () => { dirty = true; });
  pane(true, item ? 'Kaydı düzenle' : 'Yeni kayıt', null, f0);
  if (!small.matches) title.focus();
}
function audit() {
  const by = new Map(), weak = [];
  for (const i of S.data.items) { const p = i.f.pass; if (!p || i.type === 'banka') continue; by.set(p, [...(by.get(p) || []), i]); if (p.length < 12) weak.push(i); }
  const reused = [...by.values()].filter(a => a.length > 1);
  const old = S.data.items.filter(i => i.f.pass && Date.now() - i.at > 365 * 864e5);
  const sec = (t, why, l) => h('section', { className: 'rows' }, h('h3', {}, `${t} (${l.length})`), h('p', { className: 'mut' }, why), l.map(i => row(i, T[i.type][0])));
  pane(true, 'Güvenlik kontrolü', null, sec('Tekrar kullanılan parola', 'Bir site sızarsa aynı parolayı kullanan diğerleri de açılır. Önce bunları değiştir.', reused.flat()),
    sec('Kısa parola', '12 karakterden kısa parolalar.', weak), sec('Bir yıldır değişmeyen kayıt', 'Sızıntı şüphesi yoksa acil değil.', old));
}
function settings() {
  const m = h('select', { onchange: async () => { try { await commit(d => (d.lockMin = +m.value, d)); toast('Kaydedildi.'); } catch (e) { toast(e.message); } } },
    [1, 5, 15, 30].map(n => h('option', { value: n, selected: n === S.data.lockMin }, `${n} dakika`)));
  const p = secretIn();
  const bt = S.data.backup ? `Son yedek: ${new Date(S.data.backup).toLocaleString('tr-TR')}.` : 'Henüz yedek almadın.';
  const link = (t, id) => h('button', { type: 'button', className: 'item', onclick: () => go(id) }, h('span', { className: 'face' }, icon(IC[id])), h('span', { className: 'txt' }, h('b', {}, t)), icon('chevron-right'));
  const st = S.data.sync, seg = h('div', { className: 'seg', role: 'group', 'aria-label': 'Görünüm' });
  const segs = () => seg.replaceChildren(...[['gunduz', 'Gündüz', 'sun'], ['gece', 'Gece', 'moon'], ['oto', 'Otomatik', 'smartphone']].map(([v, l, ic]) => { const b = tbtn(l, ic, () => { setTheme(v); segs(); seg.querySelector('[aria-pressed=true]').focus(); }); b.setAttribute('aria-pressed', theme === v); return b; })); segs();
  pane(false, 'Ayarlar', null, h('section', { className: 'rows only-m' }, link('Güvenlik kontrolü', 'denetim'), link('Çöp kutusu', 'cop')), h('section', {}, h('h3', {}, 'Görünüm'), seg), installCard(),
    web && group('esit', 'refresh-cw', 'Cihaz eşitleme', st ? netState.err || 'Açık' : 'Kapalı', syncCard()),
    group('yedek', 'download', 'Yedek', S.data.backup ? `Son yedek ${new Date(S.data.backup).toLocaleDateString('tr-TR')}` : 'Henüz yedek almadın', h('section', {}, h('h3', {}, 'Şifreli yedek'), h('p', { className: 'mut' }, `${bt} Tarayıcı verilerini silersen kasa da silinir. Yedek dosyası şifrelidir, USB belleğe veya buluta koyabilirsin.`),
      h('div', { className: 'row' }, btn('Yedek indir', async () => {
        await busy.catch(() => {});
        const name = `kasa-${today()}.kasa`, file = new File([JSON.stringify(S.vault)], name, { type: 'application/octet-stream' });
        try {
          if (isIOS && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
          else { const u = URL.createObjectURL(file); h('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
          await commit(d => (d.backup = Date.now(), d.dirty = 0, d));
        } catch (e) { return toast(e.name === 'AbortError' ? 'Yedek alınmadı.' : e.message); }
        draw(); settings(); toast('Yedek indirildi.');
      }, 'main'), btn('Yedekten geri yükle', restore))), serverCard(),
    h('section', {}, h('h3', {}, 'Telefon ve bilgisayarı birleştir'), h('p', { className: 'mut' }, 'Diğer cihazda yedek al, dosyayı buraya getir ve seç. Aynı kaydın en yeni hali kalır, hiçbir kayıt tekrarlanmaz.'),
      h('div', { className: 'row' }, btn('Yedekle birleştir', merge)))),
    web && group('hatir', 'calendar-plus', 'Otomatik hatırlatma', st?.cal ? 'Açık' : 'Kapalı', calCard()),
    group('aktar', 'upload', 'İçe aktar', 'Excel’den müşteri, tarayıcıdan şifre', h('section', {}, h('h3', {}, 'Excel’den müşteri ekle'), h('p', { className: 'mut' }, 'Listende “Müşteri” başlıklı bir sütun olmalı. Aynı isimli müşteri ikinci kez eklenmez.'),
      h('div', { className: 'row' }, btn('Excel veya CSV seç', importCustomers, 'main'), btn('Örnek liste indir', sample))),
    h('section', {}, h('h3', {}, 'Google veya Safari şifrelerini aktar'), h('p', { className: 'mut' }, 'Önce tarayıcından şifre dosyasını indir, sonra burada seç.'),
      [['Google / Chrome', 'Bilgisayarda passwords.google.com adresini aç, Ayarlar’a gir, Şifreleri dışa aktar’ı seç.'], ['Safari, Mac', 'Parolalar uygulamasını aç. Üst menüden Dosya, Tüm Parolaları Dosyaya Aktar’ı seç.'], ['Safari, iPhone', 'Ayarlar, Uygulamalar, Safari bölümünde Dışa Aktar’a dokun, yalnızca Parolalar’ı seç. İnen dosyayı (CSV veya zip) burada olduğu gibi seç.']]
        .map(([t, d]) => h('p', { className: 'how' }, h('b', {}, t), d)),
      h('p', { className: 'how warn' }, 'İndirdiğin dosyada şifrelerin açık yazar. Kimseye gönderme, aktarınca sil ve çöp kutusunu boşalt.'),
      h('div', { className: 'row' }, btn('Şifre dosyasını seç', importCsv, 'main')))),
    group('guven', 'lock', 'Güvenlik', `${S.data.lockMin} dakika sonra kilitlenir`, bioCard(),
    h('section', {}, h('h3', {}, 'Otomatik kilit'), h('label', {}, 'Hareketsizlik süresi', m)),
    h('section', {}, h('h3', {}, 'Ana parolayı değiştir'), h('p', { className: 'mut' }, 'Yeni bir kurtarma anahtarı da üretilir. Eski yedekler eski parolayla açılmaya devam eder, onları e-postandan da sil. Sunucudaki eski günler kendiliğinden silinir.'),
      form([h('label', {}, 'Mevcut ana parola', withShow(p))], 'Devam et', async () => {
        await openVault(S.vault, p.value);
        if (S.data.sync && web) { await sync(); if (netState.err) throw Error(`Önce eşitleme tamamlanmalı. ${netState.err}`); }
        await busy.catch(() => {});
        const d = structuredClone(S.data); d.dirty = Math.max(d.dirty, 5); prevDek = S.dek; S = null;
        newPassword('Yeni ana parola', 'Bitirene kadar eski parola geçerli kalır.', 'Parolayı değiştir', d, h('div', { className: 'row' }, btn('Vazgeç', lock)));
      }))));
}
function parseCsv(t, sep = ',') {
  const rows = []; let r = [], c = '', q = false; t = t.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { r.push(c); c = ''; }
    else if (ch === '\n') { r.push(c.replace(/\r$/, '')); rows.push(r); r = []; c = ''; } else c += ch; }
  if (c || r.length) { r.push(c.replace(/\r$/, '')); rows.push(r); } return rows;
}
// Chrome, Edge, Safari, iPhone, Firefox, Bitwarden ve 1Password sütun adları
const PASS_COLS = { n: ['name', 'title'], u: ['url', 'urls', 'login_uri', 'website'], us: ['username', 'login_username'], p: ['password', 'login_password'], no: ['note', 'notes'], otp: ['otpauth', 'login_totp'] };
// Yalnızca kesin bilinen adresler ayrılır; bilinmeyen site "Giriş / Site" bölümünde kalır
const SITES = {
  sosyal: 'instagram.com facebook.com twitter.com x.com tiktok.com linkedin.com pinterest.com snapchat.com reddit.com threads.net threads.com discord.com telegram.org whatsapp.com tumblr.com twitch.tv nsosyal.com',
  google: 'google.com google.com.tr youtube.com gmail.com',
  eposta: 'outlook.com live.com hotmail.com yahoo.com yandex.com.tr mail.yandex.com proton.me protonmail.com zoho.com mail.ru gmx.com',
  banka: 'ziraatbank.com.tr isbank.com.tr garantibbva.com.tr garanti.com.tr akbank.com yapikredi.com.tr halkbank.com.tr vakifbank.com.tr qnb.com.tr qnbfinansbank.com denizbank.com teb.com.tr ing.com.tr enpara.com kuveytturk.com.tr albaraka.com.tr turkiyefinans.com.tr sekerbank.com.tr odeabank.com.tr fibabanka.com.tr hsbc.com.tr ziraatkatilim.com.tr vakifkatilim.com.tr papara.com',
  kripto: 'binance.com btcturk.com paribu.com coinbase.com kraken.com okx.com bybit.com kucoin.com gate.io bitget.com trbinance.com',
  hosting: 'godaddy.com natro.com turhost.com isimtescil.net namecheap.com cloudflare.com hostinger.com hostinger.com.tr guzel.net.tr turkticaret.net ihs.com.tr hosting.com.tr alastyr.com veridyen.com radore.com',
  sunucu: 'digitalocean.com hetzner.com hetzner.cloud vultr.com linode.com contabo.com ovh.com ovhcloud.com aws.amazon.com signin.aws.amazon.com portal.azure.com',
  kimlik: 'turkiye.gov.tr',
};
const SITE_OF = new Map(Object.entries(SITES).flatMap(([t, l]) => l.split(' ').map(d => [d, t])));
function typeOf(url) {
  let u; try { u = new URL(url); } catch { return 'giris'; }
  if (!/^https?:$/.test(u.protocol)) return 'giris';
  if (u.hostname === 'localhost' || /^[\d.]+$/.test(u.hostname)) return /^(192\.168|10)\./.test(u.hostname) ? 'wifi' : ['8443', '8880', '2083', '2087'].includes(u.port) ? 'sunucu' : 'giris';
  if (['8443', '8880', '2087'].includes(u.port)) return 'sunucu'; if (u.port === '2083') return 'hosting'; // Plesk, WHM, cPanel
  for (let p = u.hostname.split('.'); p.length > 1; p.shift()) if (SITE_OF.has(p.join('.'))) return SITE_OF.get(p.join('.'));
  return 'giris';
}
// Bölümde karşılığı olmayan bilgi kaybolmaz, etiketli özel alana yazılır
function place(type, url, user, pass, otp) {
  const has = k => T[type][1].some(z => z[0] === k), f = {}, x = [];
  const put = (k, l, v) => { if (v) has(k) ? f[k] = v : x.push({ l, v }); };
  put('url', 'Adres', url); put('user', 'Kullanıcı adı', user); put(type === 'wifi' ? 'admin' : 'pass', 'Parola', pass); if (otp) x.push({ l: '2FA kurulum anahtarı', v: otp });
  return { type, f, x };
}
const sig = i => { const e = l => i.x.find(z => z.l === l)?.v || ''; return JSON.stringify([i.f.url || e('Adres'), i.f.user || e('Kullanıcı adı'), (i.type === 'wifi' ? i.f.admin : i.f.pass) || e('Parola')]); };
async function importCsv() {
  const b = await fileBytes(''); if (!b) return;
  let texts; try {
    if (b[0] === 0x50 && b[1] === 0x4b) { const z = unzip(b); texts = await Promise.all(z.names.filter(n => /\.csv$/i.test(n) && !/__MACOSX/.test(n)).map(z.text)); } // iPhone Safari zip verir
    else texts = [new TextDecoder().decode(b)];
  } catch (e) { return toast(e.message || 'Dosya okunamadı.'); }
  const seen = new Set(S.data.items.map(sig)), add = []; let ok = false, dup = 0;
  for (const t of texts) {
    const [head = [], ...rows] = parseCsv(t), c = Object.fromEntries(Object.entries(PASS_COLS).map(([k, l]) => [k, head.findIndex(x => l.includes(x.trim().toLowerCase()))]));
    if (c.u < 0 || c.p < 0) continue; ok = true;
    for (const r of rows) {
      const g = k => r[c[k]] || '', url = g('u'); if (!g('p')) continue;
      const it = place(typeOf(url), url, g('us'), g('p'), g('otp')), k = sig(it); if (seen.has(k)) { dup++; continue; } seen.add(k);
      let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
      add.push({ id: crypto.randomUUID(), ...it, title: g('n') || host || url || 'Adsız', note: g('no'), at: Date.now() });
    }
  }
  if (!ok) return toast('Bu dosyada şifre listesi bulunamadı. Tarayıcının verdiği CSV veya zip dosyasını seç.');
  if (!add.length) return toast(dup ? 'Dosyadaki şifrelerin hepsi zaten kayıtlı.' : 'Dosyada şifre yok.');
  const per = Object.keys(T).map(t => [T[t][0], add.filter(i => i.type === t).length]).filter(z => z[1]).map(z => `${z[0]}: ${z[1]}`).join(', ');
  if (!await ask(`${add.length} şifre aktarılsın mı?`, `Gidecekleri bölümler: ${per}. Tanınmayan siteler Giriş / Site bölümüne gider. Yanlış olanı sonra Düzenle’den değiştirebilirsin.`, 'Evet, aktar')) return;
  try { await commit(d => (d.items.push(...add), d.dirty += add.length, d)); go('hepsi'); toast(`${add.length} şifre aktarıldı${dup ? `, ${dup} tekrar atlandı` : ''}. İndirdiğin dosyayı şimdi sil.`); } catch (e) { toast(e.message); }
}
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; const b = document.getElementById('kur'); if (b) b.hidden = false; });
addEventListener('appinstalled', () => gate(h('h1', {}, 'Kasa kuruldu'), h('p', {}, 'Bu sekmeyi kapat ve Kasa simgesine dokunarak aç.')));
if (web) navigator.serviceWorker?.register('sw.js').then(r => { let t = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - t > 6e5) { t = Date.now(); r.update().catch(() => {}); } }); }).catch(() => toast('Çevrimdışı kullanım hazırlanamadı.'));
function install() { // iPhone'da ana ekran uygulamasının deposu Safari'den ayrıdır: önce kur, sonra kasa oluştur
  gate(h('h1', {}, 'Kasa’yı telefonuna kur'), h('p', {}, isIOS ? 'Safari’de Paylaş düğmesine dokun, Ana Ekrana Ekle’yi seç. Sonra Kasa’yı ana ekrandaki simgesinden aç.'
      : 'Aşağıdaki düğmeye dokun. Düğme görünmüyorsa Chrome menüsünden Ana ekrana ekle’yi seç.'),
    h('div', { className: 'row' }, h('button', { type: 'button', id: 'kur', className: 'main', hidden: !installer, onclick: () => installer?.prompt() }, 'Telefona kur'), !isIOS && btn('Kurmadan devam et', welcome)));
}
async function boot() {
  if (self !== top) return gate(h('h1', {}, 'Kasa başka bir sayfanın içinde açılamaz'));
  if (!globalThis.crypto?.subtle) return gate(h('h1', {}, 'Bu tarayıcı desteklenmiyor'), h('p', {}, 'Güncel bir Chrome, Edge veya Firefox ile aç.'));
  let s; try { s = await load(); } catch (e) { return gate(h('h1', {}, 'Kasa okunamadı'), h('p', {}, `${e.message} Kasan silinmedi, sayfayı yenile.`), btn('Yenile', () => location.reload(), 'main')); }
  if (!s) return web && matchMedia('(pointer: coarse)').matches && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone ? install() : welcome();
  try { unlock(checkVault(s)); }
  catch { gate(h('h1', {}, 'Kasa verisi okunamıyor'), h('p', {}, 'Son yedeğini geri yükleyebilirsin.'), btn('Yedekten geri yükle', restore, 'main')); }
}
boot();
