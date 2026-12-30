# TD-II-01 v0.2 — Değişim duyarlı kişisel referans deneyi
28 Aralık 2026, #64 / #65. v0.1 prototipi ve ilk 86 vaka değiştirilmedi.

## Yöntem ve önceden seçilen parametreler
30 günlük v0.1 referansını varsayılan olarak koru. Önceki 20 gün ve son 10 günün gözlenen değerlerinden ayrı medyan/MAD hesapla. Son 10 günde ≥7, önceki 20 günde ≥12 gözlenen gün; iki pencerenin de MAD değeri pozitif. Medyan farkı / (1.4826 × maksimum MAD) mutlak değerce 2.5'i aşarsa son 10 günlük referansı seç; aksi halde 30 günlük referansı koru. Pencereler örtüşmez, güncel değer seçimde kullanılmaz, gelecekteki veri ve mükerrer tarih mevcut motorun kapısından geçemez. Yetersiz destek veya sıfır pencere yayılımında değişim değerlendirmesi inconclusive, uzun dönem betimleyici sonucu varsayılan. Bu çıkış yeni davranış hakkında kesinlik iddiası değildir. Bu parametreler deneysel; gerçek veri kalibrasyonu yok.

## Ayrı sentetik değerlendirme
Eski 86 vaka regresyon seti; ayrıca 5 farklı sentetik profil, farklı değer/yayılım ve gürültü düzeni, 8 senaryo × 3 yön =120 vaka +17 koruma vakası. Vaka tanımları ve parametreler ilk yürütümden önce yazıldı; sonuç sonrası değiştirilmedi. Bu yeni sentetik değerlendirme seti gerçek bağımsız kişilere veya klinik altın standarda karşılık gelmez.

| Ölçüm | v0.1 | v0.2 |
|---|---:|---:|
| Önceki 86 vaka | 81 | 85 |
| Önceki yakın değişim (12) | 8 | 12 |
| Yeni 137 vaka | 100 | 110 |
| Yeni yön (120) | 83 | 93 |
| Yeni koruma (17) | 17 | 17 |

| Yeni senaryo (15/vaka grubu) | v0.1 | v0.2 |
|---|---:|---:|
| Stabil | 15 | 15 |
| Kalıcı yukarı değişim | 10 | 15 |
| Kalıcı aşağı değişim | 10 | 15 |
| Kademeli yukarı değişim | 10 | 10 |
| Tek yakın aykırı değer | 15 | 15 |
| Kısa süreli değişim | 8 | 8 |
| Son dönem çok seyrek | 5 | 5 |
| Küçük değişim | 10 | 10 |

30 yeni yakın referans seçiminin tamamı kalıcı yukarı/aşağı değişim senaryolarında gerçekleşti. Stabil, tek aykırı ve seyrek yakın veri durumlarında kısa pencere seçilmedi. Önceki aralıklı eksik vakalardaki tek hata kaldı. Yeni sette 27 yön etiketi eşleşmedi; kısa, küçük, kademeli ya da seyrek değişim koşulları açık. Özellikle yakın veri azsa uzun referans yeni durumu temsil etmeyebilir. Bu sonuç güvenilirlik kalibrasyonu değildir; yeni geliştirmede belirsiz değişim durumunda uygun çekimserlik ve eğilim modeli araştırılmalı. Bu 137 vaka bundan sonra geliştirme/regresyon setidir; gelecek seçimi değerlendirmek için yeni önceden tanımlı holdout şart.

## Tekrar üretim ve sınırlar
```sh
node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs
node --input-type=module -e 'import {runChangeBenchmark} from "./Today-AI-Engine/experiments/td-ii-01/change-benchmark.mjs"; console.log(JSON.stringify(runChangeBenchmark(),null,2))'
```
31/31 hedefli yerel test (15 v0.1 birim, 4 ilk benchmark, 9 v0.2 birim, 3 yeni benchmark kontrolü); vaka sonuçları `change-benchmark-v0.2-results.json`. 10/30 günlük deneydir; 7/90/365 gün uyarlaması, çok değişkenli zekâ, klinik fayda, kullanıcı değeri, cihaz performansı veya üretim kabulü iddiası yok. Üretim motoru, mevcut veri sözleşmeleri, depolama, SW ve canlı yayın değişmedi. Tam platform/uzak CI yeniden çalıştırılmadı.
