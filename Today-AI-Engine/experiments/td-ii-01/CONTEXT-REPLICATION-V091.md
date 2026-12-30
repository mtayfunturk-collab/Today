# TD-II-01 v0.9.1 — Bağlam duyarlılığı ve ikinci dönem tekrarı

30 Aralık 2026; PR #65 v0.9 başı 2d346cd77b89bca617306a74e5d65d2e9dd2fb58. İzole sentetik Ar-Ge; mevcut üretim motoru, kalıcı veri, onay, UI, SW, izin ve dağıtım değişmez.

## Ölçülen bağlam
İzinli gerçek veri yok. 90 günlük sentetik sayısal iki metrik ve isteğe bağlı ölçülen sayısal bağlam. İlk deney (7 x 64) rank-space ortak ayarlama ile kaydırılmış karesel ortak etkenin 13/64 vakada yanlış biçimde retained etiketi alabileceğini gösterdi. Bu başarısızlık özette saklandı. Son aday ortak ölçülen bağlamın güncel ve bir gün gecikmeli farklarını ve karelerini birlikte ortogonal bazda sayısal uzayda ayarlar, ardından artıkların sıra korelasyonuna bakar. Tam ve iki kronolojik yarıda ayrı duyarlılık; %80 ortak kapsam ve yarıda en az 25 değişim. Artık varyansı %10 altındaysa ilişki ayrıştırılamaz (context-dominated); nedensellik veya bağlamın sebep olduğu iddiası değildir. Model aynı blokta fit edilir; tahmin değildir. Aykırı değerlere duyarlı olabilir. Ölçülmeyen bağlam context-not-measured, eksik bağlam inconclusive; hiçbiri bağımsızlık kanıtı değildir.

Yeni, farklı tohumlu 448 bağlam vakası: doğrusal, kaydırılmış karesel, gecikmeli ortak etken 192/192 bağlam baskın; bu üç grupta 0 retained. Güçlü kalan ilişki 64/64 retained-under-specified-checks. Zayıf kalan 24 başlangıç adayından 20 retained, 4 inconclusive; 40 başlangıçta aday yok. Ölçülmeyen ortak etken 64/64 not-measured (gizli etken tespit edilmedi); veri eksik 64/64 inconclusive. İlk 448 geliştirme vakası ve son 448 değerlendirme vakası farklı tohumlar, aynı sentetik jeneratör aileleri.

## İkinci dönem
Aynı metrik kimliği/domain, iki örtüşmeyen 90 gün; dönemler farklı deterministik tohum. v0.9 0.30 katmanı donduruldu. Yalnız ilk dönem keşif adayı, aynı yönde ikinci dönem aday/doğrulanmış işareti varsa replicated-exploratory; kesin ilişkiye terfi yok. İlk dönemin önceki doğrulanmış betimleyici sonucu değiştirilmez. Yani iki dönem arasında yön değişse eski doğrulanmış sonuç hâlâ geçmiş döneme ait kalır; güncel/kalıcı ilişki olarak sunulamaz. Bu deney 180 günlük sentetik tarih gerektirir; ürünün 90 günlük mevcut pencere sözleşmesine otomatik eklenmez.

576 aile x 2 dönem x 9 çift (10.368 çift-dönem değerlendirmesi):
| Tür | n | İlk doğrulanmış hedef | İlk keşif | Tekrarlanan keşif |
|---|---:|---:|---:|---:|
| Zayıf | 96 | 0 | 23 | 4 |
| Orta | 96 | 1 | 88 | 78 |
| Güçlü | 96 | 96 | 0 | 0 |
| Yön değişimi | 96 | 43 | 41 | 0 |

192 bağlantısız ailede 1 ilk keşif, 0 tekrarlanan keşif. Yön değişimi 41 keşif tekrar edilmedi, fakat 43 ilk dönem doğrulanmış sonuç korunuyor; kalıcılık sınıflandırması ayrı açık. Zayıf keşiflerin 19/23'ü ve orta keşiflerin 10/88'i tekrarlanamadı; daha düşük yanlış keşif karşılığında duyarlılık kaybı. Bağımsız dış veri, evrensel hata kontrolü veya güven olasılığı değildir.

## Kabul kriteri önerisi (v1.0 öncesi)
- [x] İzole sentetik doğrulama: ölçülen ortak etken risk etiketi, eksik/ölçülmemiş bağlamda ayrı belirsizlik; ilk deney hatası belgeli.
- [x] Aynı yönlü ikinci dönem keşifleri ayrı etiket; örtüşen dönem ve farklı metrik reddi.
- [ ] Zayıf örüntülere duyarlılık ve yanlış keşif dengesi, döneme özgü doğrulanmış gözlemin güncellik/kalıcılık sözleşmesi.
- [ ] Önceden kayda alınmış ölçütle ayrı gerçek veri/pilot, cihaz içi mobil CPU/enerji testi, alan uzmanı incelemesi.
- [ ] Araştırma dalında tam CI; güvenlik adayı #66 ayrı, CI 4/4 PASS. Birleştirme, üretim ve kullanıcı testi ayrı onay.

Özet v091-summary.json, vaka özeti v091-cases.csv. Tam kayıt `runV091()` ile tekrar oluşturulabilir. Önceki 43 deney .mjs kaynağı GitHub blob SHA eşitliği doğrulandı.

Birleşik deney koşusu Node 24.24.0: 125/125 PASS (121 önceki + 4 yeni), 0 FAIL, 0 skip.
