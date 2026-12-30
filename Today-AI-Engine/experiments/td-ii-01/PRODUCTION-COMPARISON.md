# TD-II-01 v0.8 — Üretim kuralı ile ortak girdi karşılaştırması

30 Aralık 2026. PR #65 tabanı `1818e408f9c09b2ea81a1538750a3289975c91fd`; üretim sürümü Today 2.23.3 release referansı 4061839. Bu araştırma yalnız test klasöründedir; üretim motoru, onay kapısı, veri/şema, UI, SW ve canlı site değişmez.

## Protokol
90 günlük 7 önceden tanımlanmış aile × 24 deterministik örnek (168 senaryo), 2040 kurgusal tarihler. Üretimdeki gerçek `buildTodayContext` ve `observeMultiWindow` kullanılır; eski motorun `core-short-sleep` preliminary-recurrence çıktısı, Core C ve 360 dk altı uyku iki veya daha fazla günde birlikte kaydedilince oluşur. Tamamen aynı izinli, son günlük kayıtlar deneysel `observeGuardedMultiscale` v0.7.2/3 girdisine aktarılır. Core C = 1, A = 0 yalnız bu sentetik deneyin ikili göstergesidir; ordinal ölçek, kullanıcı sağlığı veya klinik anlam değildir. Negatif günlük değişim ilişkisi, pozitif ilişki ve yetersiz destek aileleri üreticiden belirlenir. Her iki yöntemin kendi çıktıları ayrı sayılır; eski tekrarlama çıktısının istatistiksel ilişki olduğu söylenemez.

| Aile | n | Eski tekrar | Yeni negatif | Yeni pozitif | Yeni çekimser |
|---|---:|---:|---:|---:|---:|
| Bağlantılı, eşik altı/üstü | 24 | 24 | 24 | 0 | 0 |
| Bağlantılı, iki seviye eşik üstü | 24 | 0 | 24 | 0 | 0 |
| Bağımsız kısa kayıt | 24 | 24 | 0 | 0 | 24 |
| Sabit kısa kayıt | 24 | 24 | 0 | 0 | 24 |
| Ters yön | 24 | 0 | 0 | 24 | 0 |
| Seyrek bağlantılı | 24 | 24 | 0 | 0 | 24 |
| Orta blok eksik | 24 | 24 | 0 | 0 | 24 |

Negatif ilişki hedefi 48/48; diğer 120 vakada negatif kesin bildirim 0. Önceki üretim kuralı 24/48 negatif hedefte tekrar bildirir; diğer 120'de 96 tekrar bildirir. Bunlar eski kural için yanlış alarm değildir: tekrar ve ilişki farklı hedeflerdir. Yeni yöntem pozitif yönü 24/24, eksik destek ve bağımsız/sabit toplam 96/96 çekimserliği gösterdi. Rastgele üretilmiş belirgin örüntüler gerçek kullanıcı doğruluğu ya da bağımsız dış doğrulama değildir; ortak gizli sürücü, MNAR ve daha zayıf/daha yavaş örüntüler önceki stres ölçümlerinde açık kalmıştır.

## Kontroller
- Gerçek üretim kaynakları 3 dosya (context builder, consent, multi-window observer) ve sentetik referans fixture, ilgili deney kaynakları GitHub blob SHA ile eşleşti.
- 38 deney mjs dosyasının önceden mevcut kaynak hashleri eşleşti. Node 24.24.0, `node --test *.test.mjs`: 116/116 (111 eski + 5 yeni), 0 fail, 0 skip. İzin kapalı ise health 0, deney çekimser; tüm onay reddedilince bağlam reddi. Aynı seed tekrarının sonuçları birebir.
- PR #66 güvenlik adayı 51edce56dd0ef65a489bda967b874ca28baa2661 Actions 52765062045 dört iş PASS (platform, browser/WebKit, Android, iOS unsigned simulator); PR #65'e güvenlik değişiklikleri taşınmadı. Bu deneyin ayrı yeni CI durumu ayrıca izlenmelidir.
- 168 vaka sonuçları JSON; çalıştırma: `node --test Today-AI-Engine/experiments/td-ii-01/production-comparison.test.mjs`.
- Fiziksel cihaz, pil/mobil CPU, gerçek pilot, kalibrasyon, hakem/uzman doğrulaması, özgünlük ve v1.0 kabul açık. Sağlık verisi veya otomatik eylem yok. 
