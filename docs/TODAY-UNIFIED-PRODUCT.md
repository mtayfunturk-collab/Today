# Today AI — Birleşik ürün geliştirme talimatı

30 Kasım 2026 · Ürün sahibi kapsamı ve aşağıdaki tasarım kararlarını onayladı. [Ana görev envanteri](TODAY-CURRENT-STATUS.md) uygulama, bağımlılık ve kabul kaydıdır.

## Uygulama sırası

1. Staging doğrulaması · Worker 115, `9a2f07d`, otomasyon ve ayrı ortam onayı tamamlandı. İki adreste oturumsuz Access koruması, Service Auth erişimi ve yayımlanan `candidate.json` ile `sw.js` paket karşılaştırması doğrulandı. [Başarılı çalışma](https://github.com/mtayfunturk-collab/Today/actions/runs/45793793070).
2. AUTH01 ve AUTH01-BIO mevcut PR #50’de devam eder. Çevrimdışı iPhone kabulü kayıtlı, kurtarma ve diğer fiziksel ölçütler açık.
3. Arayüz adlandırması → Ayarlar gezinmesi → kademeli açıklama ve işleyen modül izinleri. Fiziksel kabul beklerken bağımsız kod, test ve tasarım çalışmaları yürür.
4. ANA03 ve ANA05 olay sözleşmesi ve gizlilik tasarımı → ANA01/02 ve ANA04 altyapı/paneli → Beta kabulü ve raporlama. Önceden onaylanmış görevler korunur.

## Modül adları ve arayüz

Kullanıcı yüzeylerinde Core, Health, Sky, Radio, Game, Odak, Planlar ve Yerler adlarını kullan. Yeni modüller aynı standardı izler. Today markası uygulama içinde Başla ekranında yer alır. Dış uygulama adı, manifest, mağaza, erişim ve dağıtım kimlikleri korunur. Kart, gezinme, ekran başlığı, widget ve erişilebilir etiketler birlikte güncellenir. Teknik kimlikler, rotalar, dil anahtarları, veri şeması ve kayıtlar korunur.

Ayarlar, başlık, kısa açıklama, çizgisel ikon ve ok içeren dört karttan bağımsız ekranlara açılır. İstatistik, kullanıcıya ait cihaz içi ölçümleri gösterir. Ayarlar, mevcut tema, palet, dil, bildirim ve modül tercihlerini içerir. Güvenlik ve Gizlilik, yerel kilit, kurtarma, biyometri, izinler, yedek ve veriyi kapsar. Kişisel Öneri, AI ve modül bazlı izinler içindir. Geri dönüş ve odak tutarlılığı korunur. Mevcut özellikler ve değerler korunur. Yalnız uygulanmış kontroller etkin sunulur.

Ana açıklamalar kısa, ayrıntılar genişletilebilir bilgi, modal, bottom sheet veya detay ekranında erişilebilir olur. İzin öncesi gerekli açıklamalar görünür veya açıkça ulaşılabilir. İzinler bağımsız ve varsayılan kapalıdır. Kişisel Öneri ekranı modül ikonu, kısa açıklama, anahtar, izin sayısı ve “Verilerim nasıl kullanılıyor?” alanı içerir. İptal gerçek erişimi keser. AI izinleri Analytics’ten ayrıdır. İşlemeyen entegrasyonlar etkin gösterilmez.

Ortak tasarım modern, minimalist ve iOS esintilidir. Yuvarlatılmış kartlar, çizgisel ikon, hafif ayırıcı, dengeli boşluk, tutarlı tipografi ve mevcut paletle açık/koyu tema kullanılır. Erişilebilirlik, tarayıcı/PWA ve iOS/Android native kabulü ayrı izlenir. Onaylı Staging adayından mobil/masaüstü ekran görüntüleri ve fiziksel kabul kanıtı alınır.

## ANA01–ANA05 · Yönetim ve analitik

[Olay sözleşmesi ve gizlilik teknik taslağı](TODAY-ANALYTICS-DESIGN.md).

| Görev | Çıktı ve kapsam |
| --- | --- |
| ANA01 | Açılış, toplam ve tekil görüntüleme, DAU/WAU/MAU, oturum, toplam/ortalama aktif süre, tekrar kullanım, modül süresi. Ön plan ile arka planı ayır. Radio dinlemesini bağımsız metrik tut. Olay tekrarını tekilleştir. |
| ANA02 | İzinli ve doğrulanmış Beta kullanıcısı için ilk/son ziyaret, oturum, aktif süre, genel etkileşim, sürüm ve platform. Cloudflare Access kimliğini değerlendir. Cihazın yerel kilidi yerel kalır. Gizli cihaz parmak izi yok. |
| ANA03 | Tanımlı olay sürümü ve doğrulama. Core not/görev/plan oluşturma ve tamamlama, Radio başlatma/süre/istasyon ve favori ekleme olayları, Health toplu ziyaret/kayıt sayısı, Sky toplu ziyaret/etkileşim, Game başlangıç/süre, Odak başlangıç/tamamlama, Planlar oluşturma/tamamlama, Yerler yalnız kayıt oluşturma sayısı, AI Engine içeriksiz etkileşim ve Connect kullanım sayısı. |
| ANA04 | Ayrı, sunucu tarafı yetkili Admin Console. Bugün/7 Gün/30 Gün ve özel tarih. İki sütunlu kartlar, tekil kullanıcı/görüntüleme/ortalama aktif süre/toplam etkileşim, önceki dönem farkı, DAU çizgisi ve modül kullanım çubukları. Kullanıcı listesi/detayı, bağlılık, sürüm/platform ve kontrollü dışa aktarma. Workers, D1, Analytics Engine seçeneklerini güvenlik, tutma ve maliyetle karşılaştır. |
| ANA05 | Analitik rızası varsayılan kapalı ve AI izinlerinden ayrı. Minimizasyon, saklama, geri çekme, silme, erişim ve KVKK aydınlatma/izin taslağı. Hukuki uygunluk ayrı değerlendirilir. |

Başarılı ve rızaya uygun işlemler izinli şemaya girer. Analitik akışına notlar, sağlık verisi, doğum bilgileri, koordinatlar, radyo tercih geçmişi, AI konuşmaları ve kişisel içerik girmez. Radio istasyon/favori olayları kullanıcıya bağlı tercih geçmişi üretmeden sayılır. Hassas modül ölçümleri kullanıcı kimliğinden bağımsız toplulaştırılır. Staging ve canlı kimlik/veri ayrıdır. Normal kullanıcı yönetim API’lerine erişemez. Örnek veri yalnız geliştirme ve sentetik testte gösterilir. Altyapı tasarımı yeni servis, aktarım, maliyet veya güvenlik yetkisini etkinleştirmez. Bu işlemler ürün sahibinin ayrı kararına bağlıdır.

## Kabul ve yayın

Bağımlılığı çözülen onaylı işte geliştirme, test, CI hata analizi, düzeltme ve teknik doğrulama bağımsız yürütülür. Mevcut görev dalı ve PR yeniden kullanılır. Fiziksel kabul, yeni maliyet veya güvenlik yetkisi, kapsam değişikliği, kritik engel, main merge, Staging onayı ve canlı yayın ayrı kullanıcı müdahalesi gerektirir. İlerleme önemli kilometre taşlarında tamamlanan iş, test, açık risk ve sıradaki iş ile kaydedilir.

## Ayarlar uygulama notu

Takvimden açılan mevcut Ayarlar ve İstatistik girişleri korunur. Yeni kategori ekranlarının gezinme durumu ile tarayıcı geri/ileri davranışı aynı yönlendiriciye bağlanır. Eski tema, yedek, güvenlik ve öneri kontrolleri taşınırken aynı DOM kimlikleri ve bağlayıcılar kullanılır. İstatistik kademeli geliştirilir. Önce mevcut cihaz içi log/grafik görünümü korunur, yeni süre ve modül ölçümü hazır olduğunda ayrı veri sözleşmesiyle eklenir.

Kişisel Öneri görünümünde seçim ve rıza ayrı durumlar olarak ele alınır. Kapsam seçim kutusu tek başına veri okuma yetkisi vermez. Testler, açılmamış kapsamların veri sağlayıcılarını çağırmadığını, geri çekmenin bekleyen erişim ve önizlemeyi iptal ettiğini, seçimlerin Analytics rızasına dokunmadığını doğrulamalı. Kurulum ve kurtarma gibi güvenlik metinlerinin gerekli bilgileri işlem öncesinde erişilebilir olmalı.
