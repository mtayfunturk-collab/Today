# TD-II-01 v0.7.1 — İlişki sağlamlaştırması

30 Aralık 2026. İzole araştırma. v0.4, v0.5 ve v0.6 kaynakları değiştirilmedi. v0.7'nin sabit olumsuz vakası persistent-increments-46056 hedeflenir.

## Yöntem
v0.4 giriş doğrulama, alan sınırı ve ilk ilişki değerlendirmesini yeniden kullan. Yalnız v0.4 ilişki bildirdiyse, iki serinin aynı üç ardışık takvim günü mevcutken günlük farkların farkını al. İkinci farklar için en az 24 eşleşme ve %50 kapsam, örtüşmeyen üç takvim bölümünün her birinde en az 8. Pooled mutlak sıra korelasyon eşiği toplam olası çapraz çift sayısı 1 ise .65, 2–4 ise .70, 5+ ise .75. Her bölümde mutlak .5 ve önceki yönle uyum. Sabit ikinci fark, yetersiz kapsam veya uyumsuz yönde çekimserlik. Ham önceki ilişki katsayısı saklıdır, çekimserlikte yön çıktısı kaldırılır. v0.4 çekimser kalırsa yeni ilişki üretilmez. 

İkinci fark alma düşük frekanslı gerçek ilişkileri zayıflatabilir; kronolojik üç bölüm bağımsız örneklem değildir. Aile büyüklüğü eşiği deneysel bir muhafazakârlık politikasıdır, çoklu karşılaştırma için biçimsel p-değeri veya aile bazlı hata kontrolü değildir. Nedensellik ve gözlenmeyen etken ayrımı yok. No production import, local storage, network or personal data.

## Tekrar ve yeni stres
| Küme | Aile/senaryo | Çift | Yerleştirilmiş ilişki (v0.4→v0.7.1) | Bağlantısız çiftte bildirim (v0.4→v0.7.1) |
|---|---:|---:|---:|---:|
| v0.4 eski | 108 | 108 | 24→24 | 0→0 |
| v0.7 eski | 192 | 1.728 | 64→64 | 1→0 |
| Yeni etiketli | 128 | 1.152 | 64→64 | 3→0 |

Yeni küme 32 farklı deterministik tohum x sekiz mod yani 256 aile/2.304 çift. Etiketli dört mod: bağımsız, otokorelasyonlu bağımsız, bağlantılı pozitif, bağlantılı negatif. Diğer dört mod gözlem amaçlı: etiketli başarı / yanlış ilişki hesabına dahil edilmez. Önceki kümeler ve etiketler değişmedi. Yeni tohumlar ayrı sentetik kurgudur, istatistiksel bağımsız gerçek kullanıcı kohortu değildir.

| 32'şer gözlem amaçlı aile | Bildirilen ilişki v0.4 | v0.7.1 |
|---|---:|---:|
| Yavaş ortak örüntü | 32 | 2 |
| Seyrek bağlı veri | 0 | 0 |
| Ortak ölçülmeyen etken | 32 | 32 |
| Değere bağlı eksiklik | 18 | 4 |

Yavaş örüntünün kaybı gerçek olabilecek ilişkilerin de gözden kaçırılabileceğini gösterir. 32/32 ortak etken ilişkisinin kalması, gözlenmeyen karıştırıcının tespit edilemediğini; değere bağlı eksiklikte 4 ilişkinin kalması eksiklik yanlılığına çözüm gösterilmediğini ortaya koyar. Bu sayılar yanlış pozitif olarak etiketlenmemiştir. v0.5 ve v0.6 önceki sınırlılıkları değişmeden açık. Sonuçlardan gerçek yanlış pozitif oranı veya bilimsel yenilik çıkarılamaz.

## Yerel performans
Linux x64 Node v24.24.0, 6 metrik x 90 satır, 100 ısınma, her motor 400 ölçüm, sıra dönüşümlü. v0.4 medyan 1.70 ms, P95 4.42 ms, max 26.67 ms; sağlamlaştırılmış medyan 1.96 ms, P95 4.76 ms, max 97.33 ms. Fiziksel mobil cihaz veya garanti değil. Yeni motorun daha ağır uç çağrısı açık gözlem. Mikrobenchmark çıktısı hardened-performance-results.json, vaka kayıtları hardened-results.json (kompakt JSON).

## Test / kabul
97/97 hedefli yerel test (önceki 89 + 8). İlk 95/95; geri kalan iki koruma testiyle 97/97. Son yorum ve rapor alan adı düzenlemesinden sonra 8/8 hedefli tekrar. `node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs`. Önceki Actions #296 native Android/iOS ve platform dependency audit FAIL; tarayıcı/WebKit inceleme anında sürüyor. Fiziksel cihaz ve üretim kıyası açık.
v1.0 hazır değil. Önerilen v0.7.2: v0.5 bağlam duyarlılığı ve ölçülmeyen etken sınırının kullanıcıya açıkça ifade edilmesi, v0.6 yanlış/eskimiş geri bildirim riskinde öneri/ayrı onay ve geri alma kapısı, sentetik stres ve protokol; yeni gerçek veriye geçiş yok. Ayrı bağımlılık güvenliği işi ve gerçek pilot gereklidir. Birleştirme, yayın, şema ve kullanıcı verisi değişimi yapılmadı.
