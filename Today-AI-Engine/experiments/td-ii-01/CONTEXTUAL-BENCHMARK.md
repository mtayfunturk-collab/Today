# TD-II-01 v0.5 — Bağlam duyarlılığı

30 Aralık 2026. İzole araştırma dalı; ürün entegrasyonu veya kullanıcı verisi yok.

## Protokol
İki Core/Health sayısal seri ve önceden belirlenmiş bir ölçülen sentetik sayısal bağlam. v0.4 giriş doğrulama ve ham ilişki çıktısı korunur. Bağlam ayrı katı sözleşmeye tabidir; gerçek izin değildir. Sky, Radio, serbest metin, harici kaynak, kalıcı kayıt, gelecek/eşzamanlı as-of günü dışarıda. Üç seride de her iki ardışık gün mevcutsa farklar kullanılır; eksik veri doldurulmaz. 30–90 gün, en az 24 üçlü fark, %50 kapsama, iki kronolojik yarıda en az 8. Ölçülen bağlamın farkıyla kısmi sıra korelasyonu: (rxy-rxz*ryz)/sqrt((1-rxz²)(1-ryz²)). Herhangi bir ölçümde kalan sıra varyansı 0.1 altındaysa çekimserlik. Ölçülen bağlamın farkı sabitse çekimserlik. Ham v0.4 ile üçlü ortak örnek üzerinde ham ilişki aynı yön ve destek koşulunu sağlamalı; yoksa v0.5 yeni ilişki ileri sürmez. Ham / ayarlı katsayılar 0.65 birleşik, 0.5 iki yarı yön desteğiyle değerlendirilir. Ayarlanmış mutlak birleşik katsayı 0.35 veya altında, düşüş 0.3 veya üstünde ve yarılar 0.5 veya altında ise zayıflama; ters yön tekrar ederse yön değişimi. Diğer durumlarda çekimser. Eşikler deneysel ve kalibre edilmemiştir. Neden-sonuç, medikal yorum, olasılık, tahmin, öneri yok.

## Sonuç
120 sentetik vaka; 96 önceden etiketli, 24 gözlem amaçlı stres vaka. Etiketli vakada 77/96 tam eşleşme: 24 ilişki korunmuş, 5 bağlama duyarlı, 67 çekimser. 19/96 sapma: 12 ortak sürücü ve 7 ters yön vakasında yüksek eşdoğrusallık nedeniyle çekimserlik. Bunlar yanlış ilişki korunması değil, hedeflenen bağlam yorumunun verilememesidir.

| Senaryo | Eşleşme |
|---|---:|
| Ortak sürücü | 0/12 |
| Korunan pozitif ilişki | 12/12 |
| Korunan negatif ilişki | 12/12 |
| İlişkisiz | 12/12 |
| Seyrek bağlam | 12/12 |
| Sabit bağlam | 12/12 |
| Eşdoğrusal bağlam | 12/12 |
| Yön tersine dönüşü | 5/12 |
| Toplam | 77/96 |

Önceki v0.4 ham algoritma 96 vakanın 84'ünde ilişki bildirdi; v0.5 bunlardan 24'ünde ilişkiyi korudu, 5'inde duyarlılık bildirdi, 55'inde çekimser kaldı. Diğer 12 ham ilişkisiz vakada çekimserlik devam etti. 24 puanlanmayan stres vakası (12 doğrusal olmayan ortak etken, 12 ölçülmemiş ortak etken) tamamında ilişki korunur. Bu, yöntemin bu iki etkeni ayırt edemediği önemli sınırdır, nedensellik tespiti iddiası değildir. Çıktı 'ölçülen bağlamla ayarlamadan sonra ilişki korundu' olarak yorumlanmalı; bağlamın tüm olası etkileri kapsadığı anlamına gelmez.

## Test
İlk koşu 67/69: iki test örneğinde bağlamla aşırı eşdoğrusallık nedeniyle beklenen duyarlılık yerine çekimserlik geldi. Eşikler ve kıyaslama vakaları değiştirilmedi. Duyarlılık ve yön değişimi için bağımsız dengeli deterministik birim fikstürleri kullanıldı; aşırı ortak sürücü koruması için ayrı birim testi eklendi. Son hedefli yerel test 70/70 (önceki 57 + 13). Veri korumaları, sıra bağımsızlığı, bağlam yokluğu ve gizli etken sınırı test edildi. `node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs`. Vaka çıktıları contextual-results.json.

## Açık kapılar
Önceki Actions #274 native iOS/Android ve platform bağımlılık denetimleri FAIL, tarayıcı/WebKit inceleme anında devam ediyor. Üretim, gerçek kullanıcı, dış doğrulama, çoklu bağlam, doğrusal olmayan etken, eksik veri yanlılığı, eşik kalibrasyonu, çoklu karşılaştırma, fiziksel performans ve tam CI kabulü açık. Yeni bağlam özelliği nihai kabulde değil. v0.6 önerisi: yalnız sentetik geri bildirimle denetlenebilir adaptasyon; v0.5 açıkları teknik borç olarak taşınacak, gerçek öğrenme/izin yok.
