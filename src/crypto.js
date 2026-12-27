// Kasa biçimi v1. Rastgele veri anahtarı (DEK) kayıtları AES-256-GCM ile şifreler.
// DEK iki ayrı kilitle saklanır: ana parola (Argon2id) ve kurtarma anahtarı (HKDF).
const enc = new TextEncoder(), dec = new TextDecoder();
const KDF = { m: 131072, t: 3, p: 1 }; // 128 MiB
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const B32 = 'ABCDEFGHJKMNPQRSTVWXYZ0123456789';
const aes = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function seal(key, bytes, aad) {
  const iv = rnd(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(aad) }, key, bytes);
  return { iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}
async function unseal(key, box, aad) {
  return new Uint8Array(await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: un64(box.iv), additionalData: enc.encode(aad) }, key, un64(box.ct)));
}
const pwAad = k => `kasa1|pw|${k.m}|${k.t}|${k.p}|${k.salt}`;
async function pwKey(password, k) {
  const raw = await hashwasm.argon2id({ password: password.normalize('NFKC'), salt: un64(k.salt),
    memorySize: k.m, iterations: k.t, parallelism: k.p, hashLength: 32, outputType: 'binary' });
  const key = await aes(raw); raw.fill(0); return key;
}
const cleanRec = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
async function recKey(code) {
  const base = await crypto.subtle.importKey('raw', enc.encode(cleanRec(code)), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode('kasa1|rec') },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
// 32 karakter x 5 bit = 160 bit
const newRecovery = () => [...rnd(32)].map(x => B32[x & 31]).join('').match(/.{4}/g).join('-');

async function sealData(dek, data) {
  let s = enc.encode(JSON.stringify(data));
  const padded = new Uint8Array(Math.ceil((s.length + 1) / 4096) * 4096).fill(32); // boyut sızmasın
  padded.set(s);
  return seal(dek, padded, 'kasa1|data');
}
async function createVault(password, data) {
  const kdf = { ...KDF, salt: b64(rnd(16)) }, raw = rnd(32), recovery = newRecovery();
  const pw = await seal(await pwKey(password, kdf), raw, pwAad(kdf));
  const rec = await seal(await recKey(recovery), raw, 'kasa1|rec');
  const dek = await aes(raw); raw.fill(0);
  return { vault: { app: 'kasa', v: 1, kdf, pw, rec, data: await sealData(dek, data) }, dek, recovery };
}
function checkVault(v) {
  const box = b => b && typeof b.iv === 'string' && typeof b.ct === 'string';
  const k = v?.kdf;
  if (v?.app !== 'kasa' || v.v !== 1 || !box(v.pw) || !box(v.rec) || !box(v.data) || typeof k?.salt !== 'string' ||
      !(k.m >= 65536 && k.m <= 1048576 && k.t >= 2 && k.t <= 10 && k.p >= 1 && k.p <= 4)) throw Error('Bu dosya geçerli bir Kasa yedeği değil.');
  return v;
}
const openData = async (dek, vault) => JSON.parse(dec.decode(await unseal(dek, vault.data, 'kasa1|data')));
async function openVault(vault, secret) {
  let raw, via = 'pw';
  if (cleanRec(secret).length === 32) {
    try { raw = await unseal(await recKey(secret), vault.rec, 'kasa1|rec'); via = 'rec'; } catch {}
  }
  if (!raw) {
    const key = await pwKey(secret, vault.kdf);
    try { raw = await unseal(key, vault.pw, pwAad(vault.kdf)); } catch { throw Error('Parola yanlış.'); }
  }
  const dek = await aes(raw); raw.fill(0);
  let data;
  try { data = await openData(dek, vault); }
  catch { throw Error('Kasa dosyası bozulmuş. Son yedeğini geri yükle.'); }
  return { dek, data, via };
}
// Yanlılık olmadan 0..n-1
function pick(n) { const lim = 256 - 256 % n; let x; do x = rnd(1)[0]; while (x >= lim); return x % n; }
function genPassword(len, symbols) {
  const sets = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789'];
  if (symbols) sets.push('!@#$%&*()-_=+?.');
  const all = sets.join('');
  for (;;) {
    const s = Array.from({ length: len }, () => all[pick(all.length)]).join('');
    if (sets.every(q => [...s].some(c => q.includes(c)))) return s;
  }
}
// 4 kelime x 3 hece, hece başına 80 seçenek: yaklaşık 76 bit
function genPhrase() {
  const syl = () => 'bcdfgklmnprstvyz'[pick(16)] + 'aeiou'[pick(5)];
  return Array.from({ length: 4 }, () => syl() + syl() + syl()).join('-');
}
