# Kasa

Çevrimdışı çalışan kişisel şifre kasası ve web sitesi müşteri takibi.
Veriler yalnızca cihazda, ana parolayla şifrelenmiş olarak durur. Sunucu sadece uygulama dosyalarını sunar.

## Dosyalar
- `src/`: kaynak kod. Değişiklik burada yapılır.
- `kasa.html`: bilgisayar sürümü (derleme çıktısı).
- `telefon/`: sunucuya yüklenecek telefon sürümü (derleme çıktısı).

## Derleme ve test
    npm ci
    npm run build
    node test.mjs && node test-telefon.mjs && node test-yeni.mjs && node test-depo.mjs && node test-mobil.mjs

Testler için Playwright ve Chromium gerekir.

## Sunucuya kurulum
1. Kasa için ayrı bir alt alan adı aç ve SSL'i etkinleştir. HTTPS olmadan çalışmaz.
2. `telefon/` klasörünün içindekileri (`.htaccess` dahil) alt alan adının kök klasörüne yükle.
3. Yalnızca `telefon/` içindekileri yükle. `.git` klasörünü sunucuya koyma.

## Asla depoya koyma
Yedek (`.kasa`), parola listesi (`.csv`), sunucu şifresi veya kurtarma anahtarı.
