// --- Parmak izi / yüz ile açma (WebAuthn PRF) ---
// Cihazın güvenli çipi, parmak izi okununca sabit bir gizli değer üretir. Veri anahtarı onunla sarılıp yalnızca bu cihazda saklanır.
const BIO_DAYS = 14; // ana parola unutulmasın diye bu aralıkla yine sorulur
async function devKey(put) { // undefined: oku, null: sil, nesne: yaz
  const db = await openDb();
  try { return await new Promise((ok, no) => { const t = db.transaction('kasa', put === undefined ? 'readonly' : 'readwrite'), o = t.objectStore('kasa'); const g = put === undefined ? o.get('bio') : put ? o.put(put, 'bio') : o.delete('bio'); t.oncomplete = () => ok(g.result); t.onabort = () => no(Error('Cihaz ayarı kaydedilemedi.')); }); }
  finally { db.close(); }
}
const bioTouch = () => { if (web) devKey().then(b => b && devKey({ ...b, t: Date.now() })).catch(() => {}); };
async function prfKey(id, salt) {
  let c; try { c = await navigator.credentials.get({ publicKey: { challenge: rnd(32), userVerification: 'required', timeout: 60000, allowCredentials: [{ type: 'public-key', id }], extensions: { prf: { eval: { first: salt } } } } }); }
  catch { throw Error('Parmak izi veya yüz doğrulanamadı.'); }
  const out = c.getClientExtensionResults().prf?.results?.first; if (!out) throw Error('Bu cihaz parmak iziyle güvenli açmayı desteklemiyor.');
  const base = await crypto.subtle.importKey('raw', out, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode('kasa1|bio') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function bioOn(password) {
  const k = await pwKey(password, S.vault.kdf); let raw;
  try { raw = await unseal(k, S.vault.pw, pwAad(S.vault.kdf)); } catch { throw Error('Parola yanlış.'); }
  let c; try {
    c = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'Kasa' }, user: { id: rnd(16), name: 'Kasa', displayName: 'Kasa' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000, extensions: { prf: {} } } });
  } catch { throw Error('Parmak izi veya yüz tanıma kurulamadı. Telefonunda ekran kilidi açık olmalı.'); }
  if (!c.getClientExtensionResults().prf?.enabled) throw Error('Bu cihaz parmak iziyle güvenli açmayı desteklemiyor.');
  const id = new Uint8Array(c.rawId), salt = rnd(32), box = await seal(await prfKey(id, salt), raw, 'kasa1|bio'); raw.fill(0);
  await devKey({ id, salt, box, t: Date.now() });
}
async function bioButton(vault) {
  if (!web) return;
  const b = await devKey().catch(() => null), f = root.querySelector('.gate form'); if (!b || !f?.isConnected || S) return;
  if (Date.now() - b.t > BIO_DAYS * 864e5) return f.before(h('p', { className: 'mut' }, `${BIO_DAYS} gündür ana parolanı yazmadın. Unutmaman için bu sefer parolayla aç.`));
  const err = h('p', { className: 'err', role: 'alert' });
  f.before(tbtn('Parmak izi veya yüz ile aç', 'fingerprint', async () => {
    err.textContent = '';
    try {
      vault = checkVault(await load() ?? vault);
      const raw = await unseal(await prfKey(b.id, b.salt), b.box, 'kasa1|bio'), dek = await aes(raw); raw.fill(0);
      let data; try { data = await openData(dek, vault); } catch { await devKey(null); throw Error('Ana parola değişmiş. Yeni parolayla aç, sonra parmak izini yeniden kur.'); }
      enter(vault, dek, data, true);
    } catch (e) { err.textContent = e.message; }
  }, 'wide'), err);
}
function bioCard() {
  if (!web || !globalThis.PublicKeyCredential) return null;
  const box = h('section', { hidden: true });
  (async () => {
    const on = await devKey(); if (!on && !await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) return;
    box.append(h('h3', {}, 'Parmak izi veya yüz ile aç'), h('p', { className: 'mut' }, on ? `Açık. ${BIO_DAYS} günde bir ana parolan yine sorulur.` : 'Yalnızca bu cihazda çalışır. Telefonunun ekran kilidini açabilen kişi kasayı da açabilir.'),
      h('div', { className: 'row' }, on ? btn('Kapat', async () => { await devKey(null); settings(); toast('Kapatıldı.'); }, 'bad') : btn('Kur', () => {
        const p = secretIn(); askForm('Parmak izini kur', [h('label', {}, 'Ana parolanı doğrula', withShow(p))], 'Devam et', async () => { await bioOn(p.value); settings(); toast('Kuruldu. Sonraki açılışta kullanabilirsin.'); });
      })));
    box.hidden = false;
  })().catch(() => {});
  return box;
}
