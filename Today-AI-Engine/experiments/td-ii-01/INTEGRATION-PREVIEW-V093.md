# TD-II-01 v0.9.3 — Sentetik ürün entegrasyonu köprüsü

30 Aralık 2026. PR #65 v0.9.2 head eaf04c516de14779c9e92b12ba6cd05845c56006. Deney klasörüne eklenen kapalı sentetik fixture geçidi. Mevcut Today üretim modüllerine import eklenmez; hiçbir gerçek kayıt, onay UI, depolama, izin, SW, manifest, kullanıcı verisi veya canlı sürüm değişmez.

## İlk entegrasyon sözleşmesi
- Kapalı fixture kontrolleri (sabit senaryo, 1/7/30/90 gün, iki boolean özellik, sabit test izin modu, 0..63 seed). Harici olay, bağlam paketi, kullanıcı kimliği ve serbest metin almaz. Gerçek onay mekanizması değildir; fixture seçenekleri kullanıcı yetkilendirmesi sayılamaz.
- Mevcut üretim `buildTodayContext` (onay/amaç/zaman kapsamı) ve `observeMultiWindow` (izinli son günlük kayıt) salt okunur yeniden kullanılır. Gerçek depolamaya bağlanmaz. Varsayılan iki özellik kapalı. Yalnız gerektiğinde kurgusal Core C göstergesi ve manuel uyku dakikası oluşturulur. Core C ikili test göstergesidir, sayısal duygu/sağlık skoru değildir.
- Kişisel referans v0.3 trend/değişim katmanına, 30/90 günlük bağlamda mevcut son takvim günü ve yalnız önceki kayıtlar aktarılır; 30 günlük bağlamda en çok 29 önceki kayıt olabilir. Eksik son gün geçmişten doldurulmaz.
- İlişki v0.9 keşif/önceki doğrulanmış betimleyici sınıfına salt 90 günlük izinli iki seri olarak verilir. Core veya uyku izni yoksa çekimser. Son gün eksikse dönem ilişkisi hâlâ dönemsel olarak gösterilebilir; bugüne ait kişisel referans yoktur. Ölçülmüş bağlam yok; nedensellik, tahmin, öneri, klinik değerlendirme veya otomatik eylem yok.
- Çıktı yalnız tarih, katman, yön, destek sayısı, durum ve sınırlar. Ham not, payload, eventId/consentId veya uyku dakikası döndürülmez. Çıktı nesnesi dondurulur. Harici ağ, model, bildirim ve kayıt kodu yok. Sky/Radio, native saat, geri bildirim öğrenmesi, 180 gün yaşam döngüsü ve ölçülmüş bağlam adaptörü ayrı tutulur; bu dilimde tüm araştırma motoru ürünle birleştirilmiş değildir.

## Deney
256 yeni sentetik nominal (8 aile x32) ve 128 izin/özellik/pencere matrisi (8 izin x4 pencere x4 özellik) = 384 senaryo.
- 128/128 politika kombinasyonu beklenen sonuç: 32 kapalı, 52 reddedildi, 44 sentetik önizleme; izin kapsamı/özellik/çıktı ayrımı geçti.
- İlk koşuda test varsayımı hatalıydı: health reddedilmiş ve sadece kişisel özellik seçilmişse tüm kaynaklar kapandığından mevcut onay kapısı isteği reddediyor. Matris bu gerçek sözleşmeyi bekleyecek biçimde düzeltildi; üretim onay denetimi ve aday kodu gevşetilmedi. İlk birleşik koşu 130 PASS + 1 modül FAIL; son koşu raporlanır.
- Negatif/pozitif belirgin ilişki 32+32 doğru yön; bağımsız, seyrek ve kişisel aykırı değer ailelerinde 96/96 ilişki çekimser. Eksik son gün 32/32 kişisel referans çekimser, 32 dönem ilişkisi ayrı. Aykırı değer 32/32 kişisel üst referans. Mükerrer kayıt 32 vakada ilişki sonucu korunuyor; ayrı test tek günlük sayım. Hariç not 32 vaka ilişkisi korunur ve ayrı test gizli sentetik not çıktıya girmez.
- Bunlar sentetik fixture sonuçları, gerçek kullanıcı doğruluğu, klinik performans veya dış güvenlik doğrulaması değil. Önceki zayıf ilişki, gizli etken, yanlış keşif ve dönem farkı sınırlamaları korunur.

## Ürüne geçiş kapıları (öneri)
| Kapı | Durum |
|---|---|
| Kapalı fixture köprüsü, mevcut onay ve okuma kullanımı | Yerel sentetik PASS |
| Gerçek kullanıcı opt-in, amaç ve kapsam, iptal ve yeniden doğrulama | Ayrı ürün sahibi onayı; gerçek veri yok |
| 90 günlük sınır ve geçmiş/güncel dönem sunumu | Önizleme sınırı; 180 gün yetkisi yok |
| İzinli gerçek bağlamdan güvenli, saf adaptör; UI çıktı sözleşmesi ve geri dönüş | Tasarım/sonraki iş, üretim import yok |
| Ölçülen bağlam, geri bildirim ve yaşam döngüsü için ayrı karar | Açık; sessizce genişletilmez |
| #66 bağımlılık adayı / #65 tam birleşik CI | #66 4/4 PASS ayrı; #65 önceki 52773553502 platform/Android/iOS eski audit FAIL, WebKit PASS. Entegrasyon ayrıca onaylanır |
| Gerçek cihaz, kullanıcı pilotu ve uzman incelemesi | Açık |
| v1.0, yayın ve mağaza | Kabul yok |

Kaynak: 49 mevcut deney mjs + 3 üretim mjs + 1 fixture, 53/53 GitHub blob eşleşmesi. `node --test Today-AI-Engine/experiments/td-ii-01/integration-preview-v093.test.mjs`; tüm deneyler ayrıca çalıştırılır. v093-summary.json ve v093-cases.csv; `runIntegrationBenchmark()` ile yeniden üretilebilir.

Sıradaki dar adım: kullanıcı onayı ve kararla gerçek ürün bağlantısını açmadan önce, ayrı entegrasyon sözleşmesi/çıktı tasarımı ve test CI kapısına bu deneylerin dahil edilmesi. Güvenlik düzeltmelerinin ayrı insan onayını koru.
Son birleşik Node 24.24.0 deney koşusu 136/136 PASS (130 önceki + 6 yeni), 0 FAIL, 0 skip.
