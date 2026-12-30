# TD-II-01 v0.9.4 — Gözlem ekranı ve pilot kapısı

30 Aralık 2026 · PR #65 · araştırma adayı, üretim özelliği değil.

## Yerel önizleme

Depo kökünde `python -m http.server 8765 --bind 127.0.0.1` çalıştırıp
`http://127.0.0.1:8765/Today-AI-Engine/experiments/td-ii-01/observation-screen-v094.html` aç.
Yalnız sentetik veri üretilir; internetten kaynak, arka plan okuma, veri aktarımı,
saklama, kullanıcı kimliği ve cihaz izni yok. UI yerel HTTP ile ES modüllerini
yükler; CSP dış bağlantıyı kapatır. Üretim PWA menüsü, manifest ve SW değişmez.
Bu tasarım turkuaz T ve Integrated Intelligence metnini kullanır; onaylı ikon
henüz eklenmedi. Bir demo oturumudur, gerçek kişisel veri onayı değildir.

| Olay | Beklenen davranış |
|---|---|
| İlk açılış | İki analiz de kapalı, sonuç yok |
| Tek analiz seçildi | Diğeri açılmaz; sonuç için açık incele eylemi gerekir |
| Kapsam/dönem/senaryo değişti | Tüm önceki kartlar kaldırılır; yeniden incele gerekir |
| Bir analiz kapandı | Eski kartlar kaldırılır; yalnız kalan izinli kapsam yeniden çalıştırılabilir |
| Durdur ve temizle | İki seçim, dönem, senaryo ve sonuç sıfırlanır |
| Sayfadan ayrılma / BFCache dönüşü | Demo durumunu sıfırlamayı amaçlayan pagehide/pageshow işleyicileri |
| Son gün eksik | Son günün referansı gösterilmez; dünkü kayıt ikame edilmez |
| Yetersiz dönem | Belirsizlik gösterilir; eksik sayılar yazılmaz |
| Dönemsel ilişki | Betimleyici ilişki / keşif adayı / gösterim yok ayrı; ortak etken değerlendirilmedi uyarısı |

## Test kapısı

`node Today-AI-Engine/experiments/td-ii-01/run-experiments.mjs`.
21 zorunlu test dosyasının envanteri; eksik dosya başarısız olur ve yeni
*.test.mjs dosyaları da yakalanır. Node test sürecinin çıkış kodu aynen taşınır.
Mevcut audit ve platform testleri korunmalıdır.

9 yeni test içinde 72 senaryo/dönem/analiz birleşiminin gösterim ve durdurma
kontrolü. İlk denemede ilişki çekimserliğinde eksik kayıt adedi "undefined"
görünüyordu; olmayan adet artık yazılmaz. İlk hedefli koşu başarısız, düzeltilen
hedefli koşu 9/9. Kayıp zorunlu test envanteri deneyi exit 1. Gerçek tarayıcı
çalıştırılmadı: yerel Chromium çalıştırılabilir dosyası ve Playwright browser
bundle yok. HTML kaynak denetimi tarayıcı veya BFCache doğrulaması sayılmaz.

## Pilot kabul hazırlığı — henüz katılımcı yok

Ön koşullar: araştırma PR ve bağımlılık güvenlik PR #66 ayrı değerlendirilir;
tüm gerekli CI ve cihaz/tarayıcı kontrolleri başarılı olmadan gerçek veri açılmaz.
Mevcut kapsamda yalnız sentetik ekran gösterilebilir. Ürün sahibi gerçek veri
adaptörü, amaç/kapsam, izin iptali, saklama, katılımcı bilgilendirmesi ve pilotu
ayrıca onaylar; geliştirme bu belgede yetkilendirilmez.

| Aşama | Toplanacak kanıt | Kabul / aksiyon |
|---|---|---|
| K0 sentetik demo | Chromium/WebKit açılış, 320–430 px, klavye, stop, geri/ileri, yeniden yükleme | Kart sızıntısı veya engel varsa düzelt |
| K1 kurucu kabulü | iPhone 15 PWA'da akış, cihazdaki süre ve hata; demo verisi | Açık ürün sahibi onayı; gerçek sağlık erişimi yok |
| K2 3 kişi / 48 saat (ayrı onay) | Davet/kabul/ilk kayıt, iki günde günlük kullanım, gözlem anlama, izin geri çekme, çıkış görüşmesi | Her katılımcı ayrı değerlendirilir; gerçek sonuçlar gelmeden başarı yazılmaz |
| K3 fiyat/değer görüşmesi | Alternatiflere göre tercih nedeni, tekrar kullanım nedeni, 99/199 TL gibi fiyat hipotezlerine tepki | Ödeme isteği ve fiili ödeme ayrı; 3 kişi genellenemez |

Ölçümler: daveti kabul eden/edilen; ilk kayıt yapan/katılan; ikinci gün
kayıt yapan/ilk kayıt yapan; gözlemin ne ifade ettiğini doğru anlatan/gösterilen;
iptal davranışı başarılı/denenen; görüşmede olumlu fiyat tepkisi/görüşülen.
Ham günlükler, sağlık kayıtları ve serbest metin araştırma raporuna alınmaz.
Bu aşama pilot tamamlandı veya ticari doğrulama sağlandı anlamına gelmez.

## Açık riskler

Sentetik kalibrasyonun yanlış keşifleri, temsiliyet, ölçülmemiş ortak etken,
180 günlük yaşam döngüsü, gerçek veri onay/adaptör, cihaz performansı,
güvenlik audit ve pilot sonuçları açık. v1.0/release/merge/deploy yok.
