# Today AI — ANA03 olay sözleşmesi ve ANA05 gizlilik tasarımı

30 Kasım 2026 · Onaylı [ürün kapsamının](TODAY-UNIFIED-PRODUCT.md) teknik taslağı. Bu aşamada ölçüm ağ isteği, yeni depolama, sağlayıcı veya panel uç noktası yoktur.

## Olay sözleşmesi v1

[Makinece doğrulanabilir v1 şeması](../contracts/analytics/events-v1.schema.json). Şema, gönderme yetkisi vermez. Sunucudaki rıza ve kimlik kontrolleri ayrı kapıdır.

Genel ve toplu olaylar ayrı alan kümeleridir. Sunucu, izinli olay adı ve sürümü için kesin alan listesi doğrular. Bilinmeyen ad, alan, tür, boyut ve süre aralığı reddedilir. Gövde URL, sorgu dizesi, metin veya serbest biçimli metadata içermez. Tarayıcının verdiği kimlik veya rol yetkili sayılmaz. Sürüm uygulama yapım etiketi, platform sınırlı enum olarak gönderilir. Yüksek entropili tarayıcı/cihaz özellikleri ve ham kullanıcı ajanı toplanmaz.

| Akış | İzinli olaylar | İzinli ek alan ve sınır |
| --- | --- | --- |
| Genel kullanım | `app_open`, `view`, `session_start`, `active_interval` | Sürüm, kaba platform, rastgele olay/oturum kimliği. Pasif bekleme ve arka plan süreye eklenmez. |
| Core / Planlar | `note_created`, `task_created`, `task_completed`, `plan_created`, `plan_completed` | Kimlik taşımayan sayım. Yalnız başarılı kalıcı işlemin ardından. Core’dan başlatılan plan tek Planlar olayıdır. |
| Radio | `radio_started`, `radio_listening_interval`, `radio_favorite_added` | Doğrulanmış oynatma aralığı ve kimliksiz istasyon toplamı. Kullanıcıya bağlı istasyon veya favori geçmişi tutulmaz. |
| Health / Sky | `health_visit`, `health_records_created`, `sky_visit`, `sky_interaction` | Yalnız toplu sayı. Kullanıcı kimliği, oturum kimliği, bireysel zaman damgası ve içerik ile birleştirme yok. |
| Game / Odak | `game_started`, `game_play_interval`, `focus_started`, `focus_completed` | Sayı ve gerekiyorsa sınırlı aralık. Hazır olmayan oyun ölçüm üretmez. |
| Yerler / AI / Connect | `place_created`, `ai_interaction`, `connect_used` | Yalnız başarılı işlem sayısı. Konum, konuşma, sağlayıcı nesnesi veya kişi bağlantılı hassas özellik taşınmaz. |

Genel kullanıcı etkinliği ile kimliksiz modül toplamları ayrı işlem yollarıdır. Modül toplamları kullanıcı kimliği ile birleştirilemez. Sağlık, Sky, Yerler ve AI dahil hassas modüllerde kişiye özgü zaman çizelgesi ve küçük grupların tek tek ayrıştırılmasını önleyen rapor eşikleri gerekir. Olay uç noktası yetkili taşıma kimliğini doğrulasa da hassas toplam satırına kimlik yazmaz. Ham erişim logları ile kimliksiz toplamları sonradan birleştirecek ortak anahtar tasarlanmaz.

## Sayım ve tekrar koruması

Bir mantıksal eylem bir kez sayılır. Yeniden gönderimde aynı olay kimliği kullanılır ve ortamla birlikte benzersiz kayıt sınırı uygulanır. Kullanıcı kimliği olmayan toplularda tekilleştirme anahtarının saklama süresi sınırlıdır. Başarısız kayıt, reddedilen istek, şema hatası ve render tekrarları olay üretmez. Oturum açılışı ön plan geçişini tekrar saymaz. Uygulama açılışı gerçek açılış, görüntüleme başarılı rota sunumu, tekil görüntüleme rapor dönemi içinde genel görüntüleme olayı olan izinli Beta kullanıcılarının sayısıdır. Kimliğe bağlı genel olay modül adı taşımaz. Aktif aralık görünür ve etkin durumda birikir, arka plan veya boşta kalma ile kapanır. Radio yalnız gerçek oynatma sırasında birikir ve uygulama etkin süresinden ayrı raporlanır.

DAU/WAU/MAU, dönem içinde ölçüme izin vermiş doğrulanmış kullanıcıların tekilleştirilmiş sayısıdır. Oturum sürelerinde toplam ve oturum başına ortalama raporlanır. Tekrar kullanım için ilk ziyaret dönemine göre kohort oluşturulur ve sonraki dönemde dönen izinli kimlik oranı hesaplanır. Zaman dilimi ve dönem sınırları raporda görünür. Kullanıcıya ait yerel istatistikler aynı tanımları cihazda uygulayabilir ve analitik paylaşımı gerektirmez.

## Beta kimliği ve altyapı kararı

Cloudflare Access, yalnız erişim korumalı Beta için aday kimliktir. Worker `Cf-Access-Jwt-Assertion` imzasını, issuer, audience ve süreyi sunucuda doğrular. Analitik kimliği yalnız rıza sonrasında, ortam anahtarı ile doğrulanmış sabit subject üzerinden takma adlı türetilir. E-posta aktarılan analitik olay veya erişim anahtarı olmaz. Servis kimliği ve insan kullanıcısı ayrılır. Admin rolü sunucuda ayrı kimlik ve açık yetkiyle doğrulanır. Normal Beta kullanıcısı hiçbir yönetim sorgusu veya rapor çıktısı alamaz. Sızıntı önlemek için Staging ve canlı veritabanları, anahtarları ve erişim kuralı ayrıdır. Yerel kilit bu sözleşmenin dışında kalır. [Cloudflare Access JWT doğrulaması](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)

| Seçenek | Karar ölçütü |
| --- | --- |
| Workers | Sunucu doğrulaması, izin, yetki ve şema kapısı. Yeni uç noktanın hizmet, maliyet ve operasyon kararı ayrıca onaylanır. |
| D1 | Beta adayında benzersiz olay anahtarı, kesin tekrar sayısı, kullanıcı silme ve filtreli rapor için değerlendirilecek en küçük kalıcı bileşen. Beklenen yazma/okuma ve tutma üzerinden Free sınırı doğrulanır. |
| Analytics Engine | Toplu ve yüksek hacimli trendler için sonraki seçenek. Örnekleme ve veri yaşam döngüsü kesin kişi silme, tekilleştirme veya küçük Beta raporlarının yerine geçmez. |
| Cihaz içi | Kullanıcının kendi görünümü için ilk tercih. Kaydetme sözleşmesi, süre ve silme kararı kalıcı uygulamadan önce incelenir. |

## Rıza ve taslak bildirim

Analitik paylaşımı başlangıçta kapalı. Ayrı rıza etkinleşmeden veri toplama ve gönderme başlatılmaz. Geri çekme bekleyen gönderimleri siler ve yeni gönderimleri durdurur. Ayrı ve doğrulanmış silme isteği takma adlı ham/kişi bağlantılı kayıtların silinmesini ve uygun türetilmiş toplamların yenilenmesini kapsar. Geriye dönülmez kimliksiz toplamların kapsamı aydınlatmada ayrı açıklanır. Ham olay, kimlik eşlemesi, toplu rapor ve güvenlik kaydı için süreler Beta öncesinde açıkça seçilir ve silme işlemi sentetik uçtan uca denenir.

**Aydınlatma taslağı.** Kullanım analitiği isteğe bağlıdır. Açarsan uygulamanın kullanım sıklığı, süreleri ve izinli etkileşim sayıları Beta’yı değerlendirmek için işlenir. Notlar, sağlık veya konum verisi, AI konuşmaları ve kişisel içerik paylaşılmaz. İzinini Güvenlik ve Gizlilik ekranından geri alabilir, veri işlemeni ve silme seçeneklerini burada görebilirsin. Veri sorumlusu, iletişim kanalı, alıcılar, saklama süreleri, haklar ve varsa sınır ötesi aktarım ayrı metinde tamamlanır.

**Rıza taslağı.** İsteğe bağlı kullanım analitiği paylaşımını açmayı kabul ediyorum. Ayarlar’dan dilediğim zaman kapatabilirim. Rıza vermek temel uygulamayı kullanmak için gerekli değildir. Metin hukuk incelemesinden geçmeden kesin uygunluk beyanı verilmez.

Önerilen Beta başlangıç değerleri ham izinli olay ve tekrar anahtarı için 30 gün, kimliksiz dönem raporları için 90 gündür. Kimlik eşlemesi Beta üyeliği ve rıza süresinde tutulur. Güvenlik kayıtlarının süresi erişim sağlayıcısından ayrı doğrulanır. Süreler ve silme işlemleri devreye almadan önce ürün ve hukuk açısından gözden geçirilir.

## Kabul

Rıza kapalı/geri çekilmişken sıfır ağ isteği, bilinmeyen ve hassas alan reddi, aynı olayın yarış ve yeniden denemede bir kez sayılması, arka plan/Radio süre ayrımı, kimliksiz hassas toplamlar, kullanıcı silme ve yönetim API'lerinin standart kullanıcıya kapalı olması sentetik olarak doğrulanır. Beta aktivasyonu için ayrı veri aktarımı, maliyet, güvenlik, Staging ve canlı kararı gerekir.
