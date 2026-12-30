# TD-II-01 v0.7.2 — Çok ölçekli gözlem, bağlam duyarlılığı, geri bildirim incelemesi

30 Aralık 2026. Üç izole sentetik koruma modülü. Önceki v0.4/v0.5/v0.6/v0.7.1 kaynakları değiştirilmedi. Üretim motoruna import, UI, gerçek kayıt, dış ağ, sağlık eşiği veya depolama yok.

## A — Çok ölçek ve veri kapsamı
v0.7.1 sonucu korunur; yalnız v0.4 adaylarına ek değerlendirme. Önce eşleşen günlük farklar en az %80 ve üç takvim bölümünün her birinde %70 kapsam; aksinde çekimser. Bu politika örüntü kapsamını sınar, eksikliğin nedenini veya MNAR durumunu tanımaz. Kapsam yeterliyse v0.7.1 kesin ilişki çıktısı korunur (burada "confirmed", prototip doğrulama durumudur; gerçek bilimsel kesinlik değildir). Eğer yalnız ikinci fark doğrulaması başarısız olmuşsa, beş günlük örtüşmeyen değişim blokları, en az 12, üç bölümde en az 4. Tüm altı takvim günü iki seride mevcut olmalı, veri doldurma yok. Pooled sıra korelasyonu en az .8, üç bölümde en az .6 ve ham yönle uyum. Destek varsa sadece exploratory-slow-pattern; ana status abstain, yön çıktısı yok. v0.4 çekimserliği yeniden ilişkiye çevrilmez.

## B — Bağlam kontrolü
v0.5 doğrulanmış sözleşmesine bağlı iki önceden belirlenmiş duyarlılık kontrolü: orijinal günlük bağlam farkı ve aynı farkın ölçeklenmiş karesi. Kare dönüşüm eksik günler arasına değer eklemez; ardışık bölüm başında sıfırdan başlar. Bağlam değişkenlerinin doğrusal olmayan tüm biçimlerini, aracılık, zaman gecikmesi veya ortak gizli etkeni çözmez. İki analizden herhangi birinde bağlam duyarlılığı veya eşdoğrusallık varsa risk işaretlenir; sadece iki değerlendirme ilişkiyi aynı yönde korursa belirtilen iki kontrol altında ilişki korunmuş denir. Eşdoğrusallık duyarlılık riskidir, ilişki nedeninin tespiti değildir. Her geçerli sonuçta ölçülmeyen bağlamın dışlanmadığı ve nedensellik çıkarılmadığı açık sınırlama. Yeni dönüşüm yalnız sentetik incelemedir.

## C — Geri bildirim denetimi
v0.6 kalibrasyonu artık tek başına uygulanan tercih olarak kullanılmaz: yeni saf Node araştırma protokolü öneri üretir, gerçek motoru bağlamaz. SHA-256 özeti metrik, tarih, aday eşik, mod ve sıralanmış tüm sentetik geri bildirim satırlarına bağlıdır. Onay yoksa 3.5 varsayılan; tam eşleşen simüle onay varsa yalnız anlık kayıt için aday. Tarih, geri bildirim, metrik veya tercih değişiminde eski onay geçersiz; reset varsayılan. Özet gerçek kullanıcı kimliği, yetki, dijital imza veya kimlik doğrulama değildir. Arayüz, izin, saklama ve gerçek onay kaynağı yoktur. Doğru görünen ama yanıltıcı geçmişi gerçek onay dahi tespit edemeyebilir. 

## Kıyas
Bu aşama önceki sentetik kümelerin tekrar değerlendirmesidir; bağımsız yeni kohort yok. v0.7 192 etikette 64/64, v0.7.1 yeni 128 etiketli ailede 64/64 ilişki korunuyor, bağlantısız doğrulanmış bildirim 0. Yeni etiketli ailede 1 otokorelasyonlu bağımsız çift yanlış keşif adayı olarak görünür; kesin çıktı değildir.

| 32'şer stres ailesi | Önceki doğrulanmış | v0.7.2 doğrulanmış | Keşif adayı |
|---|---:|---:|---:|
| Yavaş örüntü | 2 | 2 | 30 |
| Seyrek bağlı | 0 | 0 | 0 |
| Ortak ölçülmeyen etken | 32 | 32 | 0 |
| Değere bağlı eksiklik | 4 | 0 | 0 |

Değere bağlı eksiklik modunda 18 aday kapsam nedeniyle çekimser (önceki 4 doğrulanmış dahil). Eksiklik türü tanısı değildir; düşük kapsamda potansiyel gerçek ilişkileri de gizleyebilir. 30 yavaş örüntü doğrulanmış ilişki olarak geri kazanılmadı, ayrı keşif adayıdır. Ortak ölçülmeyen etken 32/32 korunur: nedensel ayrıştırma hâlâ olanaksız. 

Önceki 120 bağlam vakasında 12 doğrusal olmayan ortak etkenin tamamında duyarlılık işareti (önceden 12 ilişki korunmuş); 12 ölçülmemiş ortak etkende ise ilişki her iki belirtilen kontrolde de korunuyor. 12 doğrusal ortak sürücü ve 12 eşdoğrusal bağlam risk işaretleri; 12 yön tersine dönüş de risk. 24 doğrudan pozitif/negatif ilişki korunmuş. 36 diğer durumda çekimser. Bu kategoriler önceki v0.5 etiketlerinden farklı; birleşik doğruluk skoru hesaplanmaz.

120 geri bildirim kararı: 24 öneri, otomatik eşik değişimi 0, simüle eşleşen onayla 24 değişim, tarih değişince 0 ve reset sonrası 0. 24 önceki yanıltıcı geçmiş/sonradan değişen tercih stresinde onaysız varsayılan 288/288 sonraki etiket, simüle onay verilirse 96/288; onay gelecekteki tercih doğruluğunu garanti etmez. Onaylı kullanım gerçek kullanıcıya açılmadan görünür geri alma, düzenli revalidasyon, kişisel veri/izin ve gerçek pilot gerekir.

## Test ve kapılar
İlk 11/11 yeni hedefli test, son stres testiyle toplam 109/109 (97 önceki +12). `node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs`. Vaka kayıtları v72-results.json. Yeni bağımsız senaryo, çoklu karşılaştırma biçimsel kalibrasyonu, yanlış keşif adayı, gizli etken, eksiklik yanlılığı, gerçek onay ve doğru tercih problemi açık. v0.7.3 bağımsız regresyon ve performans aşaması önerilir; v1.0 kabul edilmedi. Önceki #305 gerçek tarayıcı/WebKit PASS, platform ve native Android/iOS dependency audit FAIL. Fiziksel cihaz, üretim kıyası, gerçek pilot ve tam CI açık; merge/deploy yok.
