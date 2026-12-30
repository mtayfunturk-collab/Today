# TD-II-01 v0.4 — Çok değişkenli ilişki deneyi

30 Aralık 2026. PR #65; v0.3 araştırma dalı üzerine yalıtılmış, üretimde import edilmeyen modül.

## Hipotez ve protokol
Aynı günlerde ölçülen iki sayısal serinin birlikte değişmesi, bağımsız modül özetlerinden farklı bir betimleyici gözlem sağlayabilir. İki farklı alan (Core ve Health) için, yalnız sentetik sayısal geçmiş kullanılır. Sky sembolik olduğu için sağlık/duygu çıkarımında kullanılmaz; Radio geçmişi/izinleri bu kapsamda yoktur. Bu karar üretim veri sözleşmesi veya izin değildir.

- 2–6 sentetik metrik, 30–90 gün, 366 satır/seri üst sınırı. As-of günü ve sonrasını reddet; bozuk/çift tarih, sınırsız değer ve ek alan reddi. Aynı takvim günü ve önceki gün her iki seride de mevcut değilse değişim hesaplama; veri doldurma yok.
- Her çapraz alan çifti için ardışık günlük farkların sıra korelasyonu (Spearman), kronolojik iki yarıda aynı yön desteği. Tüm pencere en az 24 eşleşme ve %50 kapsama; iki yarı ayrı ayrı en az 8; birleşik mutlak katsayı en az 0.65 ve iki yarıda en az 0.5. Sabit fark veya yön uyuşmazlığı çekimserliktir.
- Bu eşikler araştırma prototipi tercihidir; kişi verisiyle öğrenilmiş/kalibre edilmiş değildir. Katsayı güven olasılığı veya nedensellik değildir. Ham değer ve tarihleri sonuçta taşıma; hiçbir ağ, storage, izin veya üretim adapter'i yok. Çıktı yalnız ilişki, yön, katsayı, destek sayısı ve neden.
- Çiftler ayrı değerlendirilir; çoklu metrikli ortak regresyon, gecikme, karıştırıcı faktör ve çoklu karşılaştırma düzeltmesi henüz yok. Ortak gizli sürücü testinde ilişki görülebilir; sebep ileri sürülmez.

## Sabit sentetik kıyas
12 deterministik tohum, 9 senaryo, toplam 108. Kontrol: aynı tarihli **seviye** sıra korelasyonu, en az 24 kayıt, mutlak 0.65; eski üretim motoru değildir. v0.4 hedefi sadece aynı gün değişim ilişkisidir; gecikmeli senaryoda çekimserlik bu görevin beklenen çıktısı, gecikmeli etkinin yokluğu iddiası değildir.

| Senaryo | Kontrol | v0.4 |
|---|---:|---:|
| Pozitif | 12/12 | 12/12 |
| Negatif | 12/12 | 12/12 |
| Ortak doğrusal eğilim | 0/12 | 12/12 |
| Bağımsız | 8/12 | 12/12 |
| İlişki yönü tersine dönüyor | 10/12 | 12/12 |
| Seyrek | 7/12 | 12/12 |
| Sabit | 12/12 | 12/12 |
| Tek ortak uç değer | 8/12 | 12/12 |
| Gecikmeli | 0/12 | 12/12 |
| Toplam | 69/108 | 108/108 |

84 çekimserlik vakasında kontrol 39 ilişki bildirdi, prototip 0. 24 pozitif/negatif vaka ikisinde de eşleşti. Tasarlanmış sentetik senaryolarda gözlenen sonuçtur; istatistiksel hata oranı, bağımsız gerçek kohort, algoritmik yenilik veya ürün etkinliği iddiası değildir. Vaka kayıtları association-results.json; 57/57 hedefli yerel test (önceki 41 + 16 yeni). Test: `node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs`.

## Açık kapılar
v0.3 SHA f1236bc uzak Actions #266: gerçek tarayıcı/WebKit başarılı; Android/iOS native dependency audit ve platform test dependency audit başarısız. Kaynak bağımlılıklarına bu deneyde dokunulmadı. Yeni tam CI, gerçek cihaz, çoklu karşılaştırma ve model kalibrasyonu, eşik hassasiyeti, dış sentetik stres, izinli gerçek veri/pilot ve ürün faydası kabulü açık. Üretim entegrasyonu, şema, UI, deployment ve merge yok. Sıradaki adım v0.5: kontrollü bağlamsal veri sözleşmesi ve karıştırıcı faktörlere karşı stres deneyi.
