# TD-II-01 v0.9.8 — Onaylı ikon ve sürüm kabul envanteri
30 Aralık 2026 · PR #65 taslak.

Onaylı sağdan açık yörüngeli TII ikonunun yerel orijinali (SHA256
ea33ff56a803e37c5617a1a0fb632377972cfff5d5483e8f822c22f8a6d215de) yeniden
tasarlanmadı. Yalnız 192/512/180 px PNG boyutları, dosya adları farklı;
eski v9 ikonları Git'te tutuldu. Manifest any+maskable, favicon, Apple
touch icon, SW ve native/test sunucusu allowlist'leri uyumlu. PWA id,
scope, start_url, app version, veri şeması, storage ve izinler aynı.
Shell 112→113, 160 giriş (3 eski ikon referansı 3 yeni ile değişti).
iPhone ana ekran önbelleği eski ikonu gösterebilir; fiziksel kabul gerekir.

Önceki CI 52795155495: Android/iOS PASS; platform audit ve araştırma PASS,
platform regresyon + AI integration FAIL; browser 208 PASS/2 FAIL.
Kök neden: önceki 111 cache, 150 shell, 241 HTML ID ve hash/copy pinleri;
iki browser hatası yanlış eski cache adını açıyordu (not kontrolüne henüz
ulaşmadı). Yeni ana ekran senaryoları önceki browser'da PASS. İnceleme
sonrası sadece yeni shell etiketi, 160 dosya, tam 13 ek ID (241 eski ID
korunuyor), tek ek script, iki değişen üretim hash'i ve 136 katalog ham
literal adresi güncellendi. 22 değişmeyen üretim hash'i pinned kaynaktan
birebir doğrulandı. Mevcut test assertions, audit, kayıt/veri kuralları
korundu. Katalog parent ref f582845d2d38638027bf038fe8a56314846b6095;
sourceSha256 yeni index hash'i; yalnız home.title TR/EN marka metni değişti.
Katalog İngilizce yayını hâlâ kapalı. Eski cache testi yeni cache'e bakar,
aynı dört gerçek entry ve kayıt/çevrimdışı kabulü kontrol eder.

Yerel 6/6 PWA hedefli ve 163/163 araştırma; SW event 38/38; 136/136 katalog
raw occurrence eşit; static 29/30 (eksik yerel tam repo kabuğu backup.html,
kaynak fixture eksik; CI gerçek repo 30/30 beklenir). Tam platform/AI,
Playwright ve native yeniden CI kabulü gerektirir. Yeni ikon PNG boyut
kontrolü ve manifest/SW referans testi PASS. Gerçek iPhone, birleşik CI,
kurucu kabulü, gerçek veri adaptörü, canlı yayın ve merge açık.
