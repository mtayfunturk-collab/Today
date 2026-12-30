# TD-II-01 v0.9.6 — Taşınabilir kurucu önizlemesi

30 Aralık 2026 · PR #65 araştırma dalı · yalnız sentetik veriler.

## Paket
`node Today-AI-Engine/experiments/td-ii-01/build-founder-preview-v096.mjs NEW_DIRECTORY SOURCE_COMMIT`
Yeni klasör şartı; mevcut klasör değiştirilmez. 15 sabit runtime dosyası (12
araştırma, mevcut üç AI yardımcı modülü), yerel başlatıcı, Türkçe kılavuz ve
17 dosyanın SHA-256 manifesti = 18 dosya. Kaynak referansı çağıranın verdiği
commit; dosya eşitliği ayrıca doğrulanır. SHA manifesti dijital imza değildir.
Paket kaynak referansı bd8580a3e9f86b2c6f02e72407e8c3217501be9e; 15/15 pinned
runtime blob eşitliği kontrol edildi. Taşınabilir ZIP ayrıca çıkarıldı,
manifesti ve yerel HTTP 200 sonucu doğrulandı.

`node preview-server.mjs` varsayılan yalnız loopback ve geçici port. Tam adres
terminalde görünür. Kendi güvenilir yerel Wi-Fi ağında isteğe bağlı
`node preview-server.mjs --lan PRIVATE_IPV4` açıkça belirtilen, bilgisayara
atanmış RFC1918 IPv4 adresine bağlanır; 0.0.0.0 veya dış IP kabul edilmez.
LAN aktarımları HTTP, yalnız sentetik veri; özel ağla sınırlı tut, internete
açma, firewall kapatma, port yönlendirme yapma. Kullanıcı kendisi başlatır;
gerçek cihazda bağlantı henüz denenmedi. Ctrl+C ile kapatılır. Gerçek PWA,
yükleme, native, kişisel veri, sağlık izni, üretim sunucusu veya deploy yok.

Yerel sunucu SHA kontrolünden sonra sabit runtime byte'larını belleğe alır;
rastgele oturum yolu ve kesin allowlist ile sadece GET sunar; kaynak dışı
manifest/kılavuz/başlatıcı, rapor, query, traversal ve POST 404. CSP dış
bağlantıları engeller, no-store, nosniff, referrer yok, iframe yok. Üretim
test sunucusu ve mevcut PWA değişmedi. Gerçek onay/izin sözleşmesi değildir.

## Test sonucu
4 yeni paket testi. İlk 2/4: sandbox'ta networkInterfaces() varsayılan
argümanı loopback için bile çalıştırıldığı için hata; loopback önce
doğrulanıyor, seçili LAN arayüzü okunamazsa reddediliyor. Son 4/4 PASS.
Bütün 23 zorunlu test dosyası 157/157. 15 route HTTP 200 ve byte eşitliği,
7 kapalı yol/POST ret, değişiklik sonrası cache'in ilk doğrulanmış byte'ı
sunması, manifest bozulması ret, mevcut klasör ret. Fiziksel LAN ve iPhone
Safari kabulü yok; önceki CI 52791456295 araştırma PASS, platform/Android
audit FAIL, browser sürüyor, iOS queued (kayıt anında). Yeni CI sonucu
beklenir; #66 bağımlılık PR'ı ayrı. v1.0/release/merge/deploy yok.

## Kurucu kabul ve kayıt
| Kontrol | Hedef | Sonuç |
|---|---|---|
| İlk açılış | Kapalı analiz, kişisel veri okunmuyor | Ölçülmedi |
| İlk örnek kayıt | Yardımsız, öneri ≤30 sn | Ölçülmedi |
| Atla/geri al | Zorlanmadan, hayali kayıt yok | Ölçülmedi |
| Gözlem anlatımı | Dönem + birlikte değişim + nedensellik yok | Ölçülmedi |
| Durdur | Her iki oturum ve kartlar temiz | Ölçülmedi |
| iPhone Safari | Taşma/klavye/yenileme/geri-ileri | Ölçülmedi |
| Değer | Yarın niye açardın? | Görüşülmedi |

Kayıt süresini kronometreyle ölç, yanlış dokunuş ve yardım ihtiyacını not et.
İlk kendi cümlesiyle yorum bilgisini açıklama sorusundan önce al. Katılımcıya
özel gerçek veri isteme; kurucu sonucu alınmadan 3 kişi/48 saat pilot,
gerçek veri adaptörü, fiyat/elde tutma doğrulaması veya tamamlandı iddiası yok.
