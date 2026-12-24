# Değişiklik Günlüğü

## 1.3.1 - 2026-12-24

- Excel çalışma kitapları, not/klasör içinde ayrı önizleme yerine tek Veloria sekmesinde açılır.
- Sol panel okla gizlenebilir; Excel çalışma alanı kenarlara dayanır, ana alan iki eksende kaydırılır ve üstten %10–200 yakınlaştırılabilir.
- Küçük ekranlarda başlangıç penceresi çalışma alanına sığdırılır.
- Dosya sürükleme göstergesi bırakma, iptal, pencere odağını kaybetme ve zaman aşımı durumlarında temizlenir.
- Güncellemeler açılışta ve 30 dakikada bir denetlenir; doğrulanmış kurulum ve veri taşıma korunur.

## 1.3.0 - 2026-12-24

- Tam sayfa Excel görünümü ve ana içerik kaydırması.
- GitHub sürüm kontrolü, doğrulanmış kurulum ve yeniden başlatma.
- NotesDosyaları veri kökü ve eski klasör geçişi.

## 1.2.0 - 2026-12-24

- Yerel Excel önizlemesi, klasöre doğrudan dosya ekleme ve aynı sayfada birden fazla çalışma kitabı.
- Hücre biçimleri, çalışma sayfası sekmeleri, orijinal dosya koruması ve harici düzenleme.
- 27 otomatik ve 35 Electron arayüz testi.

## 1.1.2 - 2026-10-28

- 1.1.1'deki kelime/satır boşluğu düzeltmeleri korundu; dosya, görsel, tablo ve liste seçimlerinin mevcut pano biçimleri korumaya alındı.
- Boş Windows panosunda test sonunda hata oluşması düzeltildi; pano tüm biçimleriyle geri yüklenir.
- 23 otomatik test ve 31 gerçek Electron arayüz senaryosu geçti.

## 1.1.1 - 2026-10-28

- Ctrl+X ile kelime kesildiğinde iki yandaki boşlukların birleşip çift boşluk oluşturması düzeltildi; kesme yerinde tek boşluk kalır.
- Kesilen kelime veya çok satırlı metin aynı yere yapıştırıldığında ayırıcı boşluklar doğru geri eklenir.
- Eski paragraf biçimindeki notların kopyalanırken panoya çift satır aralığıyla yazılması düzeltildi.
- Dış uygulamalardan gelen üç paragraflı metinde fazladan boş satır oluşması giderildi; görünen satır sayısı korunur.
- Boşluk düzeltmesi kesme işlemiyle birlikte tek adımda geri/ileri alınabilir.
- Kod girintileri, bilerek bırakılan boş satırlar ve kesilen yerin dışındaki boşluklar korunur.
- 23 otomatik test ve 29 gerçek Electron arayüz senaryosu geçti. On kez art arda kes/yapıştır döngüsü de test edildi.

## 1.1.0 - 2026-10-28

### Düzeltildi
- Yazılan ve yapıştırılan web adresleri tıklanabilir; tek tıkla Windows'un varsayılan tarayıcısında açılır.
- Geri alma/ileri alma; yapıştırma, özel tuş işlemleri, dosya editörü ve imleç konumu için tutarlı hâle getirildi.
- Düz metindeki `+`, `-`, `*`, başlık ve benzeri işaretler otomatik liste/başlığa çevrilmez. Açık biçimlendirme kısayolları korunur.
- Enter sonrasında ve satır ortasında yapıştırmanın ek paragraf/boş satır oluşturması giderildi. Kullanıcının bıraktığı boş satırlar korunur.
- Paragraf boşlukları ve satır ortasında Enter basıldığında editörün yüksekliğinin kilitlenmesi düzeltildi.
- Uygulama kapanmadan önce bekleyen not ve taslak kayıtlarının bitmesi sağlandı; kayıtlar sırayla diske yazılır.
- Not içindeki dosya eklerinin kimliği/yolu yeniden kayıtta korunur.
- TXT aynalarında Windows satır sonlarının iki kez eklenmesi ve aynı adlı fiziksel dosyanın üzerine yazılması giderildi.
- Geç açılan dosya önizlemesinin sonradan seçilen sayfanın üzerine gelmesi engellendi.
- Aynı sayfaya tekrar tıklamak editörü yeniden oluşturup imleci sıfırlamaz.
- Küçük pencerelerde sayfa başlığı ve düğmelerinin kesilmesi giderildi.
- Kurucu artık program klasörünün tamamını veya eski veri kopyalarını silmez; başka araç/dosya klasörleri korunur.

### Eklendi
- Sekme sağ tık menüsü: sekmeyi, diğerlerini, soldakileri, sağdakileri veya tümünü kapatma. Orta tıkla kapatma.
- Sayfa, klasör ve dosya geçişlerinde 160 ms animasyon; azaltılmış hareket ayarına uyum.
- Her açılışta kapalı sekmelerle başlama. Notlar ve dosya taslakları saklanır.
- Yeni not/ekler doğrudan sayfa klasörüne kaydedilir; fazladan `Dosyalar` alt klasörü açılmaz. Mevcut dosyalar taşınmaz.
- 23 otomatik test ve gerçek Electron penceresi üzerinde 17 regresyon senaryosu.

### Güncellendi
- Electron `44.10.0`, electron-builder `26.18.0`; kilitli bağımlılık sürümleri. Sürüm hazırlığında npm denetiminde bilinen açık sayısı: 0.

## 1.0 - 2026-09-20

### Değiştirildi
- Uygulamanın görünen adı **Veloria Notes** olarak güncellendi.
- Windows kurulum metinleri ve GitHub dokümantasyonu Türkçeleştirildi.
- Electron çalışma zamanı `44.4.3` kararlı yamasına güncellendi.
- Hazır tek tık Windows EXE üretimi için Electron Builder/NSIS yapılandırması eklendi.
- Kaynak kurucunun başlangıç ekranı **VELORIA NOTES**, sürüm ve geliştirici bilgileriyle yenilendi.
- Normal uygulama, Hızlı Not ve Kurtarma pencerelerinin yetki sınırları birbirinden ayrıldı.
- GitHub Actions akışı tam NSIS kurulumunu, küçük web kurucusunu ve SHA-256 özetlerini üretecek şekilde düzenlendi.

### Eklendi
- `VELORIA_UPDATE_ENGINE.ps1` güvenli uygulama katmanı güncelleme/geri alma motoru.
- Ayrı ve en az yetkili `recovery-preload.js` köprüsü.
- Küçük Windows web kurucusu (`installer/bootstrap`) ve otomatik üretim betiği.
- `SUPPORT.md`, Türkçe issue/PR şablonları ve Dependabot yapılandırması.
- Dosya sistemi ve arşiv katmanı için **18 otomatik test**.

### Düzeltildi
- Windows PowerShell 5.1 üzerinde Türkçe karakterlerin `ÅŸ/Ã¼` gibi bozulmasına neden olan UTF-8/BOM uyumsuzluğu giderildi.
- Kurulum başlığındaki ASCII **VELORIA NOTES** logosu sabit genişlikte yeniden hizalandı; sürüm ve geliştirici satırları sadeleştirildi.
- Kurulum tamamlandıktan sonra kurulu `Veloria Notes.exe` artık kurucunun CMD/terminal işlem ağacından bağımsız başlatılıyor; kurulum penceresi kapanınca uygulama kapanmıyor.
- Kullanıcıya görünen sürüm numarası **v1.0** olarak standardize edildi.
- Silinmiş/eski görsel yolları önizlenirken oluşan `ENOENT` IPC hata yığınları normal “dosya eksik” durumuna çevrildi; aynı eksik ek için tekrarlı önizleme istekleri durduruldu.
- Güncelleme/geri alma ekranının beklediği updater dosyasının kaynak ve paketlenmiş kurulumda bulunması sağlandı.
- Kurtarma modu ayrı bir kopya EXE yerine aynı Veloria Notes EXE'sini `--recovery` ile kullanacak şekilde düzenlendi.
- Dosya kökü denetimleri symlink/junction/reparse-point kaçışlarına karşı canonical path kontrolüyle güçlendirildi.
- Yetkili IPC çağrılarına pencere, ana frame ve yerel renderer URL doğrulaması eklendi.
- Electron renderer sandbox etkinleştirildi.
- HTML sayfalarına CSP eklendi ve kaydedilmiş zengin metin için izin listeli temizleme katmanı eklendi.
- Kurtarma ve Hızlı Not sayfalarındaki inline JavaScript ayrı dosyalara taşındı.
- `_Veloria` koruması Windows üzerinde büyük/küçük harf farklılıklarına karşı güçlendirildi.
- Windows sağ tık/protokol entegrasyonu yeni **Veloria Notes** adı ve kurulum yolu ile güncellendi.

### Güvenlik ve test
- Path traversal, güvenli Windows dosya adı, symlink/junction kaçışı, SHA-256 doğrulamalı kopyalama, atomik yazım, sürümleme, çöp kutusu, dizin listeleme ve GZ/arşiv davranışları test kapsamına alındı.
- `contextIsolation`, sandbox, sınırlı preload API'leri, IPC sender doğrulaması ve CSP birlikte uygulanıyor.
