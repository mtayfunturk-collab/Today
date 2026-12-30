# TD-II-01 v0.7 — Birleşik Ar-Ge ölçümü ve kabul boşlukları

30 Aralık 2026. PR #65, izole deney. Altı prototip yeniden yürütüldü; ürün motoru veya çalışma zamanı bağlantısı eklenmedi. Her görev farklı hedef ve birim kullanır; tek bir birleşik doğruluk skoru üretilmez.

## Önceki araştırmaların tekrar üretimi
| Sürüm | Sentetik görev | Kontrol | Deney |
|---|---|---:|---:|
| v0.1 | Kişisel seviye | 44/86 | 81/86 |
| v0.2 | Değişim, yeni küme | 100/137 | 110/137 |
| v0.3 | Eğilim, yeni küme | 90/137 | 133/137 |
| v0.4 | Çapraz alan günlük değişim ilişkisi | 69/108 | 108/108 |
| v0.5 | Ölçülen bağlam duyarlılığı | karşılaştırılabilir ortak kontrol yok | 77/96 |
| v0.6 | Sentetik sonraki tercih uyumu | 743/1440 | 887/1440 |

v0.3 eski v0.2 kümesinde 110→100 ve 30 çekimserlik; v0.5 19 eşdoğrusallık nedeniyle çekimserlik, 24 ayrı stres vakasında ölçülmeyen/doğrusal olmayan etkenlerin ayrıştırılamaması; v0.6 tutarlı yanıltıcı veri veya değişen tercih stresinde 288→96; bütün açıklar korunmuştur. Bunlar tasarlanmış sentetik senaryolardır. Kontroller mevcut Today üretim motorunun doğrudan kıyası değildir. Bilimsel özgünlük, gerçek kullanım yararı, gerçek hata oranı veya tıbbi anlam kanıtlanmamıştır.

## Yeni çoklu çift stres deneyi
64 farklı deterministik tohum x üç aile = 192 senaryo. Her aile 3 Core ve 3 Health sentetik seri, 90 gözlem ve 9 çapraz çift (1.728 çift). İlk aile bağımsız yenilikler, ikinci bağımsız fakat otokorelasyonlu günlük değişimler (0.92 katsayı), üçüncü yalnız bir pozitif bağlantı yerleştirilmiş. Diğer çiftlerin üretim mekanizmasında bağlantı yok. v0.4 eşiği değiştirilmedi. 
| Aile | Senaryo | Çift | Yerleştirilmiş/detekte edilen | Bağlantısız çiftte ilişki bildirimi |
|---|---:|---:|---:|---:|
| Bağımsız | 64 | 576 | 0/0 | 0 |
| Otokorelasyonlu | 64 | 576 | 0/0 | 1 |
| Tek bağlantı | 64 | 576 | 64/64 | 0 |
| Toplam | 192 | 1728 | 64/64 | 1 |

Tek olumsuz vaka persistent-increments-46056, core2-health0, negatif. Toplam 1.664 bağlantısız çift içinde 1 bildirim; bu yalnız örnekleme özgü sayımdır. Çoklu karşılaştırma ve otokorelasyon altında genellenebilir yanlış ilişki oranı değildir. Bu vaka sonraki iyileştirme için sabit regresyon; yeni bağımsız stres profilleri gerekir.

## Yerel mikrobenchmark
Node v24.24.0, Linux x64, bildirilen 9 mantıksal CPU; sekiz sabit girdi, her biri 100 ısınma+600 ölçüm, toplam 4.800 ölçüm. Yalnız saf çağrının duvar süresi; I/O veya arayüz yok. Girdi üretimi dışarıda. Aynı süreçte sıra halinde yürütüldü; JIT, GC ve paylaşılan ortam etkileri olabilir.

| Girdi | Medyan (ms) | P95 (ms) | En yüksek (ms) |
|---|---:|---:|---:|
| v0.1 366 satır | 1.00 | 2.86 | 28.88 |
| v0.2 366 satır | 1.13 | 3.50 | 14.18 |
| v0.3 366 satır | 2.33 | 4.67 | 9.22 |
| v0.4 6 x 90 satır | 1.45 | 2.80 | 37.58 |
| v0.4 6 x 366 satır | 4.43 | 8.70 | 106.24 |
| v0.5 3 x 80 satır | 0.82 | 2.71 | 24.10 |
| v0.6 36 geri bildirim | 0.055 | 0.199 | 3.42 |
| v0.6 + kişisel referans | 0.28 | 0.58 | 2.72 |

En büyük girdi JSON 78.032 bayt, çıktı 2.877 bayt. Süreç RSS öncesi 134.434.816 / sonrası 137.809.920 bayt, tek algoritmanın bellek maliyeti değildir; test süreç belleği ve GC dahil. Ölçümde p95 8.70 ms, uç değer 106.24 ms. Fiziksel iPhone, Android, WebKit enerji/termal/uzun oturum, CPU kullanım oranı veya gerçek ürün gecikmesi ölçülmedi. Bu değerler bir performans garantisi veya nihai kabul eşiği değildir.

## Test ve tekrar
89/89 hedefli Node testi (84 önceki + beş yeni). İlk 88/88, mikrobenchmark protokol smoke testi eklendi ve 89/89. Sonuçlar suite-results.json. Çalıştırma:
`node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs`
`node --input-type=module -e 'import {runInventory,runFamilyStress} from "./Today-AI-Engine/experiments/td-ii-01/whole-suite-benchmark.mjs"; import {runPerformance} from "./Today-AI-Engine/experiments/td-ii-01/local-performance.mjs"; console.log(JSON.stringify({inventory:runInventory(),family:runFamilyStress(),performance:runPerformance()},null,2))'`

## v1.0 kabul kararı: HAZIR DEĞİL
| Kapı | Durum |
|---|---|
| Hedefli yerel test | PASS |
| Tekrarlanabilir sentetik envanter | PASS |
| Otokorelasyon/çoklu karşılaştırma, bağlam ve tercih stres | AÇIK |
| Üretim motoruyla ortak hedefli kıyas | AÇIK |
| İstatistiksel kalibrasyon ve bağımsız uzman değerlendirmesi | AÇIK |
| Tam platform CI | AÇIK (önceki #288 platform ve Android audit FAIL; iOS queued, gerçek tarayıcı/WebKit sürüyor) |
| Fiziksel cihaz, batarya ve bellek ölçümleri | AÇIK |
| Gerçek kullanıcı, izin, pilot, entegrasyon | AÇIK |

Önerilen v0.7.1 düzeltme dilimi: otokorelasyon/çoklu karşılaştırma ve eksiklik yanlılığı, sabit olumsuz vaka + bağımsız yeni stres; bağlam ve geri bildirimde güvenli çekimserlik/geri alma protokolü; ayrı onaylı bağımlılık güvenliği işi; üretim motoruyla eş hedef kıyas tasarımı. Nihai v1.0 veya ürün yayını yapılmadı. Kod, kullanıcı verileri, UI, şema, manifest ve SW değişmedi; yalnız deney/test/doküman.
