// --- Eşitleme (yalnızca web sürümü) ---
// Sunucu şifreli dosyayı ve sıra numarasını tutar. Birleştirme cihazda, açık veriyle yapılır.
const web = location.protocol !== 'file:';
const NET = { kod: 'Eşitleme kodu geçersiz.', bos: 'Sunucuda kasa yok.', dolu: 'Bu sunucuda zaten bir kasa var. Diğer cihazındaki eşitleme koduyla bağlan.', klasor: 'Sunucu veri klasörünü oluşturamadı. Klasör yazma iznini kontrol et.', sqlite: 'Sunucuda SQLite kapalı. Plesk PHP ayarlarından pdo_sqlite eklentisini aç.', buyuk: 'Kasa sunucu için çok büyük.', posta: 'Sunucu e-posta gönderemedi. Aşağıdan gönderen posta kutusu ekle.', adres: 'E-posta adresi geçersiz.', yanlis: 'Kod yanlış veya süresi doldu. E-postayı kaldırıp yeniden kod iste.', bekle: 'Az önce gönderildi. Bir dakika sonra yeniden dene.', gunyok: 'O günün yedeği artık yok.' };
let prevDek = null; // parola bu oturumda değiştiyse sunucudaki eski kopyayı açmak için
let net = { rev: null, remote: null, wrap: null }, netBusy = null, netAgain = false, netTimer = null, netState = { t: 0, err: '', need: null };
async function api(is, code, body = {}) {
  let r; try {
    r = await fetch('api.php', { method: 'POST', cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(['posta', 'postala'].includes(is) ? 60000 : 15000), headers: { 'Content-Type': 'application/json', 'X-Kasa-Kod': cleanRec(code) }, body: JSON.stringify({ is, ...body }) });
  } catch { throw Object.assign(Error('İnternet yok veya sunucuya ulaşılamıyor.'), { net: 'yok' }); }
  let j; try { j = await r.json(); } catch { throw Error('Sunucu beklenen cevabı vermedi. PHP açık mı, api.php yüklendi mi?'); }
  if (!r.ok || j.hata) throw Object.assign(Error((NET[j.hata] || 'Sunucuda bir hata oluştu.') + (typeof j.neden === 'string' ? ` Neden: ${j.neden.slice(0, 220)}` : '')), { net: j.hata });
  return j;
}
const byId = l => [...l].sort((a, b) => a.id < b.id ? -1 : 1), byKey = o => Object.entries(o || {}).sort((a, b) => a[0] < b[0] ? -1 : 1);
const norm = d => JSON.stringify([byId(d.items), byId((d.trash || []).filter(x => left30(x.del))), byKey(d.gone), byKey(d.wiped)]);
// Aynı kayıt iki yerde değiştiyse alanlarda en yeni hali kalır, ödeme ve giderler ise birleşir
const keyOf = q => q.id || [q.d, q.n, q.t || ''].join('|');
function joinItem(a, b) {
  if (JSON.stringify(a) === JSON.stringify(b)) return a;
  const [n, o] = a.at >= b.at ? [a, b] : [b, a]; if (n.type !== 'musteri') return n;
  const rm = [...new Set([...(n.rm || []), ...(o.rm || [])])], x = structuredClone(n); let ch = rm.length > (n.rm || []).length, pays = false;
  for (const k of ['pay', 'out']) {
    if (k === 'pay' && !rawOwed(x)) for (const q of o.pay || []) // aynı ödeme iki cihazda da işlenmiş: bir kez say
      if (q.id && !rm.includes(q.id) && !x.pay?.some(z => z.id === q.id) && x.pay?.some(z => z.id !== q.id && !(o.pay || []).some(w => w.id === z.id) && z.d === q.d && z.n === q.n && z.p === q.p && z.c === q.c)) { rm.push(q.id); ch = true; }
    const mine = new Set((x[k] || []).map(keyOf)), add = (o[k] || []).filter(q => !mine.has(keyOf(q)) && !rm.includes(q.id)), cut = (x[k] || []).filter(q => q.id && rm.includes(q.id));
    if (!add.length && !cut.length) continue; ch = true;
    x[k] = [...(x[k] || []).filter(q => !cut.includes(q)), ...structuredClone(add)].sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : keyOf(p) < keyOf(q) ? -1 : 1);
    if (k === 'pay') { pays = true; const old = q => q.p !== undefined && q.p !== cur(x) ? q.n : 0; x.debt = Math.max(0, r2((x.debt || 0) - add.reduce((s, q) => s + old(q), 0) + cut.reduce((s, q) => s + old(q), 0))); }
  }
  if (!ch) return n;
  if (rm.length) x.rm = rm; if (pays) x.f.paid = rawOwed(x) ? 'Bekliyor' : 'Ödendi';
  x.at = n.at + 1; return x;
}
function mergeData(d, r) { // aynı kaydın en yeni hali kalır, silinen geri gelmez
  const gone = { ...(d.gone || {}) }, all = new Map(d.items.map(i => [i.id, i]));
  for (const [id, at] of Object.entries(r.gone || {})) gone[id] = Math.max(at, gone[id] || 0);
  for (const i of r.items) all.set(i.id, all.has(i.id) ? joinItem(all.get(i.id), i) : i);
  const dead = i => gone[i.id] >= i.at, wiped = { ...(d.wiped || {}) }, bin = new Map();
  for (const [id, at] of Object.entries(r.wiped || {})) wiped[id] = Math.max(at, wiped[id] || 0);
  d.items = [...all.values()].filter(i => !dead(i));
  const live = new Set(d.items.map(i => i.id));
  for (const x of [...[...all.values()].filter(dead).map(i => ({ ...i, del: gone[i.id] })), ...(d.trash || []), ...(r.trash || [])])
    if (!live.has(x.id) && !(wiped[x.id] >= x.del) && !(bin.get(x.id)?.at >= x.at)) bin.set(x.id, x);
  d.trash = [...bin.values()]; d.gone = gone; d.wiped = wiped; return d;
}
function syncSoon(ms = 1200) { if (web && S?.data.sync) { clearTimeout(netTimer); netTimer = setTimeout(() => { netTimer = null; sync(); }, ms); } }
function sync() {
  if (!web || !S?.data.sync) return Promise.resolve();
  if (netBusy) { netAgain = true; return netBusy; }
  return netBusy = (async () => {
    try { do { netAgain = false; await syncOnce(); } while (netAgain && S); netState = { t: Date.now(), err: '', need: null }; }
    catch (e) { netState = { ...netState, err: e.message, need: e.need || null }; }
    finally { netBusy = null; if (S && appEl?.isConnected) { drawNav(); showNet(); } }
  })();
}
async function syncOnce() {
  for (let n = 0; n < 5; n++) {
    const code = S.data.sync.code, r = await api('al', code, { rev: net.rev }); if (!S?.data.sync) return;
    if (r.veri) {
      const v = checkVault(JSON.parse(r.veri)); let d;
      try { d = await openData(S.dek, v).catch(e => { if (prevDek) return openData(prevDek, v); throw e; }); } catch { throw Object.assign(Error('Ana parola başka bir cihazda değişmiş.'), { need: v }); }
      if (!S) return;
      if (norm(mergeData(structuredClone(S.data), d)) !== norm(S.data)) { await commit(x => mergeData(x, d)); refresh(); }
      net.remote = norm(d); net.wrap = v.pw.ct;
    }
    net.rev = r.rev; await busy.catch(() => {}); if (!S?.data.sync) return;
    const mine = norm(S.data), vault = S.vault;
    if (mine === net.remote && vault.pw.ct === net.wrap) return syncCal();
    try { const k = await api('koy', code, { rev: net.rev, veri: JSON.stringify(vault) }); net.rev = k.rev; if (k.posta) weekly(); net.remote = mine; net.wrap = vault.pw.ct; }
    catch (e) { if (e.net !== 'eski') throw e; continue; }
    return syncCal();
  }
  throw Error('Eşitleme tamamlanamadı, birazdan yeniden denenecek.');
}
function refresh() { // kullanıcı yazarken ekranını bozma
  if (!appEl?.isConnected) return;
  if (detEl.querySelector('.edit') || document.querySelector('dialog') || (detEl.contains(document.activeElement) && document.activeElement.matches('input,select'))) return draw();
  const y = detEl.scrollTop;
  if (S.sel && S.data.items.some(i => i.id === S.sel)) { drawNav(); view(S.sel); } else if (S.sel) back(); else go(S.cat);
  detEl.scrollTop = y;
}
// Sunucudaki kasayı bu cihazın kasası yap; bu cihazdaki kayıtlar içine eklenir
async function adopt(vault, secret, code) {
  const r = await openVault(vault, secret); await netBusy; await busy.catch(() => {}); const mine = S?.data;
  const data = mine ? mergeData(structuredClone(r.data), mine) : r.data;
  data.sync = { code: cleanRec(code) };
  if (r.via === 'rec') { S = null; prevDek = r.dek; return newPassword('Yeni ana parola belirle', 'Kurtarma anahtarıyla açıldı. Kasa yeni bir anahtarla baştan şifrelenecek.', 'Parolayı değiştir', data); }
  const next = { ...vault, data: await sealData(r.dek, data) };
  await store(next); navigator.storage?.persist?.(); enter(next, r.dek, data); toast('Bağlandı. Kayıtlar artık eşitleniyor.');
}
function connect() {
  const c = h('input', { autocomplete: 'off', autocapitalize: 'characters', spellcheck: false }), p = secretIn();
  gate(h('h1', {}, 'Diğer cihaza bağlan'), h('p', { className: 'mut' }, 'Diğer cihazda Ayarlar, Otomatik eşitleme bölümünden kodu al.' + (S ? ' Bundan sonra bu cihaz da diğerinin ana parolasıyla açılır.' : '')),
    form([h('label', {}, 'Eşitleme kodu', c), h('label', {}, 'Diğer cihazın ana parolası', withShow(p))], 'Bağlan', async () => {
      if (cleanRec(c.value).length !== 32) throw Error('Eşitleme kodu 32 karakter olmalı.');
      const r = await api('al', c.value, { rev: null }); if (!r.veri) throw Error('Diğer cihaz henüz eşitlenmemiş. Orada “Şimdi eşitle”ye bas.');
      await adopt(checkVault(JSON.parse(r.veri)), p.value, c.value);
    }), h('div', { className: 'row' }, btn('Vazgeç', () => S ? shell() : boot())));
}
function rejoin() { // ana parola başka cihazda değişti
  const p = secretIn(), v = netState.need, code = S.data.sync.code;
  gate(h('h1', {}, 'Ana parola değişmiş'), h('p', { className: 'mut' }, 'Diğer cihazda belirlediğin yeni ana parolayı yaz. Bu cihazdaki kayıtların korunur.'),
    form([h('label', {}, 'Yeni ana parola', withShow(p))], 'Devam et', () => adopt(v, p.value, code)), h('div', { className: 'row' }, btn('Vazgeç', shell)));
}
async function startSync() {
  const code = cleanRec(newRecovery());
  try {
    await commit(d => (d.sync = { code }, d));
    try { await api('kur', code); } catch (e) { await commit(d => { delete d.sync; return d; }); throw e; }
    net = { rev: null, remote: null, wrap: null }; await sync(); settings(); toast(netState.err || 'Eşitleme açıldı.');
  } catch (e) { toast(e.message); }
}
async function stopSync() {
  if (!await ask('Eşitleme kapatılsın mı?', 'Sunucudaki şifreli kopya, günlük yedekler ve kurtarma e-postası silinir. Bu cihazdaki kayıtların kalır, diğer cihazlar artık eşitlenmez.', 'Evet, kapat', true)) return;
  try {
    clearTimeout(netTimer); await netBusy;
    try { await api('sil', S.data.sync.code); calSent = null; } catch (e) { if (!['kod', 'bos'].includes(e.net)) throw e; }
    await commit(d => { delete d.sync; return d; }); netState = { t: 0, err: '', need: null }; go('ayar'); toast('Eşitleme kapatıldı.');
  } catch (e) { toast(e.message); }
}
let netEl = null;
function showNet() { if (netEl?.isConnected) netEl.textContent = netState.err || (netState.t ? `Son eşitleme: ${new Date(netState.t).toLocaleString('tr-TR')}` : 'Henüz eşitlenmedi.'); }
function syncCard() {
  if (!web) return null;
  const s = S.data.sync; if (!s) return h('section', {}, h('h3', {}, 'Otomatik eşitleme'), h('p', { className: 'mut' }, 'Telefon ve bilgisayar aynı kayıtları gösterir. Kayıtlar cihazdan şifrelenmiş olarak çıkar, sunucu içeriğini okuyamaz.'),
    h('div', { className: 'row' }, btn('Eşitlemeyi başlat', startSync, 'main'), btn('Diğer cihaza bağlan', connect)));
  const nice = s.code.match(/.{4}/g).join('-'), v = h('div', { className: 'val mono' }, '••••••••••');
  netEl = h('p', { className: 'mut', role: 'status' }); queueMicrotask(showNet);
  return h('section', {}, h('h3', {}, 'Otomatik eşitleme açık'), netEl,
    h('div', { className: 'field' }, h('div', {}, h('div', { className: 'mut' }, 'Eşitleme kodu'), v), eye(on => { v.textContent = on ? nice : '••••••••••'; }), ibtn('Kopyala: Eşitleme kodu', 'copy', () => copy(nice))),
    h('p', { className: 'mut' }, 'Diğer cihazda bu adresi aç, “Diğer cihaza bağlan”ı seç, bu kodu ve ana parolanı yaz.'),
    h('div', { className: 'row' }, btn('Şimdi eşitle', async () => { await sync(); toast(netState.err || 'Eşitlendi.'); }, 'main'), btn('Eşitlemeyi kapat', stopSync, 'bad')));
}
addEventListener('online', () => syncSoon(0));
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncSoon(0); });
setInterval(() => { if (!document.hidden) syncSoon(0); }, 45000);
