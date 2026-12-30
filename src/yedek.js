// --- Sunucudaki günlük yedekler ve kurtarma e-postası ---
// Sunucu her günün son halini şifreli saklar; açma ve karşılaştırma yalnızca bu cihazda yapılır.
const gunAdi = g => new Date(g + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const sade = i => { const { at, del, ...x } = i; return JSON.stringify(byKey({ ...x, f: byKey(Object.fromEntries(Object.entries(x.f || {}).filter(e => e[1] !== ''))) })); };
const weekly = () => { if (S?.data.sync) api('postala', S.data.sync.code).catch(() => {}); };

function diffDay(old) { // o günkü halden bugün eksik veya farklı olanlar
  const now = new Map(S.data.items.map(i => [i.id, i]));
  return { lost: old.items.filter(i => !now.has(i.id)), diff: old.items.filter(i => now.has(i.id) && sade(now.get(i.id)) !== sade(i)) };
}
function bringBack(d, list) {
  const t = Date.now(), ids = new Map();
  for (const x of list) {
    const it = structuredClone(x), i = d.items.findIndex(z => z.id === x.id); it.at = Math.max(t, (d.gone?.[x.id] || 0) + 1, (d.wiped?.[x.id] || 0) + 1);
    if (i >= 0) { // şimdiki hali çöpe gider; dönen kayıt yeni kimlik alır ki eşitleme ikisini karıştırmasın
      const [cur0] = d.items.splice(i, 1), del = Math.max(t, cur0.at + 1); it.id = crypto.randomUUID(); ids.set(x.id, it.id);
      (d.trash ||= []).push({ ...cur0, del }); (d.gone ||= {})[x.id] = del;
    } else { d.trash = (d.trash || []).filter(z => z.id !== x.id); delete d.gone?.[x.id]; }
    d.items.push(it);
  }
  for (const i of d.items) if (ids.has(i.cust)) { i.cust = ids.get(i.cust); i.at = Math.max(t, i.at + 1); }
  d.dirty += list.length; return d;
}
async function openDay(g) {
  try {
    const v = checkVault(JSON.parse((await api('gun', S.data.sync.code, { gun: g })).veri)); let old;
    try { old = await openData(S.dek, v); } catch { throw Error('Bu yedek eski ana parolayla şifrelenmiş, açılamıyor.'); }
    const { lost, diff } = diffDay(old), rows = [];
    if (!lost.length && !diff.length) return toast('O günden beri eksilen veya değişen kayıt yok.');
    const list = (t, why, l, on) => l.length ? [h('h3', {}, `${t} (${l.length})`), h('p', { className: 'mut' }, why), ...l.map(i => { const c = h('input', { type: 'checkbox', checked: on }); rows.push([i, c]); return h('div', { className: 'pickrow' }, h('label', {}, c, h('span', {}, `${i.title}, ${T[i.type]?.[0] || 'Kayıt'}`))); })] : [];
    askForm(gunAdi(g), [...list('Şimdi olmayanlar', 'O gün vardı, sonra silindi.', lost, true), ...list('Sonradan değişenler', 'İşaretlersen o günkü hali gelir, şimdiki hali çöp kutusuna gider.', diff, false)], 'İşaretlileri geri getir', async () => {
      const pick = rows.filter(r => r[1].checked).map(r => r[0]); if (!pick.length) throw Error('En az bir kayıt işaretle.');
      await commit(d => bringBack(d, pick)); draw(); toast(`${pick.length} kayıt geri geldi.`);
    });
  } catch (e) { toast(e.message); }
}
function serverCard() {
  if (!web) return null;
  const box = h('div'), code = S.data.sync?.code;
  if (!code) return h('section', {}, h('h3', {}, 'Sunucu yedeği ve kurtarma e-postası'), h('p', { className: 'mut' }, 'Son 30 günü sunucun saklar, her hafta e-postana şifreli yedek gelir. Önce Cihaz eşitlemeyi aç.'));
  const load = async () => { try { paintIt(await api('durum', code)); } catch (e) { box.replaceChildren(h('section', {}, h('h3', {}, 'Sunucu yedeği'), h('p', { className: 'mut', role: 'status' }, e.message), h('div', { className: 'row' }, btn('Yeniden dene', load)))); } };
  const step = async (is, body, msg) => { try { await api(is, code, body); toast(msg); } catch (e) { toast(e.message); } await load(); };
  const paintIt = s => {
    const sel = h('select', {}, s.gunler.map(g => h('option', { value: g }, gunAdi(g)))), p = s.posta;
    const mail = h('input', { type: 'email', autocomplete: 'email', inputMode: 'email', placeholder: 'ornek@gmail.com' }), kod = h('input', { inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 6 });
    const ga = h('input', { type: 'email', autocomplete: 'off', placeholder: 'kasa@alanadin.com' }), gp = secretIn(), gs = h('input', { autocomplete: 'off', autocapitalize: 'none', spellcheck: false, value: 'localhost' });
    const sender = s.gonderen ? h('p', { className: 'mut' }, `E-postalar ${s.gonderen} kutusundan gönderiliyor. `, btn('Kutuyu kaldır', () => step('gonderen', { adres: null }, 'Gönderen kutu kaldırıldı.'), 'bad'))
      : h('details', { className: 'sender' }, h('summary', {}, 'Gönderen posta kutusu ekle', icon('chevron-right')), h('p', { className: 'mut' }, 'Kod gelmiyorsa gerekir. Plesk’te Kasa için ayrı bir posta kutusu aç, adresini ve parolasını yaz. Gmail parolanı yazma.'),
        form([h('label', {}, 'Kutunun adresi', ga), h('label', {}, 'Kutunun parolası', withShow(gp)), h('label', {}, 'Posta sunucusu', gs)], 'Kutuyu kaydet', async () => { await api('gonderen', code, { adres: ga.value.trim(), parola: gp.value, sunucu: gs.value.trim().toLowerCase() }); toast('Kaydedildi. Şimdi kodu yeniden iste.'); await load(); }));
    const drop = () => btn('E-postayı kaldır', () => step('posta', { adres: null }, 'E-posta kaldırıldı.'), 'bad');
    box.replaceChildren(h('section', {}, h('h3', {}, 'Sunucudaki günlük yedek'), h('p', { className: 'mut' }, s.gunler.length ? 'Son 30 günün her biri için bir kopya durur. Yanlışlıkla sildiğin veya bozduğun kaydı o günden geri getir.' : 'İlk yedek, bir sonraki değişikliğinde kendiliğinden alınır.'),
        s.gunler.length > 0 && h('label', {}, 'Gün', sel), s.gunler.length > 0 && h('div', { className: 'row' }, btn('Bu günü aç', () => openDay(sel.value), 'main'))),
      h('section', {}, h('h3', {}, 'Kurtarma e-postası'),
        !p ? h('p', { className: 'mut' }, 'Her hafta e-postana şifreli yedek gelir. Telefonun kaybolursa o dosyayla kasanı geri açarsın.') : p.onay ? h('p', { className: 'mut' }, `${p.adres} adresine ${p.son ? `en son ${new Date(p.son).toLocaleDateString('tr-TR')} günü gönderildi.` : 'henüz gönderilmedi.'}${p.hata ? ' Son deneme başarısız oldu, yarın yeniden denenecek.' : ''}`) : h('p', { className: 'mut' }, `${p.adres} adresine 6 haneli kod gönderdik. Gelmediyse gereksiz kutusuna bak.`),
        !p ? form([h('label', {}, 'E-posta adresin', mail)], 'Kod gönder', async () => { await api('posta', code, { adres: mail.value.trim() }); toast('Kod gönderildi.'); await load(); })
          : p.onay ? h('div', { className: 'row' }, btn('Şimdi gönder', () => step('postala', { simdi: true }, 'Yedek e-postana gönderildi.'), 'main'), drop())
            : [form([h('label', {}, 'E-postana gelen kod', kod)], 'Onayla', async () => { await api('onay', code, { kod: kod.value.trim() }); await step('postala', { simdi: true }, 'Onaylandı, ilk yedek gönderildi.'); }), h('div', { className: 'row' }, drop())],
        sender, h('p', { className: 'how warn' }, 'E-posta tek başına kasayı açmaz. Ana parolan veya kâğıttaki kurtarma anahtarın yine gerekir, ikisini de kaybetme.')));
  };
  box.append(h('p', { className: 'mut' }, 'Yükleniyor…')); load(); return box;
}
