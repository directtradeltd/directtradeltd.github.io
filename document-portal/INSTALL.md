# Direct Trade Ltd. — Corporate Document Portal

## Kurulum

1. Önce mevcut sitenin yedeğini al. ZIP içeriğini sitenin kök klasörüne yükle. Company sayfasının sonundaki Corporate Document Portal kartı /document-portal/ adresine gider.
2. GoDaddy/cPanel'de bu alan adı için PHP 8.3 veya üstünü seç. PDO SQLite, Fileinfo ve Zip uzantıları gereklidir. Alan adında HTTPS çalışmalıdır. Bu şartlar barındırma hesabında henüz doğrulanmadı.
3. cPanel Terminal veya SSH üzerinden site kökünde çalıştır:

   php document-portal/install.php admin_kullanici_adin

   Parolanı iki kez gir. En az 12, en fazla 72 bayt. Öntanımlı parola yoktur. Komut satırında kullanılan PHP sürümünün de 8.3+ olduğundan emin ol. Terminal erişimi yoksa barındırma desteğinden bu komutu çalıştırabileceğin erişimi iste; web üzerinden herkese açık hesap oluşturma sayfası bulunmaz.
4. Kurulum scripti web kökünün bir üst dizininde `direct-trade-portal-data/` oluşturur. Örneğin `/home/HESAP/public_html` için `/home/HESAP/direct-trade-portal-data`. Bu dizin web üzerinden yayınlanmamalıdır. Altında kullanıcı veritabanı, denetim kaydı ve dosyalar tutulur. Klasör izinleri 0700, dosyalar 0600. Hesabın bu konuma yazabilmelidir.
5. https://ALAN-ADI/document-portal/ adresinden giriş yap. Manage Users bölümünden izleyici hesaplarını oluştur. Upload Document bölümünde kategori, dosya ve yetkili kullanıcıları seç.
6. Gerçek evrak yüklemeden önce ayrı bir izleyiciyle örnek bir belgeyi test et: yetkili hesap açabilmeli, diğer kullanıcılar ve çıkış yapılmış tarayıcı açamamalıdır. HTTPS ve doğrudan dosya erişimi kontrollerini canlı sunucuda doğrula.

## Kullanım

- Giriş, dört kategori, belge listeleri, kullanıcı yönetimi ve yükleme aynı overlay içindedir.
- Yönetici tüm belgeleri görür. İzleyici sadece belge bazında kendisine atanmış olanları görür. Kategori başlığının görünmesi kategori içindeki tüm dosyalara yetki vermez.
- PDF, PNG ve JPG görüntülenebilir ve indirilebilir. DOCX ve XLSX indirilir. Makrolu Office belgeleri kabul edilmez. Dosya başına üst sınır 20 MiB; sunucu .user.ini ayarlarını dikkate almıyorsa aynı sınırları cPanel PHP ayarlarında yap (post_max_size en az 22M).
- Kullanıcının devre dışı bırakılması veya parola değişimi, mevcut oturumlarını geçersiz kılar.
- Close veya Escape ana sayfaya döner. Sign Out oturumu kapatır. Close otomatik çıkış yapmaz.
- Oturum: 30 dakika hareketsizlik, en fazla 8 saat. Belge indirme ve işlemler sunucuda yeniden yetkilendirilir.
- Login deneme limiti: 15 dakikada IP başına 30, kullanıcı adına 10 deneme. Süre dolunca yeniden denenebilir.
- Yönetici parolasını değiştirmek için aynı kurulum komutunu aynı kullanıcı adıyla tekrar çalıştır. Mevcut belge ve izleyici hesapları korunur. Yönetici hesaplarını yalnız sunucuya erişen kişi oluşturabilir.
- Belgeler normal assets klasörüne konulmaz. api.php oturum ve belge yetkisini kontrol ettikten sonra dosyayı gönderir.
- Dosya türü doğrulaması virüs taraması değildir. Yalnız güvendiğin belgeleri yükle.

## Yedek ve güncelleme

Web dosyalarıyla birlikte özel `direct-trade-portal-data/` dizinini güvenli şekilde yedekle. SQLite yedeğini site boşta iken veya SQLite backup aracıyla al; dosyalar ve veritabanını birlikte geri yükle. Özel dizini ZIP'e veya herkese açık klasöre koyma. Yeni site ZIP'leri özel veritabanını içermez ve üzerine yazmaz.

Bu teslimde gerçek belge, gerçek kullanıcı veya sabit parola yoktur. Yerel test hesapları ve dosyaları pakete dahil edilmez. Canlı sunucu kurulumu ve canlı güvenlik kontrolleri yapılmadan gerçek finans evraklarını yükleme.

## v235 — Overlay içinde erişim talebi ve onay

### Mevcut siteyi güncelleme
1. Site dosyalarını ve varsa web kökü dışındaki `direct-trade-portal-data` klasörünü yedekle.
2. Bu ZIP'teki `document-portal` klasörünün içeriğini hosting'deki aynı klasörün üzerine yükle (gizli .htaccess ve .user.ini dosyaları dahil). Diğer site dosyaları v234 ile aynıdır.
3. Daha önce portal kurulduysa hesapları yeniden oluşturma. İlk API isteğinde erişim talepleri tablosu otomatik eklenir; mevcut belgeler ve yetkiler korunur.
4. Portal hiç kurulmadıysa yukarıdaki SSH kurulum adımı hâlâ gereklidir. Bu sürüm herkese açık yönetici kurulum ekranı eklemez. Site kökünde `php -v` ve `php -m` ile komut satırı PHP'sini kontrol et; PHP 8.3+, pdo_sqlite, fileinfo ve zip gereklidir. Sonra `php document-portal/install.php admin_kullanici_adin` çalıştır. Portal parolası cPanel parolasından ayrıdır.
5. Tarayıcıda portalı Ctrl+F5 ile yenile.

### Kullanıcı akışı
- Request access aynı overlay içinde ad soyad, şirket, e-posta ve erişim nedeni formunu açar.
- Talep gönderilince onay beklediğini belirten mesaj görünür; kullanıcı hesabı veya belge erişimi otomatik verilmez.
- Yönetici Access Requests bölümüne girerek talepleri görür. Yeni talep bildirimleri denizaktanua@gmail.com adresine gönderilir.
- Approve, 24 saatlik tek kullanımlık davet bağlantısı üretir ve başvuru sahibine e-posta göndermeyi dener. Kullanıcı bağlantıda kullanıcı adını ve şifresini belirler. Yeni hesap yalnız viewer rolündedir.
- Davetler veritabanında yalnız SHA-256 hash olarak tutulur. Bağlantı sadece üretildiğinde yöneticiye gösterilir. New invitation link önceki bağlantıyı geçersiz kılar.
- Reject / Revoke invitation kullanılmamış daveti iptal eder. Aktif kullanıcıyı kapatmak için Manage Users kullanılır.
- Aktif kullanıcıya belge erişimi, belge üzerindeki Access düğmesiyle veya yükleme sırasında ayrıca verilir.
- Aynı e-posta için tekrar gönderilen talepler yeni kayıt açmaz ve kullanıcıya kayıt durumunu açıklamaz. Reddedilen talep yönetici tarafından sonradan onaylanabilir.
- Talep gönderimi IP başına 15 dakikada 5; davet etkinleştirme denemesi 15 dakikada 15 ile sınırlıdır.

### E-posta teslimi
Gönderici: hosting PHP mail hizmetinin varsayılan adresi. Yanıt adresi: `denizaktanua@gmail.com`. Bağlantı adresi: `https://direct-trade.com.tr/document-portal/`.
Gönderim, hosting'in PHP `mail()` hizmetini kullanır. SMTP parolası ZIP'e eklenmemiştir. Hosting'in mail() desteğini, bu gönderici için SPF/DKIM ayarlarını ve gerçek gelen kutusuna teslimi kontrol et. mail() başarılı dönerse bu yalnız sunucunun mesajı kabul ettiğini gösterir; teslim garantisi değildir.
Gönderim başarısız olsa bile yönetici davet bağlantısını kopyalayıp başvuru sahibine özel olarak iletebilir. Mail ayarlarını düzeltmek için hosting desteğine başvurabilir veya sonradan kimlik doğrulamalı SMTP ekleyebilirsin.
Alan adı değişirse hosting varsayılan gönderici ayarı ve `api.php` içindeki sabit davet URL'si yeni alan adına göre güncellenmelidir.

### Canlı kabul kontrolü
Örnek bir e-posta ile talep gönder, yönetici hesabıyla onayla, gelen bağlantıda yeni izleyici hesabını oluştur. Bağlantıyı ikinci kez kullanmanın başarısız olduğunu doğrula. İzleyicinin atanmamış belge görmediğini ve sadece atanmış belgeyi açabildiğini kontrol et. İkinci örnek talebi reddet; iptal edilmiş bağlantıyla hesap açılamamalıdır. Gerçek evrakları bu kontrollerden sonra yükle.


## v236 — Erişim talebi e-posta bildirimi

Yeni erişim talepleri denizaktanua@gmail.com adresine bildirilir. Bildirim ad,
şirket, başvuru e-postası, gerekçe ve yönetici giriş bağlantısını içerir.
Alıcı Gmail adresidir; v237 itibarıyla gönderen hosting varsayılanıdır.
Onay sonrası davet bağlantısı başvuranın kendi e-posta adresine gönderilir.
Yinelenen aynı e-posta talebi yeni bildirim göndermez. Bildirim başarısız olsa da
talep Access Requests panelinde saklanır. PHP mail kabulü teslim garantisi değildir;
canlı testte Gmail gelen kutusu ve spam klasörü kontrol edilmelidir.

Mevcut v235 kurulumunu güncellemek için yalnızca document-portal/api.php ve
core.php dosyalarını aynı sunucu klasöründe değiştirin. install.php çalıştırmayın;
yönetici hesabı, evraklar ve izinler korunur. Önce mevcut iki dosyanın yedeğini alın.
Yeni bir e-posta adresiyle erişim talebi gönderip Gmail bildirimini ve panel kaydını doğrulayın.

## v237
Portal kodunda sabit From adresi kaldırıldı. PHP mail hizmetinin varsayılan göndericisi kullanılır; Reply-To ve yeni talep bildirimi alıcısı denizaktanua@gmail.com adresidir. Gmail hesabına bağlantı veya Gmail parolası gerekmez. Hosting geçerli bir varsayılan gönderici sağlamıyorsa e-posta teslimi için hosting mail ayarı gerekir. Mevcut v235 veya v236 kurulumu için api.php ve core.php dosyalarını değiştirin; install.php çalıştırmayın. E-posta teslimini canlı ortamda test edin.


## v238 — Edit document names
Administrators can use Edit on a document to change its title and download filename. Keep the original extension. Save Changes updates metadata only; the document ID, stored bytes, category, upload date and access assignments remain unchanged. Viewers cannot edit, including through direct API requests.

Upgrade an installed portal: overwrite document-portal/api.php, portal.js and index.html with the v238 versions. Do not rerun install.php. Do not modify direct-trade-portal-data. Refresh the browser after uploading.

## v454 — Belge sıralama (TDS, Certificates, Disclosures)

- Admin panelinde Download Center, Certificates ve Disclosures listelerinde **⇅ Reorder** butonu: ⋮⋮ ile sürükle veya ↑ ↓ ile taşı, **Save Order** ile kaydet. Sıra ziyaretçinin gördüğü Download Center'da ve portalda aynıdır.
- Veritabanına ilk istekte `doc_order` tablosu otomatik eklenir ve o anki sıra kaydedilir; mevcut tablolar, belgeler ve yetkiler değişmez. Yeni yüklenen belge listenin en üstüne gelir.
- Güncelleme: önce site dosyalarını ve `direct-trade-portal-data` klasörünü yedekle, sonra ZIP içeriğini yükle. Ek komut gerekmez.
