# TD-II-01 v0.9 — Sentetik keşif eşiği ve bağımsız tohumlu holdout

30 Aralık 2026. Önceki PR #65 v0.8 head 0b3487c903284c2794cfcd000f749c2d0d00606c. Bu deney mevcut doğrulanmış ilişki çıktısını değiştirmez, yeni günlük keşif adaylarını ayrı etiketler. Üretim izni, şema, gerçek veri, UI, SW, model sağlayıcı veya dağıtım yok.

## Protokol
90 günlük 6 sentetik metrik, 3 Core ve 3 Health, aile başına 9 çift. Birinci/ikinci ardışık farkların sıra korelasyonları, aynı yönlü kronolojik üçte bir tekrarları, %80 toplam ve her bölümde %70 kapsama, en az 36 toplam ve 12 bölüm desteği. Eksik veri doldurulmaz. Skor en zayıf destek bileşenini kullanır; istatistiksel olasılık veya klinik güven skoru değildir. Önceki doğrulanmış sınıf korunur, eski yavaş keşif katmanı yeni günlük keşfe terfi ettirilmez (yavaş keşifler bu ölçümde sayılmaz).

Önceden tanımlanan grid 0.25..0.90 ve 1.01 (yeni keşfi devre dışı). Kalibrasyon: sadece 384 bağımsız çift ailesi (3 tür x128; beyaz, kalıcı AR, heterojen AR). Her türde herhangi bir önceki doğrulanmış veya yeni günlük keşif bildirimi olan aile sayısı kullanılır; 95% Wilson üst sınırı <=%5 olan ilk grid noktası seçilir. Bu bir araştırma işletim hedefidir, seçim sonrası veya eşzamanlı biçimsel hata kontrolü garantisi değildir. Holdout 960 farklı seed (384 null, 576 diğer) ve threshold sabit. Toplam 1344 aile/12096 çift. Sentetik aileler aynı model ailesinden; bağımsız dış veri veya klinik doğrulama değildir.

## Sonuç
Kalibrasyon 0.30; null 1/128, 0/128, 0/128. Holdout null 0/128 (beyaz), 1/128 (kalıcı), 0/128 (heterojen); üst sınırlar sırasıyla %2.91, %4.29, %2.91. 384 null ailede 1 yeni keşif, 0 önceki doğrulanmış bildirim. Aile düzeyinde ölçüm; çift bazında FDR veya evrensel yanlış alarm garantisi değildir.

| Holdout türü | n | Önceki doğrulanmış hedef | Ek günlük keşif hedefi |
|---|---:|---:|---:|
| Zayıf pozitif | 64 | 0 | 18 |
| Orta pozitif | 64 | 1 | 58 |
| Orta negatif | 64 | 3 | 54 |
| Güçlü pozitif | 64 | 63 | 0 |
| Güçlü negatif | 64 | 64 | 0 |

Orta güçte 4/128 doğrulanmış +112/128 ek keşif, toplam kapsanan 116/128; bunlar aynı güven düzeyinde değildir. Güçlü hedefler 127/128 doğrulanmış; güçlü negatif ailelerden ikisinde ayrıca bağlantısız keşif oluştu. Zayıf hedeflerin 46/64'ü yakalanmadı. İşaret değişimi, eksik orta blok, ortak yavaş döngü ayrı 64'er ailede 0 günlük bildirim. Gizli ortak sürücü 64/64 önceki doğrulanmış ilişki olarak kaldı (betimleyici ilişki mevcut; neden-sonuç veya doğrudan bağ ayırt edilemez). Bu açıklar korunarak raporlanmıştır. Yeni katman otomatik onay, öneri veya kesinlik sağlamaz.

## Tekrar üretim
- Node 24 ile `node --test Today-AI-Engine/experiments/td-ii-01/calibration-v09.test.mjs`.
- `runCalibration()` özet ve tüm holdout vaka kayıtlarını döndürür. `calibration-v09-summary.json`: grid ve holdout; `calibration-v09-cases.csv`: 960 holdout aile çıktısının kompakt kaydı.
- Önceki 40 deney .mjs kaynağının GitHub blob SHA eşitliği doğrulandı. v0.8 PR #65 CI platform/native Android eski bağımlılık denetimi engelinde; yeni düzeltme #66 bağımsız dört CI PASS, bu dala taşınmadı.
- Fiziksel cihaz, gerçek kullanıcı pilotu, ölçülmeyen etken, zayıf ilişki duyarlılığı ve dış veri doğrulaması açık. v1.0 kabul değil.

Son birleşik deney koşusu Node 24.24.0: 121/121 PASS (116 önceki + 5 yeni), 0 FAIL, 0 skip.
