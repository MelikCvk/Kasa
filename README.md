# Kasa

Çevrimdışı çalışan kişisel şifre kasası ve web sitesi müşteri takibi.
Veriler yalnızca cihazda, ana parolayla şifrelenmiş olarak durur. Eşitleme açılırsa sunucuya yalnızca şifrelenmiş kopya gider.

## Nereyi değiştireceğim?

Dosya ve satırı gösterir; bağlantıya basınca GitHub o satırı açar. Burada yoksa ekranda gördüğünüz yazıyı sayfada aratın (Ctrl+F): [Satır satır harita](#satır-satır-harita) bütün ekranları, tabloları ve işlemleri listeler.

| Değiştirmek istediğim | Yeri |
|---|---|
| Renkler (gündüz ve gece) | [style.css:1](src/style.css#L1 ":root{color-scheme") |
| Kayıt türleri ve alanları (müşteri, giriş, kart...) | [app.js:3](src/app.js#L3 "const T = {") |
| Ödeme dönemleri | [app.js:2](src/app.js#L2 "const PERIOD") |
| Kayıt türlerinin simgeleri | [app.js:38](src/app.js#L38 "const IC = {") |
| Açılış ekranı (Panel) | `src/panel.js` |
| Sol menü | [app.js:303](src/app.js#L303 "function drawNav(") |
| Kayıt listesi | [app.js:329](src/app.js#L329 "function drawList(") |
| Kayıt sayfası | [app.js:350](src/app.js#L350 "function view(") |
| Kayıt ekleme ve düzenleme | [app.js:484](src/app.js#L484 "function edit(") |
| Müşteri üyeliği ve ödeme | [app.js:448](src/app.js#L448 "function member(") |
| Ödeme alma hesabı | [app.js:83](src/app.js#L83 "function takePay(") |
| WhatsApp mesajı | [app.js:396](src/app.js#L396 "function waText(") |
| Ayarlar ekranı | [app.js:563](src/app.js#L563 "function settings(") |
| Güvenlik denetimi ekranı | [app.js:554](src/app.js#L554 "function audit(") |
| Çöp kutusu | [app.js:426](src/app.js#L426 "function trash(") |
| Kilit ekranı | [app.js:235](src/app.js#L235 "function unlock(") |
| Otomatik kilit süresi | [app.js:159](src/app.js#L159 "const expired =") |
| Gelir gider raporu | [rapor.js:101](src/rapor.js#L101 "report") |
| Excel’den müşteri yükleme | [rapor.js:56](src/rapor.js#L56 "importCustomers") |
| Ürünler | `src/urun.js` |
| Şifreleme | `src/crypto.js` |
| Parmak izi ile açma | `src/bio.js` |
| Cihazlar arası eşitleme | `src/sync.js`, sunucusu `src/api.php` |
| E-posta gönderme | [api.php:39](src/api.php#L39 "function mektup(") |
| Uygulama adı, kısayollar ve simge | `build.mjs` |

### Hata nerede?

| Belirti | İlk bakılacak yer | Sonra |
|---|---|---|
| Değişiklik görünmüyor | `src/` değişti ama derlenmedi: `npm run build`; telefon sürümü için `yayin` dalı gönderilmeli | `build.mjs` |
| Kasa açılmıyor | Ana parola veya kurtarma anahtarı | [crypto.js:56](src/crypto.js#L56 "openVault") |
| Parmak izi çalışmıyor | Cihaz desteği, yeniden kurma | `src/bio.js` |
| Eşitleme olmuyor | HTTPS var mı, PHP’de `pdo_sqlite` açık mı, klasör yazma izni | `src/sync.js`, `src/api.php` |
| Kurtarma e-postası gelmiyor | PHP `mail()` kapalı olabilir; Ayarlar’dan gönderen kutusu ekleyin | [api.php:39](src/api.php#L39 "function mektup(") |
| Borç veya ödeme yanlış | Ödeme dönemi, bitiş tarihi | [app.js:81](src/app.js#L81 "const rawOwed") |
| Yedekten dönüş | Ayarlar > Sunucu yedekleri | `src/yedek.js` |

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

## Satır satır harita

Bu bölümü `python3 araclar/rehber.py` koddan yazar; elle düzenlenmez. Başlığa basınca açılır.

<details>
<summary><b>Ekrandaki yazılar: hangi satırda</b></summary>

<!-- otomatik:metinler src -->

| Dosya | Ekrandaki yazılar |
|---|---|
| [app.js](src/app.js#L1) | [Aylık](src/app.js#L2) · [3 aylık](src/app.js#L2) · [6 aylık](src/app.js#L2) · [Yıllık](src/app.js#L2) · [Tek seferlik](src/app.js#L2) · [Müşteri](src/app.js#L4) · [Yetkili kişi](src/app.js#L4) · [Telefon](src/app.js#L4) · [E-posta](src/app.js#L4) · [Web sitesi](src/app.js#L4) · [Paket / hizmet](src/app.js#L4) · [Başlangıç tarihi](src/app.js#L4) · [Bitiş tarihi](src/app.js#L4) · [Ödeme dönemi](src/app.js#L4) · [Ücret](src/app.js#L4) · [Para birimi](src/app.js#L4) · [Ödeme durumu](src/app.js#L4) · [Bekliyor](src/app.js#L4) · [Ödendi](src/app.js#L4) · [Müşteri durumu](src/app.js#L4) · [Aktif](src/app.js#L4) · [Artık müşterim değil](src/app.js#L4) · [Domain parası](src/app.js#L4) · [Sunucu parası](src/app.js#L4) · [Diğer masraf](src/app.js#L4) · [Yönetim paneli adresi](src/app.js#L4) · [Panel kullanıcı adı](src/app.js#L4) · [Panel parolası](src/app.js#L4) · [Hosting / FTP bilgileri](src/app.js#L4) · [Ürün](src/app.js#L5) · [Giriş / Site](src/app.js#L6) · [Adres](src/app.js#L6) · [Kullanıcı adı](src/app.js#L6) · [Parola](src/app.js#L6) · [2FA kurtarma kodları](src/app.js#L6) · [E-posta adresi](src/app.js#L7) · [Uygulama parolası](src/app.js#L7) · [Kurtarma e-postası / telefon](src/app.js#L7) · [IMAP / SMTP sunucusu](src/app.js#L7) · [Sosyal medya](src/app.js#L8) · [Profil adresi](src/app.js#L8) · [Bağlı e-posta / telefon](src/app.js#L8) · [Google](src/app.js#L9) · [Hesap](src/app.js#L9) · [Proje kimliği](src/app.js#L9) · [OAuth istemci kimliği](src/app.js#L9) · [OAuth istemci sırrı](src/app.js#L9) · [API anahtarı](src/app.js#L9) · [Servis hesabı JSON](src/app.js#L9) · [Yedek kodlar](src/app.js#L9) · [Panel adresi](src/app.js#L10) · [Anahtar kimliği](src/app.js#L10) · [Gizli anahtar](src/app.js#L10) · [Ortam (test / canlı)](src/app.js#L10) · [Sunucu / SSH](src/app.js#L11) · [IP / alan adı](src/app.js#L11) · [Port](src/app.js#L11) · [Kullanıcı](src/app.js#L11) · [SSH özel anahtarı](src/app.js#L11) · [Anahtar parolası](src/app.js#L11) · [Yönetim paneli](src/app.js#L11) · [Veritabanı](src/app.js#L12) · [Sunucu](src/app.js#L12) · [Veritabanı adı](src/app.js#L12) · [Bağlantı adresi](src/app.js#L12) · [Domain / Hosting](src/app.js#L13) · [Alan adı](src/app.js#L13) · [FTP bilgileri](src/app.js#L13) · [Yenileme tarihi](src/app.js#L13) · [Kredi kartı](src/app.js#L14) · [Banka](src/app.js#L14) · [Kart sahibi](src/app.js#L14) · [Kart numarası](src/app.js#L14) · [Son kullanma (AA/YY)](src/app.js#L14) · [Banka hesabı](src/app.js#L15) · [Müşteri numarası](src/app.js#L15) · [İnternet şifresi](src/app.js#L15) · [Kripto cüzdan](src/app.js#L16) · [Cüzdan / ağ](src/app.js#L16) · [Kurtarma kelimeleri](src/app.js#L16) · [Ağ adı](src/app.js#L17) · [Modem arayüzü](src/app.js#L17) · [Modem kullanıcısı](src/app.js#L17) · [Modem parolası](src/app.js#L17) · [Yazılım lisansı](src/app.js#L18) · [Lisans anahtarı](src/app.js#L18) · [Kayıtlı e-posta](src/app.js#L18) · [Kimlik / Resmî](src/app.js#L19) · [Ad soyad](src/app.js#L19) · [Belge / TC no](src/app.js#L19) · [Seri no](src/app.js#L19) · [Geçerlilik](src/app.js#L19) · [Güvenli not](src/app.js#L20) · [Not](src/app.js#L20) · [Vazgeç](src/app.js#L49) · [Göster](src/app.js#L59) · [Gizle](src/app.js#L60) · [Tarayıcı depolaması açılamadı.](src/app.js#L105) · [Kasa okunamadı.](src/app.js#L126) · [Kasa taşınamadı. Sayfayı yenile.](src/app.js#L135) · [Kopyalanamadı. Göster deyip elle seç.](src/app.js#L168) · [Kopyalandı. 30 saniye sonra panodan silinecek.](src/app.js#L170) · [Gündüz / gece görünümü](src/app.js#L186) · [Ana parola en az 14 karakter olmalı.](src/app.js#L196) · [Ana parola çok tekrarlı.](src/app.js#L197) · [Ana parola tahmin edilebilir bir kalıp içeriyor.](src/app.js#L198) · [Ana parola](src/app.js#L203) · [Ana parola (tekrar)](src/app.js#L203) · [Bana güçlü bir parola öner](src/app.js#L204) · [İki parola aynı değil.](src/app.js#L208) · [Yazdığını doğrula: son 4 karakter](src/app.js#L219) · [Kâğıda yazdım, devam et](src/app.js#L219) · [Son 4 karakter eşleşmiyor.](src/app.js#L220) · [Yeni ana parola belirle](src/app.js#L228) · [Kurtarma anahtarıyla açıldı. Kasa yeni bir anahtarla…](src/app.js#L228) · [Parolayı değiştir](src/app.js#L228) · [Kasanı oluştur](src/app.js#L232) · [Kayıtların bu cihazda şifrelenir. Ana parolan hiçbir…](src/app.js#L232) · [Şifrelerin yalnızca bu cihazda, şifrelenmiş olarak…](src/app.js#L232) · [Kasayı oluştur](src/app.js#L232) · [Diğer cihaza bağlan](src/app.js#L233) · [Yedekten geri yükle](src/app.js#L233) · [Bu dosya geçerli bir Kasa yedeği değil.](src/app.js#L248) · [Yedek geri yüklensin mi?](src/app.js#L249) · [Şu anki kasadaki … kaydın yerine yedek geçecek.](src/app.js#L249) · [Evet, geri yükle](src/app.js#L249) · [Birleştirildi. Kayıt sayısı … iken … oldu.](src/app.js#L263) · [Bölümler](src/app.js#L272) · [Ürüne göre süz](src/app.js#L272) · [Kategoriler](src/app.js#L273) · [Ana menü](src/app.js#L273) · [Ara](src/app.js#L274) · [Kaydetmeden çıkılsın mı?](src/app.js#L293) · [Yazdığın değişiklikler kaybolur.](src/app.js#L293) · [Evet, çık](src/app.js#L293) · [Kasa](src/app.js#L307) · [Yeni](src/app.js#L307) · [Panel](src/app.js#L307) · [Rapor](src/app.js#L307) · [Tümü](src/app.js#L307) · [Boş türleri gizle](src/app.js#L308) · [Diğer türler](src/app.js#L308) · [Güvenlik kontrolü](src/app.js#L309) · [Çöp kutusu](src/app.js#L309) · [Ayarlar](src/app.js#L309) · [Gündüz / gece](src/app.js#L309) · [Kilitle](src/app.js#L309) · [Kayıtlar](src/app.js#L311) · [Yeni sürüm hazır. Yenilemek için dokun.](src/app.js#L315) · [Ana parola başka cihazda değişti. Yeni parolayı gir.](src/app.js#L315) · [Eşitleme kodu geçersiz.](src/app.js#L316) · [Sunucuda kasa yok.](src/app.js#L316) · [Eski müşteri](src/app.js#L321) · [Süresi doldu](src/app.js#L322) · [Ödeme bekliyor](src/app.js#L323) · [Yakında bitiyor](src/app.js#L324) · [Hazır listeden ekle](src/app.js#L335) · [İlk kaydı ekle](src/app.js#L340) · [Müşteri ekle](src/app.js#L340) · [Şifre ekle](src/app.js#L340) · [Geri](src/app.js#L345) · [Kopyala](src/app.js#L359) · [Eski şifreler (…)](src/app.js#L368) · [Yeniden müşterim](src/app.js#L370) · [Müşteri yeniden takipte.](src/app.js#L370) · [Takipten çıkarılsın mı?](src/app.js#L372) · [Bekleyen … da toplamdan düşer.](src/app.js#L372) · [Takipten çıkarıldı.](src/app.js#L373) · [Sil](src/app.js#L374) · [Kayıt silinsin mi?](src/app.js#L375) · [Evet, sil](src/app.js#L375) · [Çöp kutusuna taşındı.](src/app.js#L380) · [Kayıt bağla](src/app.js#L386) · [Merhaba…,](src/app.js#L398) · [Yenileme ücreti ….](src/app.js#L399) · [WhatsApp mesajı hazırla](src/app.js#L405) · [WhatsApp sohbeti aç](src/app.js#L405) · [WhatsApp](src/app.js#L405) · [Web sitesini aç](src/app.js#L406) · [Site](src/app.js#L406) · [Takvime hatırlatma ekle](src/app.js#L407) · [Hatırlat](src/app.js#L407) · [Kasa: bir üyelik bitiyor, Panel ekranına bak](src/app.js#L413) · [PRODID:-//Kasa//TR](src/app.js#L418) · [DESCRIPTION:Kasa](src/app.js#L419) · [İndirilen dosyayı aç, takvimine eklensin.](src/app.js#L423) · [AbortError](src/app.js#L424) · [Takvim dosyası açılamadı.](src/app.js#L424) · [Geri al](src/app.js#L431) · [Geri alındı.](src/app.js#L434) · [Tamamen sil](src/app.js#L435) · [Tamamen silinsin mi?](src/app.js#L435) · [Evet, tamamen sil](src/app.js#L435) · [Tamamen silindi.](src/app.js#L437) · [Domain](src/app.js#L440) · [Süre uzatıldı, yeni dönemin ödemesi bekleniyor.](src/app.js#L447) · [Kalan borç](src/app.js#L457) · [Ödeme işlendi.](src/app.js#L459) · [Kısmi ödeme](src/app.js#L461) · [Alınan tutar (…)](src/app.js#L463) · [Ödemeyi işle](src/app.js#L463) · [En fazla … girebilirsin.](src/app.js#L464) · [Gider ekle](src/app.js#L468) · [Domain, hosting](src/app.js#L469) · [Gider adı](src/app.js#L470) · [Tutar](src/app.js#L470) · [Giderin para birimi](src/app.js#L470) · [Gideri kaydet](src/app.js#L470) · [Gider](src/app.js#L471) · [Gider kaydedildi.](src/app.js#L471) · [Ödemeyi kaldır](src/app.js#L476) · [Ödeme kaydı silinsin mi?](src/app.js#L477) · [Ödeme kaydı silindi.](src/app.js#L477) · [Gideri kaldır](src/app.js#L479) · [Gider silinsin mi?](src/app.js#L480) · [Gider silindi.](src/app.js#L480) · [Geçerli bir tutar yaz.](src/app.js#L483) · [İletişim](src/app.js#L486) · [Üyelik ve ödeme](src/app.js#L486) · [Senin masrafların](src/app.js#L486) · [Giriş bilgileri](src/app.js#L486) · [Masraf …, sana kalan](src/app.js#L495) · [Bağlı müşteri](src/app.js#L499) · [Başlık](src/app.js#L500) · [Ürün adı](src/app.js#L504) · [Site giriş bilgileri](src/app.js#L507) · [Üret](src/app.js#L517) · [Değer](src/app.js#L521) · [Kaldır](src/app.js#L522) · [Tür](src/app.js#L527) · [Özel alan ekle](src/app.js#L528) · [Kaydet](src/app.js#L529) · [Başlık yaz.](src/app.js#L530) · [Bitiş tarihi başlangıçtan önce olamaz.](src/app.js#L532) · [Özel alan](src/app.js#L536) · [Kaydedildi.](src/app.js#L548) · [Kaydı düzenle](src/app.js#L551) · [Yeni kayıt](src/app.js#L551) · [Tekrar kullanılan parola](src/app.js#L560) · [Bir site sızarsa aynı parolayı kullanan diğerleri de…](src/app.js#L560) · [Kısa parola](src/app.js#L561) · [12 karakterden kısa parolalar.](src/app.js#L561) · [Bir yıldır değişmeyen kayıt](src/app.js#L561) · [Sızıntı şüphesi yoksa acil değil.](src/app.js#L561) · [Son yedek: ….](src/app.js#L567) · [Henüz yedek almadın.](src/app.js#L567) · [Görünüm](src/app.js#L569) · [Gündüz](src/app.js#L570) · [Gece](src/app.js#L570) · [Otomatik](src/app.js#L570) · [Cihaz eşitleme](src/app.js#L572) · [Açık](src/app.js#L572) · [Kapalı](src/app.js#L572) · [Yedek](src/app.js#L573) · [Son yedek](src/app.js#L573) · [Henüz yedek almadın](src/app.js#L573) · [Yedek indir](src/app.js#L574) · [Yedek alınmadı.](src/app.js#L581) · [Yedek indirildi.](src/app.js#L582) · [Yedekle birleştir](src/app.js#L585) · [Otomatik hatırlatma](src/app.js#L586) · [İçe aktar](src/app.js#L587) · [Excel’den müşteri, tarayıcıdan şifre](src/app.js#L587) · [Excel veya CSV seç](src/app.js#L588) · [Örnek liste indir](src/app.js#L588) · [Google / Chrome](src/app.js#L590) · [Bilgisayarda passwords.google.com adresini aç, Ayarlar’a…](src/app.js#L590) · [Safari, Mac](src/app.js#L590) · [Parolalar uygulamasını aç. Üst menüden Dosya, Tüm…](src/app.js#L590) · [Safari, iPhone](src/app.js#L590) · [Şifre dosyasını seç](src/app.js#L593) · [Güvenlik](src/app.js#L594) · [Mevcut ana parola](src/app.js#L597) · [Devam et](src/app.js#L597) · [Önce eşitleme tamamlanmalı.](src/app.js#L599) · [Yeni ana parola](src/app.js#L602) · [Bitirene kadar eski parola geçerli kalır.](src/app.js#L602) · [2FA kurulum anahtarı](src/app.js#L639) · [Dosya okunamadı.](src/app.js#L648) · [Bu dosyada şifre listesi bulunamadı. Tarayıcının verdiği…](src/app.js#L660) · [Dosyadaki şifrelerin hepsi zaten kayıtlı.](src/app.js#L661) · [Dosyada şifre yok.](src/app.js#L661) · [Evet, aktar](src/app.js#L663) · [MacIntel](src/app.js#L666) · [Çevrimdışı kullanım hazırlanamadı.](src/app.js#L670) · [Aşağıdaki düğmeye dokun. Düğme görünmüyorsa Chrome…](src/app.js#L673) · [Telefona kur](src/app.js#L674) · [Kurmadan devam et](src/app.js#L674) |
| [bio.js](src/bio.js#L1) | [Cihaz ayarı kaydedilemedi.](src/bio.js#L6) · [Parmak izi veya yüz doğrulanamadı.](src/bio.js#L12) · [Bu cihaz parmak iziyle güvenli açmayı desteklemiyor.](src/bio.js#L13) · [Parola yanlış.](src/bio.js#L19) · [Kasa](src/bio.js#L21) · [Parmak izi veya yüz tanıma kurulamadı. Telefonunda ekran…](src/bio.js#L23) · [Parmak izi veya yüz ile aç](src/bio.js#L33) · [Ana parola değişmiş. Yeni parolayla aç, sonra parmak…](src/bio.js#L38) · [Kapat](src/bio.js#L49) · [Kapatıldı.](src/bio.js#L49) · [Kur](src/bio.js#L49) · [Parmak izini kur](src/bio.js#L50) · [Ana parolanı doğrula](src/bio.js#L50) · [Devam et](src/bio.js#L50) · [Kuruldu. Sonraki açılışta kullanabilirsin.](src/bio.js#L50) |
| [crypto.js](src/crypto.js#L1) | [Bu dosya geçerli bir Kasa yedeği değil.](src/crypto.js#L52) · [Parola yanlış.](src/crypto.js#L63) · [Kasa dosyası bozulmuş. Son yedeğini geri yükle.](src/crypto.js#L68) |
| [panel.js](src/panel.js#L1) | [Ödeme alındı](src/panel.js#L14) · [Ödeme alındı mı?](src/panel.js#L15) · [Evet, alındı](src/panel.js#L15) · [Ödeme işlendi.](src/panel.js#L15) · [Ödendi](src/panel.js#L16) · [Süreyi uzat](src/panel.js#L17) · [Süre uzatılsın mı?](src/panel.js#L18) · [Evet, uzat](src/panel.js#L18) · [Uzat](src/panel.js#L19) · [WhatsApp](src/panel.js#L20) · [Bir aya dokun, tutarı gör.](src/panel.js#L27) · [Panel](src/panel.js#L28) · [Bekleyen ödeme](src/panel.js#L29) · [Müşteri ekle](src/panel.js#L32) · [Müşteri](src/panel.js#L32) · [Şifre ekle](src/panel.js#L32) · [Şifre](src/panel.js#L32) · [Kayıtlarda ara](src/panel.js#L32) · [Ara](src/panel.js#L32) · [Aylık rapor](src/panel.js#L32) · [Rapor](src/panel.js#L32) · [Ne eklemek istiyorsun?](src/panel.js#L44) · [Uygulamayı kur](src/panel.js#L59) · [Kendi penceresinde, internetsiz de açılır](src/panel.js#L59) |
| [rapor.js](src/rapor.js#L1) | [Dosya açılamadı.](src/rapor.js#L15) · [Dosya çok büyük.](src/rapor.js#L23) · [Bu eski bir .xls dosyası. Excel’de .xlsx olarak kaydet.](src/rapor.js#L60) · [Dosya okunamadı.](src/rapor.js#L62) · [Listede “Müşteri” başlıklı bir sütun bulunamadı. Örnek…](src/rapor.js#L63) · [Ödendi](src/rapor.js#L75) · [Bekliyor](src/rapor.js#L75) · [Aktif](src/rapor.js#L75) · [Listedeki müşterilerin hepsi zaten kayıtlı.](src/rapor.js#L78) · [Listede müşteri bulunamadı.](src/rapor.js#L78) · [Müşteri](src/rapor.js#L79) · [Not](src/rapor.js#L79) · [Okunan sütunlar: ….](src/rapor.js#L80) · [Zaten kayıtlı … müşteri atlanacak.](src/rapor.js#L80) · [Yetkili](src/rapor.js#L89) · [Telefon](src/rapor.js#L89) · [E-posta](src/rapor.js#L89) · [Web sitesi](src/rapor.js#L89) · [Paket](src/rapor.js#L89) · [Başlangıç tarihi](src/rapor.js#L89) · [Bitiş tarihi](src/rapor.js#L89) · [Dönem](src/rapor.js#L89) · [Ücret](src/rapor.js#L89) · [Para birimi](src/rapor.js#L89) · [Ödeme durumu](src/rapor.js#L89) · [Örnek Firma](src/rapor.js#L89) · [Ad Soyad](src/rapor.js#L89) · [Kurumsal site](src/rapor.js#L89) · [Yıllık](src/rapor.js#L89) · [Ocak](src/rapor.js#L91) · [Şubat](src/rapor.js#L91) · [Mart](src/rapor.js#L91) · [Nisan](src/rapor.js#L91) · [Mayıs](src/rapor.js#L91) · [Haziran](src/rapor.js#L91) · [Temmuz](src/rapor.js#L91) · [Ağustos](src/rapor.js#L91) · [Eylül](src/rapor.js#L91) · [Ekim](src/rapor.js#L91) · [Kasım](src/rapor.js#L91) · [Aralık](src/rapor.js#L91) · [Rapor](src/rapor.js#L109) · [Yıl](src/rapor.js#L109) · [Gider](src/rapor.js#L110) · [Gelir](src/rapor.js#L111) · [Net](src/rapor.js#L111) · [Ödeme ve giderler](src/rapor.js#L113) · [Tarih](src/rapor.js#L113) · [Tür](src/rapor.js#L113) · [Açıklama](src/rapor.js#L113) · [Tutar](src/rapor.js#L113) · [Ödeme](src/rapor.js#L113) · [Müşteri listesi](src/rapor.js#L114) · [Kalan borç](src/rapor.js#L114) · [Müşteri durumu](src/rapor.js#L114) · [Önce yukarıdan eşitlemeyi başlat.](src/rapor.js#L125) · [Hazır. Şimdi takvimine ekle.](src/rapor.js#L127) · [Otomatik hatırlatma kapatılsın mı?](src/rapor.js#L130) · [Takvim bağlantısı çalışmaz olur.](src/rapor.js#L130) · [Evet, kapat](src/rapor.js#L130) · [Kapatıldı.](src/rapor.js#L131) · [Google Takvim’e ekle](src/rapor.js#L138) · [Bağlantıyı kopyala](src/rapor.js#L138) · [Kapat](src/rapor.js#L138) |
| [sync.js](src/sync.js#L1) | [Eşitleme kodu geçersiz.](src/sync.js#L4) · [Sunucuda kasa yok.](src/sync.js#L4) · [Bu sunucuda zaten bir kasa var. Diğer cihazındaki…](src/sync.js#L4) · [Sunucu veri klasörünü oluşturamadı. Klasör yazma iznini…](src/sync.js#L4) · [Sunucuda SQLite kapalı. Plesk PHP ayarlarından…](src/sync.js#L4) · [Kasa sunucu için çok büyük.](src/sync.js#L4) · [Sunucu e-posta gönderemedi. Aşağıdan gönderen posta…](src/sync.js#L4) · [E-posta adresi geçersiz.](src/sync.js#L4) · [Kod yanlış veya süresi doldu. E-postayı kaldırıp yeniden…](src/sync.js#L4) · [Az önce gönderildi. Bir dakika sonra yeniden dene.](src/sync.js#L4) · [O günün yedeği artık yok.](src/sync.js#L4) · [X-Kasa-Kod](src/sync.js#L9) · [İnternet yok veya sunucuya ulaşılamıyor.](src/sync.js#L10) · [Sunucu beklenen cevabı vermedi. PHP açık mı, api.php…](src/sync.js#L11) · [Sunucuda bir hata oluştu.](src/sync.js#L12) · [Neden](src/sync.js#L12) · [Bekliyor](src/sync.js#L32) · [Ödendi](src/sync.js#L32) · [Ana parola başka bir cihazda değişmiş.](src/sync.js#L62) · [Eşitleme tamamlanamadı, birazdan yeniden denenecek.](src/sync.js#L74) · [Yeni ana parola belirle](src/sync.js#L88) · [Kurtarma anahtarıyla açıldı. Kasa yeni bir anahtarla…](src/sync.js#L88) · [Parolayı değiştir](src/sync.js#L88) · [Bağlandı. Kayıtlar artık eşitleniyor.](src/sync.js#L90) · [Eşitleme kodu](src/sync.js#L95) · [Diğer cihazın ana parolası](src/sync.js#L95) · [Bağlan](src/sync.js#L95) · [Eşitleme kodu 32 karakter olmalı.](src/sync.js#L96) · [Vazgeç](src/sync.js#L99) · [Yeni ana parola](src/sync.js#L104) · [Devam et](src/sync.js#L104) · [Eşitleme açıldı.](src/sync.js#L111) · [Eşitleme kapatılsın mı?](src/sync.js#L115) · [Evet, kapat](src/sync.js#L115) · [Son eşitleme](src/sync.js#L123) · [Henüz eşitlenmedi.](src/sync.js#L123) · [Eşitlemeyi başlat](src/sync.js#L127) · [Diğer cihaza bağlan](src/sync.js#L127) · [Kopyala: Eşitleme kodu](src/sync.js#L131) · [Şimdi eşitle](src/sync.js#L133) · [Eşitlendi.](src/sync.js#L133) · [Eşitlemeyi kapat](src/sync.js#L133) |
| [urun.js](src/urun.js#L1) | [Bu isimde bir ürün zaten var.](src/urun.js#L13) · [QR menü, web sitesi](src/urun.js#L18) · [Yıllık](src/urun.js#L18) · [Yeni ürün](src/urun.js#L19) · [Ürün adı](src/urun.js#L19) · [Standart ücret (istersen)](src/urun.js#L19) · [Ücretin para birimi](src/urun.js#L19) · [Ne sıklıkla ödenir](src/urun.js#L19) · [Ürünü kaydet](src/urun.js#L19) · [Ürün adı yaz.](src/urun.js#L20) · [Paket / hizmet](src/urun.js#L26) · [Tüm ürünler](src/urun.js#L45) · [Ürünü yok](src/urun.js#L45) · [Bu ürünle müşteri ekle](src/urun.js#L52) · [Ürünler](src/urun.js#L55) · [İadeGo](src/urun.js#L55) · [QR Menü](src/urun.js#L55) · [Online Davetiye](src/urun.js#L55) · [Rendy](src/urun.js#L55) · [FirmaRadar](src/urun.js#L55) · [ÇevikPOS](src/urun.js#L55) · [Web hizmetleri](src/urun.js#L56) · [Tek seferlik](src/urun.js#L56) · [Kurumsal web sitesi](src/urun.js#L56) · [E-ticaret sitesi](src/urun.js#L56) · [Tanıtım sitesi](src/urun.js#L56) · [Özel yazılım](src/urun.js#L56) · [Stok takip programı](src/urun.js#L56) · [Mobil uygulama](src/urun.js#L56) · [Yıllık hizmetler](src/urun.js#L56) · [Alan adı ve hosting](src/urun.js#L56) · [Bakım ve destek](src/urun.js#L56) · [Ücret (TL)](src/urun.js#L60) · [Hazır ürünlerim](src/urun.js#L62) · [En az bir ürün işaretle.](src/urun.js#L64) |
| [yedek.js](src/yedek.js#L1) | [Bu yedek eski ana parolayla şifrelenmiş, açılamıyor.](src/yedek.js#L27) · [O günden beri eksilen veya değişen kayıt yok.](src/yedek.js#L29) · [Şimdi olmayanlar](src/yedek.js#L31) · [O gün vardı, sonra silindi.](src/yedek.js#L31) · [Sonradan değişenler](src/yedek.js#L31) · [İşaretlersen o günkü hali gelir, şimdiki hali çöp…](src/yedek.js#L31) · [İşaretlileri geri getir](src/yedek.js#L31) · [En az bir kayıt işaretle.](src/yedek.js#L32) · [Gönderen posta kutusu ekle](src/yedek.js#L48) · [Kutunun adresi](src/yedek.js#L49) · [Kutunun parolası](src/yedek.js#L49) · [Posta sunucusu](src/yedek.js#L49) · [Kutuyu kaydet](src/yedek.js#L49) · [Kaydedildi. Şimdi kodu yeniden iste.](src/yedek.js#L49) · [E-postayı kaldır](src/yedek.js#L50) · [E-posta kaldırıldı.](src/yedek.js#L50) · [Gün](src/yedek.js#L52) · [Bu günü aç](src/yedek.js#L52) · [E-posta adresin](src/yedek.js#L55) · [Kod gönder](src/yedek.js#L55) · [Kod gönderildi.](src/yedek.js#L55) · [Şimdi gönder](src/yedek.js#L56) · [Yedek e-postana gönderildi.](src/yedek.js#L56) · [E-postana gelen kod](src/yedek.js#L57) · [Onayla](src/yedek.js#L57) · [Onaylandı, ilk yedek gönderildi.](src/yedek.js#L57) |

<!-- /otomatik -->

</details>

<details>
<summary><b>Kod dosyaları ve işlemleri</b></summary>

<!-- otomatik:betik src build.mjs icons.mjs -->

| Dosya | Ne yapar | Satır | İşlemleri |
|---|---|---|---|
| [build.mjs](build.mjs#L1) |  | 37 | [r](build.mjs#L2), [sha](build.mjs#L8), [page](build.mjs#L9), [out](build.mjs#L14) |
| [icons.mjs](icons.mjs#L1) |  | 6 |  |
| [src/api.php](src/api.php#L1) |  | 241 | [out](src/api.php#L10), [dbFile](src/api.php#L13), [db](src/api.php#L23), [gun](src/api.php#L36), [mektup](src/api.php#L39), [smtp](src/api.php#L60), [kutuKey](src/api.php#L89), [gonderen](src/api.php#L90), [calendar](src/api.php#L98) |
| [src/app.js](src/app.js#L1) |  | 684 | [h](src/app.js#L26), [btn](src/app.js#L36), [svg](src/app.js#L39), [icon](src/app.js#L40), [ibtn](src/app.js#L41), [tbtn](src/app.js#L42), [mark](src/app.js#L43), [ask](src/app.js#L46), [askForm](src/app.js#L53), [secretIn](src/app.js#L57), [eye](src/app.js#L58), [withShow](src/app.js#L62), [days](src/app.js#L68), [trDate](src/app.js#L69), [tl](src/app.js#L70), [addMonths](src/app.js#L71), [endOf](src/app.js#L75), [left](src/app.js#L76), [left30](src/app.js#L77), [isOld](src/app.js#L78), [cur](src/app.js#L80), [rawOwed](src/app.js#L81), [owed](src/app.js#L82), [takePay](src/app.js#L83), [dropPay](src/app.js#L86), [due](src/app.js#L91), [verOf](src/app.js#L101), [openDb](src/app.js#L102), [legacy](src/app.js#L107), [store](src/app.js#L108), [readDb](src/app.js#L124), [load](src/app.js#L129), [commit](src/app.js#L141), [lock](src/app.js#L150), [expired](src/app.js#L159), [clearClip](src/app.js#L166), [copy](src/app.js#L167), [gate](src/app.js#L175), [isNight](src/app.js#L179), [paint](src/app.js#L180), [setTheme](src/app.js#L185), [themeBtn](src/app.js#L186), [form](src/app.js#L187), [weakMaster](src/app.js#L195), [newPassword](src/app.js#L200), [showRecovery](src/app.js#L212), [enter](src/app.js#L224), [afterOpen](src/app.js#L227), [welcome](src/app.js#L231), [unlock](src/app.js#L235), [readFile](src/app.js#L243), [restore](src/app.js#L246), [merge](src/app.js#L256), [shell](src/app.js#L270), [setSub](src/app.js#L281), [closeSub](src/app.js#L285), [back](src/app.js#L288), [go](src/app.js#L298), [draw](src/app.js#L302), [drawNav](src/app.js#L303), [backupNote](src/app.js#L315), [initials](src/app.js#L317), [face](src/app.js#L318), [pill](src/app.js#L319), [row](src/app.js#L327), [sub](src/app.js#L328), [drawList](src/app.js#L329), [empty](src/app.js#L337), [pane](src/app.js#L343), [blank](src/app.js#L348), [view](src/app.js#L350), [linked](src/app.js#L383), [patch](src/app.js#L388), [waNumber](src/app.js#L391), [waText](src/app.js#L396), [quick](src/app.js#L402), [remind](src/app.js#L411), [trash](src/app.js#L426), [putCost](src/app.js#L441), [nextEnd](src/app.js#L446), [extend](src/app.js#L447), [member](src/app.js#L448), [money](src/app.js#L482), [amount](src/app.js#L483), [edit](src/app.js#L484), [audit](src/app.js#L554), [settings](src/app.js#L563), [parseCsv](src/app.js#L605), [typeOf](src/app.js#L627), [place](src/app.js#L636), [sig](src/app.js#L642), [importCsv](src/app.js#L643), [install](src/app.js#L671), [boot](src/app.js#L676) |
| [src/bio.js](src/bio.js#L1) | Parmak izi / yüz ile açma (WebAuthn PRF) | 55 | [devKey](src/bio.js#L4), [bioTouch](src/bio.js#L9), [prfKey](src/bio.js#L10), [bioOn](src/bio.js#L17), [bioButton](src/bio.js#L28), [bioCard](src/bio.js#L43) |
| [src/crypto.js](src/crypto.js#L1) | Kasa biçimi v1. Rastgele veri anahtarı (DEK) kayıtları AES-256-GCM ile şifreler. | 86 | [rnd](src/crypto.js#L5), [b64](src/crypto.js#L6), [un64](src/crypto.js#L7), [aes](src/crypto.js#L9), [seal](src/crypto.js#L11), [unseal](src/crypto.js#L16), [pwAad](src/crypto.js#L20), [pwKey](src/crypto.js#L21), [cleanRec](src/crypto.js#L26), [recKey](src/crypto.js#L27), [newRecovery](src/crypto.js#L33), [sealData](src/crypto.js#L35), [createVault](src/crypto.js#L41), [checkVault](src/crypto.js#L48), [openData](src/crypto.js#L55), [openVault](src/crypto.js#L56), [pick](src/crypto.js#L72), [genPassword](src/crypto.js#L73), [genPhrase](src/crypto.js#L83) |
| [src/panel.js](src/panel.js#L1) | Panel: açılış ekranı, tek iş listesi, tür seçici, ayar grupları, uygulama (PWA) kısayolları | 68 | [waOpen](src/panel.js#L5), [jobRow](src/panel.js#L9), [track](src/panel.js#L22), [findAny](src/panel.js#L39), [newItem](src/panel.js#L42), [group](src/panel.js#L49), [openSet](src/panel.js#L54), [installed](src/panel.js#L56), [installCard](src/panel.js#L57), [shortcut](src/panel.js#L62) |
| [src/rapor.js](src/rapor.js#L1) | Para birimi, toplu müşteri ekleme, rapor, takvim aboneliği | 139 | [kurOf](src/rapor.js#L3), [sums](src/rapor.js#L4), [money2](src/rapor.js#L5), [inYear](src/rapor.js#L6), [net2](src/rapor.js#L7), [fileBytes](src/rapor.js#L9), [unzip](src/rapor.js#L12), [readXlsx](src/rapor.js#L30), [low](src/rapor.js#L44), [toDate](src/rapor.js#L45), [toNum](src/rapor.js#L50), [toKur](src/rapor.js#L55), [importCustomers](src/rapor.js#L56), [saveCsv](src/rapor.js#L84), [sample](src/rapor.js#L89), [monthSum](src/rapor.js#L92), [chart](src/rapor.js#L94), [report](src/rapor.js#L101), [calDays](src/rapor.js#L118), [syncCal](src/rapor.js#L120), [calOn](src/rapor.js#L124), [calOff](src/rapor.js#L129), [calCard](src/rapor.js#L133) |
| [src/sync.js](src/sync.js#L1) | Eşitleme (yalnızca web sürümü) | 137 | [api](src/sync.js#L7), [byId](src/sync.js#L15), [norm](src/sync.js#L16), [keyOf](src/sync.js#L18), [joinItem](src/sync.js#L19), [mergeData](src/sync.js#L35), [syncSoon](src/sync.js#L47), [sync](src/sync.js#L48), [syncOnce](src/sync.js#L57), [refresh](src/sync.js#L76), [adopt](src/sync.js#L84), [connect](src/sync.js#L92), [rejoin](src/sync.js#L101), [startSync](src/sync.js#L106), [stopSync](src/sync.js#L114), [showNet](src/sync.js#L123), [syncCard](src/sync.js#L124) |
| [src/urun.js](src/urun.js#L1) | Ürünler: bir kez tanımlanır, müşteride dokunarak seçilir, müşteri listesi ürüne göre süzülür | 67 | [packsOf](src/urun.js#L3), [products](src/urun.js#L4), [hasPack](src/urun.js#L5), [buyers](src/urun.js#L6), [packNames](src/urun.js#L7), [checkProduct](src/urun.js#L11), [renamePack](src/urun.js#L16), [newProduct](src/urun.js#L17), [packField](src/urun.js#L25), [packFilter](src/urun.js#L40), [inPack](src/urun.js#L47), [packSum](src/urun.js#L48), [productPage](src/urun.js#L49), [readyLeft](src/urun.js#L57), [addReady](src/urun.js#L58) |
| [src/yedek.js](src/yedek.js#L1) | Sunucudaki günlük yedekler ve kurtarma e-postası | 61 | [gunAdi](src/yedek.js#L3), [sade](src/yedek.js#L4), [weekly](src/yedek.js#L5), [diffDay](src/yedek.js#L7), [bringBack](src/yedek.js#L11), [openDay](src/yedek.js#L24), [serverCard](src/yedek.js#L37) |

<!-- /otomatik -->

</details>

<details>
<summary><b>Sunucudaki tablolar</b></summary>

<!-- otomatik:sema src -->

| Tablo | Kurulduğu yer | Sonradan eklenen |
|---|---|---|
| `gecmis` | [api.php:29](src/api.php#L29) |  |
| `gonderen` | [api.php:28](src/api.php#L28) |  |
| `kasa` | [api.php:31](src/api.php#L31) |  |
| `posta` | [api.php:30](src/api.php#L30) |  |
| `takvim` | [api.php:27](src/api.php#L27) |  |

<!-- /otomatik -->

</details>

<details>
<summary><b>Testler</b></summary>

<!-- otomatik:betik test-depo.mjs test-esitleme.mjs test-masraf.mjs test-mobil.mjs test-ozellik.mjs test-panel.mjs test-posta.mjs test-rapor.mjs test-telefon.mjs test-urun.mjs test-yedek.mjs test-yeni.mjs test.mjs -->

| Dosya | Ne yapar | Satır | İşlemleri |
|---|---|---|---|
| [test-depo.mjs](test-depo.mjs#L1) | Eski sürümden taşıma, iki sekme çakışması ve ezme koruması | 15 | [idb](test-depo.mjs#L4), [on](test-depo.mjs#L6), [open](test-depo.mjs#L8), [add](test-depo.mjs#L9) |
| [test-esitleme.mjs](test-esitleme.mjs#L1) | Gerçek PHP + SQLite sunucusuyla iki cihaz arası eşitleme | 37 | [php](test-esitleme.mjs#L5), [call](test-esitleme.mjs#L6), [dev](test-esitleme.mjs#L8), [part](test-esitleme.mjs#L31) |
| [test-masraf.mjs](test-masraf.mjs#L1) | Yeni müşteride dolu gelen alanlar, domain ve sunucu masrafı, uzatınca masrafın yinelenmesi | 17 | [ok](test-masraf.mjs#L5), [tab](test-masraf.mjs#L7) |
| [test-mobil.mjs](test-mobil.mjs#L1) | Telefon ekranlarında taşma ve küçük düğme kontrolü | 15 |  |
| [test-ozellik.mjs](test-ozellik.mjs#L1) | Parmak izi, kısmi ödeme, gider, bağlı kayıt, eski şifre geçmişi | 25 | [B](test-ozellik.mjs#L7), [make](test-ozellik.mjs#L8), [iso](test-ozellik.mjs#L9) |
| [test-panel.mjs](test-panel.mjs#L1) | Yeni panel ve PWA: tek iş listesi, panelden ödeme, kısayollar, manifest, yeni sürüm bildirimi. Mağaza görüntülerini de üretir. | 33 | [day](test-panel.mjs#L6), [run](test-panel.mjs#L7) |
| [test-posta.mjs](test-posta.mjs#L1) | mail() kapalı sunucuda yerel posta servisi ve gönderen kutu. 587 numaralı kapıyı açabilmek için root gerekir. | 19 | [ok](test-posta.mjs#L3), [call](test-posta.mjs#L5) |
| [test-rapor.mjs](test-rapor.mjs#L1) | Excel/CSV'den müşteri ekleme, döviz, aylık rapor, dışa aktarma | 29 | [B](test-rapor.mjs#L13), [load](test-rapor.mjs#L15), [pass](test-rapor.mjs#L23) |
| [test-telefon.mjs](test-telefon.mjs#L1) |  | 32 | [idb](test-telefon.mjs#L3), [ok](test-telefon.mjs#L4), [dev](test-telefon.mjs#L8), [iso](test-telefon.mjs#L14) |
| [test-urun.mjs](test-urun.mjs#L1) | Ürün tanımlama, müşteride seçme, ücretin dolması, ürüne göre süzme, ad değişince yayılma | 23 | [ok](test-urun.mjs#L3) |
| [test-yedek.mjs](test-yedek.mjs#L1) | Sunucudaki günlük yedekten geri getirme ve kurtarma e-postası, gerçek PHP + SQLite ile | 28 | [mails](test-yedek.mjs#L8), [B](test-yedek.mjs#L10), [sets](test-yedek.mjs#L11), [pw](test-yedek.mjs#L12), [add](test-yedek.mjs#L13) |
| [test-yeni.mjs](test-yeni.mjs#L1) |  | 28 | [dev](test-yeni.mjs#L4), [iso](test-yeni.mjs#L13) |
| [test.mjs](test.mjs#L1) |  | 40 | [idb](test.mjs#L3), [ok](test.mjs#L8), [pws](test.mjs#L10), [conf](test.mjs#L11), [unlock](test.mjs#L12), [add](test.mjs#L15) |

<!-- /otomatik -->

</details>

## Son değişiklikler

En yenisi üstte. Her yenilikte bir satır eklenir.

| Tarih | Ne değişti | Nerede |
|---|---|---|
| 2 Ocak 2027 | README’ye satır numaralı harita ve “Nereyi değiştireceğim?” tablosu eklendi | `araclar/rehber.py` |
| 30 Aralık 2026 | Kurtarma e-postası: `mail()` kapalı sunucuda yerel posta servisi ve gönderen kutu | `src/api.php` |
