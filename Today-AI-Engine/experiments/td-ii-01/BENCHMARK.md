# TD-II-01 — İlk sentetik sayısal referans benchmark'ı (v0.1)

28 Aralık 2026. Bu deney, #65'teki değişmemiş kişisel medyan/MAD prototipini **ayrı bir sabit sayısal referans kontrolü** ile karşılaştırır. Mevcut Today üretim motorunun iki kuralı farklı işlev ve çıktıya sahiptir; bu kontrol onun yerine geçmez. Üretim motoruna karşı üstünlük sonucu çıkarılmaz.

## Protokol
- Deney 4 sentetik profil (farklı merkez/yayılım) × 6 senaryo × 3 yön etiketi = 72 yön vakası ve 14 koruma vakası içerir. Sabit kontrolün referansı değerlendirme vakalarından ayrı, 5 sentetik kalibrasyon profilinin 150 geçmiş sayısal gözleminden elde edilir (medyan 10, MAD 10).
- İki yöntem aynı veri kabul/çekimserlik politikasını kullanır; yalnız referans merkezi ve yayılım kişiselleştirilir veya sabit kalır. Vaka etiketleri senaryo tanımından gelir; motor çıktısından türetilmez.
- Tam, aralıklı eksiklik, son dönemde blok eksiklik, aykırı geçmiş değerler, son 10 günde rejim değişimi ve değere bağlı eksiklik. Ek olarak eksik güncel değer, seyrek/sabit geçmiş, mükerrer tarih ve ileri tarih reddi.
- Burada parametreler değiştirilmemiştir; testin sonuçlarına göre ayar yapılmamıştır. Gelecek geliştirme için bu vakalar regresyon seti sayılacak, yeni ve ayrı holdout seti hazırlanacaktır.
- Başarı yön sınıfının veya koruma durumunun beklenen etikete tam eşleşmesidir. Çekimserlik ayrı sayılır; doğru sağlık tahmini, klinik doğruluk veya olasılık ölçümü değildir.

## Sonuç
| Ölçüt | Sabit kontrol | Kişisel referans |
|---|---:|---:|
| Toplam beklenen sonuç eşleşmesi | 44/86 | 81/86 |
| Yön vakası doğru | 30/72 | 67/72 |
| Yön vakası yanlış | 42 | 5 |
| Yön vakası çekimser | 0 | 0 |
| Koruma vakaları (doğru çekimserlik/ret) | 14/14 | 14/14 |

| Senaryo (her biri 12 vaka) | Sabit kontrol | Kişisel referans |
|---|---:|---:|
| Tam veri | 5 | 12 |
| Aralıklı eksik | 5 | 11 |
| Son dönemde blok eksik | 5 | 12 |
| Aykırı geçmiş değerler | 5 | 12 |
| Yakın geçmişte değişim | 5 | 8 |
| Değere bağlı eksik | 5 | 12 |

Kişisel motor 4 yakın dönem değişimi ve 1 aralıklı eksik vakasında beklenen aşağı yön yerine normal aralık sonucu verdi. Bu, 30 günlük referansın yeni rejime daha yavaş tepki verdiğini gösteren sentetik örnektir. Bir sonraki hipotez kısa/uzun pencere karşılaştırması ve değişim tespitine dayalı seçim, yetersiz yeni veri olduğunda çekimserlik; beklenen etiketlerin değişmesi değil. Yeni karşılaştırma önceden tanımlanmış rejim ve kontrol örnekleriyle bağımsız değerlendirme seti gerektirir.

## Sınırlamalar ve yeniden çalıştırma
Bu deterministik ve küçük tasarım, kişiselleştirme hipotezini sınamak için seçildi; örnekler bağımsız gerçek bireyler değildir, örneklem dışı genelleme veya klinik güvenilirlik kanıtı değildir. Sabit kontrolün pooled yayılımının geniş olması sonuçları etkiler; gerçek üretim algoritmasıyla ortak görev tanımı ayrıca gereklidir. Güçlü yön kadar 5 hata da belgelendi. Zamanlama, RAM, mobil CPU/batarya ve gerçek kullanıcı kabulü ölçülmedi.

```sh
node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs
node --input-type=module -e 'import {runBenchmark} from "./Today-AI-Engine/experiments/td-ii-01/synthetic-benchmark.mjs"; console.log(JSON.stringify(runBenchmark(),null,2))'
```

15 önceki birim +4 benchmark bütünlük testi = 19/19 yerel PASS. Ayrıntı `benchmark-v0.1-results.json` içinde. Üretim kodu, depolama, UI, mevcut AI kuralları ve yayın değişmedi; tüm platform/uzak CI tekrar edilmedi.
