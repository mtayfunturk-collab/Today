# TD-II-01 v0.3 — Eğilim duyarlı referans deneyi

28 Aralık 2026. İzole tek metrik prototipi; üretim motoru, kişisel veri, şema ve arayüz değişmez.

## Hipotez ve yöntem
v0.2'nin yeterli destekli dönem değişimi korunur. Diğer geçerli vakalarda, geçmişin son 10 günlük kısmı ile önceki 20 günlük bölüm ayrılır. Theil–Sen medyan ikili eğim, yön uyumu, önceki dağılım ve artıkların sağlam dağılımı değerlendirilir. Referans son gözlenen güne sabitlenir, gelecek güne ekstrapolasyon yapılmaz. Seyrek fakat tutarlı ani değişim ve kısa süreli keskin değişim durumlarında sonuç üretilmez. Eşikler deneysel, bilinen yöntemler kullanılmıştır. Klinik çıkarım ya da çok değişkenli zekâ değildir.

## Yerel test
İlk denemede 38/39: kısa keskin değişim eğilim olarak sınıflandı. Geç ani sıçrama kontrolü eklendi; yeni benchmark tasarımı ve testleri sonrasında 41/41 hedefli test geçti.
`node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs`

## Sentetik kıyaslama
| Küme | v0.2 | v0.3 |
|---|---:|---:|
| v0.1 regresyon | 85/86 | 85/86 |
| v0.2 önceki sentetik küme (değişmeyen etiketler) | 110/137 | 100/137 |
| v0.3 yeni sentetik küme | 90/137 | 133/137 |
| Yeni yön | 73/90 | 86/90 |
| Yeni belirsizlikte çekimserlik | 0/30 | 30/30 |
| Yeni standart koruma | 17/17 | 17/17 |

Önceki kümede 30 yön vakası çekimser kaldı; eski yön etiketleriyle 10 net eşleşme kaybı vardır. Yeni kümede belirsizlik etiketleri veri desteğine göre önceden tanımlanmıştır, eski yön etiketleri değiştirilmemiştir. Yeni kümede dört yön hatası vardır (iki yukarı eğilim, bir aşağı eğilim, bir tek aykırı değer). Yeni küme ayrı sentetik profillerdir; bağımsız insan kohortu veya istatistiksel genelleme değildir. Tüm vaka çıktıları [trend-results.json](trend-results.json) dosyasındadır. Sabit eski kontrol üretim motoru değildir; üretime karşı adil kıyas, gerçek kullanıcı testi, eşik kalibrasyonu, çoklu metrik ve mobil ölçüm açıktır. Bu sonuçlar sürüm kabulü değildir.
