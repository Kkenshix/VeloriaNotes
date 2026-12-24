# Veloria Notes 1.3.0

- Excel çalışma kitapları Veloria sayfasında doğrudan açılır; iç içe kaydırma alanı, ayrı Excel açma düğmesi veya satır/sütun sayfalama yoktur. Ana içerik alanı yatay ve dikey kaydırılır.
- GitHub Releases üzerinden açılışta ve düzenli olarak yeni sürüm denetlenir; kullanıcı onayıyla SHA-256 doğrulamalı Windows kurucusu indirilir, kaydedip yeniden başlatılır.
- Masaüstü veri klasörü NotesDosyaları olarak değişti. Mevcut Veloria Dosyalar klasörü güvenle taşınır ve kayıtlı dosya yolları düzeltilir; iki dolu klasör varsa veriler ezilmez.
- XLSX önizlemesi salt okunur; çok büyük çalışma sayfalarında 250.000 hücrelik güvenlik sınırı vardır. Eski XLS/XLSB biçimleri yerel önizlemede desteklenmez.