# TD-II-01 v0.7.3 — Bağımsız tasarlanmış sentetik stres, regresyon ve kabul kararı

30 Aralık 2026. Algoritma kaynakları değişmedi; yalnız ölçüm, test ve belge. Yeni xorshift PRNG, normal yenilikler, 24 farklı tohum, farklı sentetik tarihler ve farklı senaryo parametreleri. Bu ayrı tasarlanmış sentetik testtir; gerçek bağımsız kullanıcı kohortu veya bağımsız uzman doğrulaması değildir. Sonuç sonrası eşik ayarı yapılmadı.

## A — Çift ve ölçek stresi
192 aile x 9 çapraz çift = 1.728 çift. 96 etiketli aile/864 çift, 96 davranış gözlem ailesi/864 çift.
| Mod | v0.7.1 ilişki | v0.7.2 ilişki | Keşif adayı |
|---|---:|---:|---:|
| Bağımsız beyaz yenilik | 0/24 | 0/24 | 0 |
| Bağımsız otokorelasyon | 0/24 | 0/24 | 0 |
| Güçlü pozitif | 24/24 | 24/24 | 0 |
| Güçlü negatif | 24/24 | 24/24 | 0 |
| Orta güçlü bağ (puanlanmayan) | 10/24 | 10/24 | 5 |
| Yavaş bağ (puanlanmayan) | 0/24 | 0/24 | 24 |
| Blok eksikliği (puanlanmayan) | 24/24 | 0/24 | 0 |
| Ortak gizli etken (puanlanmayan) | 24/24 | 24/24 | 0 |

Etiketli 48 güçlü ilişki 48/48, 816 bağlantısız çiftte 0 kesin bildirim ve 0 yanlış keşif aday bildirimi. Önceki v0.7.2 regresyonunda gözlenen 1 yanlış keşif adayı ortadan kalkmış sayılmaz; algoritma değiştirilmedi. Eksik blokta 24 ilişkiden tamamı kapsam nedeniyle çekimser; gerçek bağlantı kaybı pahasına koruma. Orta güçte 10 ilişki, 5 keşif; yavaş örüntülerin 24'ü kesin değil keşif olarak bulunur. Gizli ortak etkenin 24/24'ü ilişki olarak kalır; nedensellik yok. Basit örneklem sayımı gerçek yanlış ilişki oranı değildir.

## B — Bağlam
144 vaka, 24'er alt grup.
| Mod | Duyarlılık işareti | Belirtilen iki kontrolde ilişki korunmuş | Çekimser |
|---|---:|---:|---:|
| Doğrusal ortak etken | 24 | 0 | 0 |
| Karesel ortak etken | 22 | 0 | 2 |
| Kaydırılmış karesel ortak etken | 20 | 2 | 2 |
| Gizli etken | 0 | 24 | 0 |
| Korunan doğrudan ilişki | 0 | 24 | 0 |
| Eksik bağlam | 0 | 0 | 24 |

Kaydırılmış karesel modelde 2/24 ilişki korunmuş, 2 çekimser; ikinci dönüşüm her doğrusal olmayan etkeni dışlayamaz. Gizli etkenlerin tamamında ilişki korunur. Gözlemler bağlam duyarlılığı riskini betimler; nedensel iddia veya klinik anlam yok.

## C — Geri bildirim
96 farklı sentetik geçmiş, 1.152 daha sonraki tercih etiketi. 48 öneri, otomatik değişim 0, simüle onaylı 48, eski onay ve reset sonrası 0. 
| Mod | Varsayılan eşleşme | Simüle onaylı eşleşme |
|---|---:|---:|
| Stabil | 144/288 | 288/288 |
| Değişen | 288/288 | 288/288 |
| Tutarlı yanıltıcı geçmiş | 288/288 | 144/288 |
| Seyrek | 144/288 | 144/288 |
| Toplam | 864/1152 | 864/1152 |

Toplamda iyileşme yoktur. Simüle onay stabil tercihte yarar, yanıltıcı geçmişte aynı büyüklükte zarar yaratmıştır. Onay gerçek kimlik/izin değildir, gerçek adaptasyon için yeterli koşul değildir. Varsayılan kapalı ve geri alma kapısı korunmalı; gerçek kullanıcı testi ve geri bildirim güvenilirliği protokolü gereklidir.

## D — Yerel performans
Node v24.24.0 Linux x64, 100 ısınma ve iki sürüm için 400'er dönüşümlü ölçüm, üç görev, 2.400 ölçüm.
| Görev | Önceki medyan | v0.7.2 medyan | Önceki P95 | v0.7.2 P95 |
|---|---:|---:|---:|---:|
| 6x90 ilişki/ölçek | 1.73 ms | 1.89 ms | 3.96 ms | 4.04 ms |
| 3x84 bağlam | 0.84 ms | 1.93 ms | 2.53 ms | 6.06 ms |
| Geri bildirim incelemesi | 0.063 ms | 0.087 ms | 0.428 ms | 0.679 ms |

İkinci bağlam dönüşümü ek maliyet oluşturuyor. v0.7.2 maksimum çağrılar 11.15/12.62/7.90 ms. Fiziksel mobil, PWA UI, CPU yüzdesi, batarya, sıcaklık ve bellek ayrı kapıdır. Önceki v0.7 sonuçlarından farklı fixture/ortam etkileri olabilir; doğrudan dönemler arası performans kıyaslaması değil.

## E — Test ve v1.0 kapı kararı
111/111 hedefli yerel Node test (109 eski + 2 yeni). `node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs`. Yeni vaka çıktıları independent-v73-results.json, ölçümler local-v73-results.json. 432 farklı yeni sentetik senaryo (192+144+96; görev hedefleri farklı, toplam doğruluk skoru yok).

| Kabul kapısı | Durum |
|---|---|
| Yerel deney regresyonu | PASS |
| Yeni etiketli güçlü ilişki stres | PASS |
| Orta/yavaş örüntü, eksiklik yanlılığı, ölçülmeyen etken | AÇIK |
| Doğrusal olmayan bağlam kapsamı | AÇIK |
| Geri bildirim güvenilirliği/gerçek onay ve tercih yararı | AÇIK |
| Önceki üretim motoruyla ortak hedefli kıyas, eşik kalibrasyonu, uzman incelemesi | AÇIK |
| Tam CI bağımlılık güvenliği | FAIL |
| Fiziksel mobil ölçüm / gerçek pilot / ürün entegrasyonu | AÇIK |

Önceki #314 CI logları inceleme anında: platform test auditinde parse5 için 1 high; native Android auditinde 5 bağımlılık bulgusu (cross-spawn critical, tar high, glob/minimatch/semver moderate); iOS aynı audit adımında FAIL; tarayıcı/WebKit sürüyor. Bunlar mevcut CI log raporlarıdır, üretim istismar doğrulaması değildir. Paket/lockfile değişmedi. Ayrı dar güvenlik işiyle bağımlılık ağacı, düzeltilebilir sürümler, regresyon ve yeniden CI incelenmeli; audit seviyesini düşürme veya force güncelleme yok.

**Karar: TD-II-01 araştırma prototipleri ve ölçüm kaydı hazır, v1.0 teknik/ürün kabulü HAZIR DEĞİL.** Alt paketlerin geri kalanını durdurmadan TD-II-05 güvenlik kapısını ayrı görevde ele almak, ardından TD-II-01 için gerçek veri/izin olmadan ortak hedefli üretim kıyası tasarlamak ve pilot/uzman doğrulamasını planlamak önerilir. Üretim entegrasyonu, merge/deploy, kullanıcı veri değişimi yok.
