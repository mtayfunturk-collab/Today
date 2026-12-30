# TD-II-01 v0.6 — Kontrollü sentetik geri bildirim adaptasyonu

30 Aralık 2026; PR #65. Tek Core metriğinin deneysel sunum vurgusu, gerçek kullanıcı verisi ve üretim bağlantısı yok.

## Deney tasarımı
v0.3 gözlemi ve v0.4/v0.5 ilişki araştırmaları değiştirilmedi. Yeni saf modül yalnız Core'daki mevcut betimleyici gözlemin vurgulanıp vurgulanmayacağını seçer; gerçek arayüz, bildirim, sağlık, güvenlik, gözlem sınıfı veya klinik eşik değişmez. Kullanıcı tercihi ile gözlemin teknik doğruluğu ayrı tutulur. Modülün synthetic alanı izin mekanizması değildir. Kalıcı öğrenme, dosya, ağ veya depolama yok; her istek açık mod ve geçmişle yeniden hesaplanır.

- Varsayılan mutlak puan 3.5 üzeri gözlem vurgusu. Adaylar yalnız 4 ve 4.5; üst sınır 4.5. Normal/çekimser/geçersiz gözlemden vurgu üretilmez. 4.5 üzeri gözlemler korunur. Bu sayılar doğrulanmamış Ar-Ge parametreleridir.
- 60 günlük geçmiş, en fazla 90 satır, tek metrik ve gün başına tek geri bildirim. Yalnız daha önceki gün, sonlu ve 3.5 üzeri mutlak sentetik puan, useful/not-useful etiketi. Mükerrer, metrik karışması, gelecek, ek alan reddedilir. Vurgulama bir sağlık tavsiyesi veya alarm değildir.
- İlk 40 günlük dönem en az 12, son 20 gün en az 8 geri bildirim; her iki dönemde her etiketten en az 3. Aday yalnız önceki dönemden seçilir: en az iki ek isabet, faydalı vurguyu kaçırmama; eşitlikte varsayılana en yakın aday. Sonraki doğrulamada aynı şart sağlanmazsa aday yeniden ayarlanmaz, varsayılana dönülür. İzin kapalı/reset/az veya çelişkili veri varsayılan. Sonraki değerlendirme etiketleri aday seçimine dahil edilmez.
- Feedback satırlarının gerçek gözlemle otantik bağlanması, kullanıcı kimliği, izin, depolama, silme ve yeniden doğrulama sözleşmesi bu sentetik deneyde yoktur. Tutarlı yanıltıcı geri bildirim veya sonradan değişen tercih tespit edilemeyebilir.

## Ölçüm
12 deterministik profil x 10 senaryo = 120 sentetik karar; 120/120 beklenen adaptasyon veya varsayılan. 24 stabil senaryoda adaptasyon; 96 varsayılana dönüş/koruma. 12 ayrı sonraki gözlem etiketi/senaryo = 1.440 sentetik etiket karşılaştırması (teknik doğruluk değil, simüle tercih uyumu).

| Senaryo | Karar eşleşmesi | Sabit tercih | Adaptif |
|---|---:|---:|---:|
| Stabil 4 | 12/12 | 96/144 | 144/144 |
| Stabil 4.5 | 12/12 | 48/144 | 144/144 |
| Değişen tercih | 12/12 | 144/144 | 144/144 |
| Tümü faydalı | 12/12 | 144/144 | 144/144 |
| Yetersiz | 12/12 | 48/144 | 48/144 |
| Tek hatalı geri bildirim | 12/12 | 48/144 | 48/144 |
| Kapalı | 12/12 | 48/144 | 48/144 |
| Reset | 12/12 | 48/144 | 48/144 |
| Süresi geçmiş | 12/12 | 48/144 | 48/144 |
| Öngörülemez | 12/12 | 71/144 | 71/144 |
| Toplam | 120/120 | 743/1440 | 887/1440 |

Ayrı stres: aynı geçmişe sahip tutarlı yanıltıcı geri bildirim ve doğrulama sonrasında değişen tercih (24 vaka, 288 sonraki etiket). Sabit 288/288, adaptif 96/288; 192 kayıp. Prototip geçmişte ayırt edilemeyen bu iki durumdan korunamaz. Gerçek kullanım için yeniden doğrulama, görünürlük/geri alma, geri bildirimin kaynağı ve pilot çalışması gerekir. Bu stres iki farklı yorumun aynı gözlenen geçmişi kullandığı tanımlanamazlık testidir; bağımsız gerçek kohort değildir. Tüm sonuçlar feedback-results.json.

84/84 hedefli yerel test (70 önceki + 14 yeni). İlk 82/82, ek kronoloji/stres ve negatif yön testleri ile 84/84. `node --test Today-AI-Engine/experiments/td-ii-01/*.test.mjs`. Önceki Actions #281 inceleme anında genel run queued; platform ve Android dependency audit FAIL, iOS queued, tarayıcı/WebKit sürüyor. Önceki v0.5 bağlam kısıtları, gerçek pilot, istatistiksel kalibrasyon, tam CI, mobil performans ve üretim kabulü açık. Sonraki v0.7: bütünlüklü stres, isabet/çekimserlik/performans ölçüm protokolü ve önceki açıkların önceliklendirilmesi; yeni gerçek veri veya sürüm yayını değil.
