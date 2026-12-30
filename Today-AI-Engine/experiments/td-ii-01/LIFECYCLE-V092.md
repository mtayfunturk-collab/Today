# TD-II-01 v0.9.2 — Gözlemin dönem adresi ve yaşam döngüsü

30 Aralık 2026. PR #65 v0.9.1 head 25501bdbacb5dcf1bfa9c8aed488694145c9b9c0. İzole sentetik araştırma; v0.9 eşik 0.30, v0.7 önceki doğrulanmış ilişki sınıfı değişmez. Üretim, kullanıcı verisi, şema, izinler, UI, SW, bildirim ve dağıtım değişmez.

## Sözleşme
İki eşit uzunluklu, örtüşmeyen 90 günlük sentetik pencere (180 gün; boşluk varsa daha uzun). Metrik kimliği/domain eşit, değerlendirme tarihi açık, son pencere bitişinden önceki değerlendirme reddedilir. Her dönem kendi tarih aralığı, kanıt düzeyi ve yönüyle korunur; eski dönemin yönü yeni döneme taşınmaz. Son dönemin bitiş sınırı veya son eşleşen gün değerlendirmeden 7 günden daha eskiyse yeni gösterim yok. %80 birinci ve ikinci fark kapsamı, her üçte bir %70 ve en az 12 değişim, değişkenlik; yetersiz veri ve sabit fark ayrı olarak yetersiz kabul edilir. 7 gün ve kapsam eşikleri araştırma tasarım kararıdır, gerçek kullanıcı kalibrasyonu değil. Önceki pencerenin son eşleşmesi de yakın değilse karşılaştırma yapılmaz. Pencereler boşluklu ise son dönem kendi başına betimlenebilir ama geçiş sınıflandırılmaz.
- Aynı yön/aynı kanıt katmanı, yeni tespit, tekrar tespit edilememe, yön değişimi, daha zayıf/güçlü kanıt katmanı, iki dönemde tespit yok, yetersiz/eski veri ve dönem boşluğu.
- Kanıt katmanı değişimi etki büyüklüğü değişimi değildir. Tespit edilememe yokluk kanıtı değildir. Son dönem çıktısı bugünkü olay veya gelecekteki davranış garantisi değildir. Gizli ortak etkeni çözmez.

## Deney
14 aile x64 = 896 yeni sentetik iki dönemli senaryo, 16.128 çift-dönem (9 çapraz çift x2). Önceden sabitlenen ilişki/yön/eksik veri tasarımı ve farklı tohumlu iki dönem. 13 ilk aileden sonra geçmiş dönem sonu kayıt yetersizliği ayrı önceden tanımlı yapısal vaka olarak eklendi. Önceki ölçüm 819/832; son 883/896 hedef etiket eşleşmesi, 13 farklı sonuç korunur. Bu etiketler jeneratörün amaçlanan kanıt sınıfıdır; gerçek istatistiksel doğruluk değil.

| Aile | Eşleşme | Son dönem hedef gösterimi |
|---|---:|---:|
| Sabit pozitif/negatif | 128/128 | 128 |
| Yön tersine döndü | 64/64 | 64 |
| Yeni tespit | 64/64 | 64 |
| Tekrar tespit edilemedi | 64/64 | 0 |
| Daha zayıf kanıt | 58/64 | 59 |
| Daha güçlü kanıt | 57/64 | 64 |
| Bağlantısız | 64/64 | 0 |
| Son dönem blok eksik | 64/64 | 0 |
| Son dönem sonu eksik | 64/64 | 0 |
| Önceki dönem blok eksik | 64/64 | 64 (geçiş yok) |
| Önceki dönem sonu eksik | 64/64 | 64 (geçiş yok) |
| Eski değerlendirme | 64/64 | 0 |
| Dönem boşluğu | 64/64 | 64 (geçiş yok) |

Zayıflama hedefinde 5 tekrar tespit yok, 1 aynı katman; güçlenmede 5 yeni tespit, 2 aynı katman. 3 bağlantısız çift gösterimi farklı ailelerde çıktı; kalibrasyonun evrensel hatasızlık garantisi olmadığı sürüyor. 192 güncel eksik/eski hedefte 0 yeni gösterim. Eski ilişkinin geçmiş kaydı korunur, yeni dönem yönü asla eski kayıttan kopyalanmaz.

Yerel Node test kapısı, v092-summary.json ve v092-cases.csv; `runLifecycleBenchmark()` ile tekrarlanır. Önceki 46 deney .mjs kaynağı GitHub blob SHA ile eşleşmiştir. Fiziksel cihaz, gerçek pilot, 180 günlük veri sözleşmesi ve v1.0 kabul açık. #66 güvenlik adayı ayrı; #65 yeni CI ayrıca izlenir. Merge/deploy yok.

## Sıradaki öneri
Teknik Ar-Ge adayını daha fazla eşik eklemeden bütünleşik kabul ve ürünle bağlama sözleşmesine hazırlamak: 90 günlük mevcut ürün sınırı, izinli veriye adaptör, opt-in, tarih görünürlüğü, sömürü/yanıltıcı çıkarım koruması ve geri dönüş. Gerçek veri kullanımı ayrı onay.

Birleşik deney koşusu Node 24.24.0: 130/130 PASS (125 önceki + 5 yeni), 0 FAIL, 0 skip.
