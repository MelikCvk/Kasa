# Kasa

Çevrimdışı çalışan kişisel şifre kasası ve web sitesi müşteri takibi.
Veriler yalnızca cihazda, ana parolayla şifrelenmiş olarak durur. Eşitleme açılırsa sunucuya yalnızca şifrelenmiş kopya gider.

## Dosyalar
- `src/`: kaynak kod. Değişiklik burada yapılır.
- `kasa.html`: bilgisayar sürümü (derleme çıktısı).
- `src/api.php`: eşitleme sunucusu (PHP + SQLite). Yalnızca şifreli kasa dosyasını saklar.
- `telefon/`: sunucuya yüklenecek telefon sürümü (derleme çıktısı).

## Derleme ve test
    npm ci
    npm run build
    node test.mjs && node test-telefon.mjs && node test-yeni.mjs && node test-depo.mjs && node test-mobil.mjs && node test-esitleme.mjs && node test-ozellik.mjs && node test-rapor.mjs && node test-panel.mjs && node test-urun.mjs && node test-masraf.mjs && node test-yedek.mjs && node test-posta.mjs

Testler için Playwright ve Chromium gerekir.

## Sunucuya kurulum
1. Kasa için ayrı bir alt alan adı aç ve SSL'i etkinleştir. HTTPS olmadan çalışmaz.
2. `telefon/` klasörünün içindekileri (`.htaccess` dahil) alt alan adının kök klasörüne yükle.
3. PHP 8.1 veya üstü ve `pdo_sqlite` gerekir. Veritabanı web klasörünün bir üstündeki `kasa-veri/kasa.sqlite` dosyasında oluşur.
4. Yalnızca `telefon/` içindekileri yükle. `.git` klasörünü sunucuya koyma.

## Plesk Git ile otomatik kurulum
`yayin` dalında yalnızca `telefon/` içeriği vardır. Plesk > Git > uzak depo olarak bu depoyu, dal olarak `yayin` seç, alt alan adının kök klasörüne dağıt.
Güncellemek için: `git subtree push --prefix telefon origin yayin`

Windows (IIS) sunucuda `.htaccess` etkisizdir, ayrıca bir ayar gerekmez.

## Sunucu yedeği ve kurtarma e-postası
Sunucu her günün son şifreli halini 30 gün saklar. Onaylanan e-posta adresine haftada bir şifreli yedek gider. E-posta önce PHP `mail()`, o kapalıysa sunucunun yerel posta servisi (127.0.0.1) ile gider. İkisi de olmazsa Ayarlar'dan gönderen posta kutusu eklenir; parolası eşitleme koduyla şifreli saklanır.

## Asla depoya koyma
Yedek (`.kasa`), parola listesi (`.csv`), sunucu şifresi veya kurtarma anahtarı.
