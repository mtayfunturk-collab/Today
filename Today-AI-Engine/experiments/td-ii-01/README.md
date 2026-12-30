# TD-II-01 — Kişisel referans deneyi (v0.1)

28 Aralık 2026. Today II hazırlık görevi #64. Taban: yayımlanmış sürümün envanter referansı `4061839b4dfdba7c8493d9f80dc1ecb82256cbac` (Today 2.23.3). Bu klasör ayrı bir araştırma dilimidir; üretim import'u, manifest/service worker, şema, depolama, UI, mevcut iki kural ve çok dönemli gözlem motoru değişmez.

## Hipotez
Aynı sayısal gözlem farklı kişisel geçmişlerde farklı betimleyici anlam taşıyabilir. Gözlemden önceki izinli sayısal günleri temsil eden sentetik girdilerden medyan ve medyan mutlak sapma (MAD) kullanılır. Bunlar bilinen matematiksel yöntemlerdir, özgün algoritma iddiası değildir.

## Sınırlar
- Tek sayısal metrik, tek gün için betimleyici çıktı. Klinik skor, teşhis, nedensellik, tahmin, öneri veya otomatik eylem yok.
- Varsayılan pencere 30 gün, deneysel 7–90 gün. En az 7 gözlenen gün ve %25 pencere kapsamı; 3.5 sağlamlaştırılmış sapma eşiği. Bunlar doğrulanmamış deney parametreleridir.
- Eksik gün impute edilmez. Sıfır MAD, eksik güncel değer ve yetersiz örneklemde çekimserlik; aynı/gelecek gün girdisi ve mükerrer tarih reddedilir.
- Takvim günü açık `YYYY-MM-DD` olarak gelir; zaman dilimi çözümleme host sorumluluğudur. Kişisel veri, harici servis, dosya, sistem saati ve kalıcı öğrenme yoktur. Mevcut Context Package/onay kapısına bağlanmadığı için gerçek kullanıcı girdisiyle kullanılmaz.
- Çok değişkenli analiz, belirsizlik kalibrasyonu, mobil CPU/batarya ölçümü ve gerçek kullanıcı faydası bu dilimde gösterilmedi.

## Test ve değişiklik kaydı
- 2026-12-28: saf prototip ve 15 sentetik birim testi eklendi. İlk koşu 13/14: aykırı değer testinde medyanın kesinlikle değişmemesi yanlış bir beklentiydi. Son kontrol merkezi değişimin 0.5 ile sınırlı olduğunu ve normal gözlemin sınıfının değişmediğini doğruladı; ayrıca bozuk istek reddi eklendi. Son yerel Node testi 15/15 PASS.
- Test: `node --test Today-AI-Engine/experiments/td-ii-01/personal-baseline.test.mjs`
- Bu kaynakların yerel eşdeğerleri bağımlılık kurmadan test edildi. Tüm platform/AI/CI kapıları yeniden yürütülmedi; üretimden bağımsız deney. Önceki native audit engeli #64'te ayrı kalır.

## Sonraki araştırma adımı
Mevcut kurallar ve çok dönemli gözlem farklı çıktı amaçlarına sahiptir. Onlarla güvenilir karşılaştırma için ortak hedef, sentetik referans doğruları ve eşit veri kapsamı tanımlanır; önceden kaydedilmiş hata/çekimserlik/performans ölçütleri kullanılır. Eksiklik mekanizması, değişen örüntü, aykırı değer ve kronolojik ayrım test edilir. Ölçüm sonucu iyileşme iddiası bu prototipten çıkarılmaz.

## Ek çalışma — 28 Aralık
İlk sabit sayısal kontrol karşılaştırması 86 vaka ile yürütüldü. Ayrıntı [BENCHMARK.md](BENCHMARK.md), vaka sonuçları [benchmark-v0.1-results.json](benchmark-v0.1-results.json). Mevcut üretim motoru ile ortak hedefli doğrudan karşılaştırma hâlâ açık. Toplam hedefli 19/19 test PASS.

## v0.2 — Değişim duyarlı referans (28 Aralık)
10/30 günlük yalıtılmış deney eklendi. Eski 86 vaka regresyon ve yeni 137 vaka sentetik değerlendirme; 31/31 hedefli test PASS. [Değişim benchmark raporu](CHANGE-BENCHMARK.md). Gelişim hipotezleri ve 27 yeni yön hatası açıkça kaydedildi. v0.1, üretim ve kullanıcı verileri değişmedi.

## v0.3 — Eğilim ve belirsizlik (28 Aralık)
41/41 hedefli yerel test; yeni sentetik küme 133/137, önceki v0.2 kümesi 100/137 (önceki 110/137; çekimserlik ödünleşimi). [Eğilim benchmark raporu](TREND-BENCHMARK.md). Üretim bağlantısı yok.

## v0.4 — Çok değişkenli ilişki deneyi (30 Aralık)
Yalıtılmış Core–Health sentetik çift analizi, ardışık farkların sıra korelasyonu ve iki kronolojik yarıda yön desteği. 57/57 hedefli yerel test; yeni 108 vaka kontrol 69/108, v0.4 108/108. [Rapor](ASSOCIATION-BENCHMARK.md). Sky/Radio çıkarımı, gerçek veri, nedensellik ve üretim entegrasyonu kapsam dışında.


## v0.5 — Bağlam duyarlılığı (30 Aralık)
70/70 hedefli yerel test; 96 etiketli sentetik vaka 77/96, 19 eşdoğrusallık çekimserliği; 24 ayrı stres vakasında önemli yöntem sınırı. [Rapor](CONTEXTUAL-BENCHMARK.md). Nedensellik, gerçek veri, çoklu bağlam ve üretim entegrasyonu yok.

## v0.6 — Geri bildirim tercihi (30 Aralık)
84/84 hedefli yerel test; 120/120 sentetik karar, sonraki tercih uyumu 743/1440→887/1440; ayrı 24 stres vakasında 288/288→96/288. [Rapor](FEEDBACK-BENCHMARK.md). Sadece Core sunum vurgusu; gözlem, gerçek kullanıcı, sağlık, üretim ve kalıcı öğrenme değişmez.

## v0.7 — Birleşik deney envanteri (30 Aralık)
89/89 hedefli yerel test; 192 yeni stres ailesi, 1.728 çift, 64/64 yerleştirilmiş ilişki, bir bağlantısız çift bildirimi. 4.800 yerel mikrobenchmark ölçümü; v1.0 kabul açık. [Rapor](WHOLE-SUITE-BENCHMARK.md).

## v0.7.1 — İlişki sağlamlaştırması (30 Aralık)
97/97 yerel test. Eski ve yeni etiketli ailelerde yerleştirilmiş ilişkiler korunurken bağlantısız bildirimler 1→0 ve 3→0; 128 ayrı stres ailesinde yavaş örüntü kaybı ve gizli/değere bağlı eksik etken sınırı açık. [Rapor](HARDENED-BENCHMARK.md). Nihai kabul yok.

## v0.7.2 — Ölçek, bağlam ve geri bildirim koruması (30 Aralık)
109/109 hedefli yerel test; yavaş örüntü keşif adayları, ek kapsam kapısı, ikinci bağlam dönüşümü, sentetik inceleme/onay/reset. Önceki kümelerin tekrarı; gizli etken, yanlış keşif ve onaylı yanıltıcı geri bildirim açık. [Rapor](GUARDED-V72-BENCHMARK.md).

## v0.7.3 — Bağımsız tasarlanmış sentetik stres ve kabul (30 Aralık)
111/111 hedefli test; 432 yeni senaryo, 48/48 güçlü ilişki, 0 bağlantısız kesin bildirim; bağlam ve geri bildirim sınırları sürüyor. 2.400 yerel ölçüm. [Kabul raporu](INDEPENDENT-V73-ACCEPTANCE.md). v1.0 hazır değil.

## v0.8 — Üretim kuralıyla ortak veri karşılaştırması
TD-II-01 v0.8 — Gerçek üretim multi-window tekrar kuralı ve deneysel günlük değişim ilişkisi aynı izinli sentetik veride: 168 vaka/7 aile; negatif 48/48, diğer 120 vakada negatif bildirim 0, pozitif 24/24, 96 çekimser; eski tekrar 24/48 ve diğer 120'de 96 (farklı çıktı anlamı, yanlış alarm sayılmaz). 116/116 yerel hedefli test; izin reddi sınırları geçti. PR #66 CI 4/4 PASS, ayrı tutuldu. Üretim ve gerçek cihaz/pilot değişmedi; v1.0 açık. Rapor: PRODUCTION-COMPARISON.md. [Rapor](PRODUCTION-COMPARISON.md).

## v0.9 — Ayrık sentetik kalibrasyon ve keşif
TD-II-01 v0.9 — 1344 sentetik aile/12096 çift; 384 null kalibrasyon, 960 ayrık seed holdout. 0.30 keşif eşiği, 384 holdout null ailede 1 keşif/0 doğrulanmış; orta ilişkiler 4/128 doğrulanmış +112 ek keşif, güçlü 127/128 doğrulanmış, negatif güçlü ailelerde 2 ek bağlantısız keşif. Gizli sürücü 64/64 betimleyici ilişki; zayıf 18/64. 121/121 yerel test. v0.8 CI eski audit engeli; #66 ayrı 4/4 PASS. Gerçek kullanıcı/fiziksel cihaz/nihai kabul açık. CALIBRATION-V09.md. [Rapor](CALIBRATION-V09.md).

## v0.9.1 — Bağlam ve dönem tekrarı
TD-II-01 v0.9.1 — 448 ilk geliştirme + 448 ayrık seed bağlam, 576 iki dönemli aile; yeni değerlendirme 1024. İlk rank ayarında karesel 13/64 retained hatası; sayısal ortak ayar sonrası doğrusal/karesel/gecikmeli 192/192 context-dominated, 64/64 güçlü retained, 64 ölçülmemiş ve 64 eksik bağlam ayrı belirsizlik. 192 null ailede keşif 1→0 tekrar, orta 88→78, zayıf 23→4; yön değişimi 41→0 keşif, 43 önceki dönem doğrulanmış kayıt korunuyor. 125/125 yerel test. Gerçek kullanıcı, cihaz, güncellik ve v1.0 açık. CONTEXT-REPLICATION-V091.md. [Rapor](CONTEXT-REPLICATION-V091.md).

## v0.9.2 — Dönem adresi ve yaşam döngüsü
TD-II-01 v0.9.2 — 896 sentetik iki dönemli aile/16128 çift-dönem, 883/896 hedef etiket. 128/128 sabit, 64/64 yön değişimi, 64/64 yeni, 64/64 yeniden tespit yok, 58/64 zayıf katman ve 57/64 güçlü katman; 192 güncel eksik/eski hedefte 0 gösterim. 3 bağlantısız çift bildirimi, 13 hedef farkı açık. 130/130 yerel test. Dönem etiketi, kapsam/freshness ve 180 gün deneysel; üretim/gerçek cihaz/pilot/v1.0 açık. LIFECYCLE-V092.md. [Rapor](LIFECYCLE-V092.md).

## v0.9.3 — Kapalı sentetik ürün köprüsü
TD-II-01 v0.9.3 — Kapalı sentetik ürün köprüsü: mevcut onay/context builder ve multi-window, v0.3 kişisel referans + v0.9 ilişki. 256 nominal +128 politika kombinasyonu, 128/128 politika (32 kapalı,52 ret,44 preview); 64 belirgin yön,96 abstain,32 eksik gün,32 aykırı hedef. İlk matris tüm kaynaklar kapalıysa ret beklentisini düzeltir; 136/136 son yerel test. 53 kaynak blob eşit. 180 gün/bağlam/öğrenme/devreye alma, gerçek cihaz/pilot, #66 ve v1.0 açık. INTEGRATION-PREVIEW-V093.md. [Rapor](INTEGRATION-PREVIEW-V093.md).


## v0.9.4 — Gözlem ekranı ve ortak test kapısı

30 Aralık 2026 — TD-II-01 v0.9.4 — Ayrı sentetik gözlem ekranı: iki bağımsız seçim, açık inceleme, kapsam değişiminde eski kartların silinmesi, durdur/reset. 72 kapsam-senaryo-dönem birleşimi, 9 yeni test; ilk eksik adet sunumu hatası düzeltildi. 21 zorunlu test dosyası, 145/145 yerel PASS, zorunlu dosya yoksa exit 1. Platform CI'ya ayrı araştırma kapısı eklendi; audit/izinler değişmedi. Önceki CI 52785382855 platform/Android audit FAIL, iOS cancelled, browser PASS. Tarayıcı demo/fiziksel cihaz/gerçek onay ve pilot açık, #66 ayrı, v1.0/merge/deploy yok. OBSERVATION-SCREEN-V094.md.
[Önizleme ve pilot kabul hazırlığı](OBSERVATION-SCREEN-V094.md).


## v0.9.5 — Günlük değer akışı

30 Aralık 2026 — TD-II-01 v0.9.5 — İki kurgusal gün: isteğe bağlı örnek kayıt, atlama, geri alma, reset; ayrı örnek geçmiş, nedensellik anlama kontrolü. 8 yeni test, 17/17 hedefli, 153/153 tüm deney, 22 zorunlu dosya. Loopback allowlist 3 izinli dosya 200 / 2 kapalı 404, 5 Playwright test x 2 proje eklendi; çalıştırma CI bekliyor, yerel browser yok. Önceki CI 52789775850 araştırma kapısı PASS, platform/Android/iOS audit FAIL; #66 ayrı. Kurucu protokolü, gerçek veri/cihaz/pilot/fiyat ve v1.0 açık. DAILY-LOOP-V095.md. Merge/deploy yok.
[Kurucu deneme ve kabul planı](DAILY-LOOP-V095.md).


## v0.9.6 — Taşınabilir kurucu önizlemesi

30 Aralık 2026 — TD-II-01 v0.9.6 — Taşınabilir sentetik kurucu önizlemesi: 15 pinned runtime blob, 17 SHA-256 doğrulamalı dosya + manifest; ZIP çıkarma ve HTTP 200 doğrulandı. Loopback varsayılan, isteğe bağlı açık özel LAN IPv4, sabit GET allowlist, CSP ve sıfır üretim veri/izin. İlk 2/4 ağ arayüzü sorgusu hatası düzeltildi, 4/4 hedefli, 157/157 tüm deney; 23 test dosyası. Önceki CI 52791456295 research PASS, platform/Android audit FAIL, iOS cancelled, browser henüz sonuçlanmadı. Gerçek iPhone/LAN ve kurucu kabulü, #66, gerçek pilot/v1.0 açık. FOUNDER-PREVIEW-V096.md. Merge/deploy yok.
[Kurulum ve kabul protokolü](FOUNDER-PREVIEW-V096.md).


## v0.9.7 — PWA entegrasyon adayı

30 Aralık 2026 — TD-II-01 v0.9.7 — Mevcut ana ekran Today II adı ve sentetik gözlem dialogu; Başla, PWA id/scope/start_url, ikon, schema, app version aynı. Shell 111→112; 9 ayrı runtime modülü exact native allowlist. #66 üç bağımlılık dosyası kaynak blob birebir, merge yok. Önceki 52792867630 browser 208/208 (10 demo), research PASS, audit FAIL. 5 yeni hedefli test, 162/162 yerel deney, 24 zorunlu dosya, yeni iki proje browser senaryosu CI bekliyor. Gerçek veri, ikon, fiziksel cihaz, birleşik audit ve canlı onay açık. PWA-ENTRY-V097.md.
[Entegrasyon kabulü](PWA-ENTRY-V097.md).


## v0.9.8 — Onaylı ikon ve kabul envanteri

30 Aralık 2026 — TD-II-01 v0.9.8 — Onaylı sağa açık yörüngeli PNG ikon 192/512/180; tarihsel ikonlar korunur, PWA identity/schema aynı, shell113/160. Önceki CI 52795155495 Android/iOS ve audit PASS; platform/AI eski pin FAIL, browser 208 PASS/2 eski cache FAIL. Tam 13 yeni ID/1 script, 2 hash ve 136 katalog kaynak adresi sürümle uyumlandı, 22 diğer hash birebir. 6/6 hedefli, 163/163 araştırma, 38/38 SW, 136/136 ham katalog; static 29/30 yerel kısmi checkout (backup.html eksik); tam CI ve fiziksel kabul açık. BRAND-AND-GATES-V098.md. Merge/deploy yok.
[Detay](BRAND-AND-GATES-V098.md).
