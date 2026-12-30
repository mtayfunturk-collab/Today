# TD-II-01 v0.9.5 — Günlük değer akışı ve tarayıcı kabul hazırlığı

30 Aralık 2026 · kontrollü sentetik araştırma adayı · PR #65.

## Tasarım hipotezi
Kullanıcının günlük kayıt alışkanlığı bir zorunluluk veya seri kaybetme korkusu
ile değil; düşük eforla anlamlı, doğru sınırlandırılmış bir gözleme ulaşma
imkânı ile desteklenebilir. Bu bir kullanıcı bulgusu değil, sınanacak hipotezdir.

- İki kurgusal gün, her günde tek örnek kayıt ve geri alma. Atlanan gün
  doldurulmaz; sonraki güne geçilebilir. Gerçek tarih/duygu/sağlık/veri girişi yok.
- Her iki günün kayıt sayısı yalnız demo belleğinde; yeni oturum, sayfa
  ayrılışı veya global durdurma ile sıfırlanır. Kayıt sayısı gözlem motoruna
  bağlanmaz; iki günlük veri yeterli kanıt değildir.
- Gözlem, önceki sürümün kapalı ve önceden üretilmiş bağımsız sentetik
  geçmişini kullanır. Her analiz ayrı seçilir, hazır sonucu otomatik açmaz.
- İlişki gösterildiğinde iki seçenekli lokal açıklama kontrolü: birlikte değişim
  ile neden-sonuç kanıtı arasındaki fark. Yanlış yanıt halinde açıklama;
  skor, kimlik, saklama, telemetri veya kişiselleştirme yok. Çekimser
  gözlemde soru gösterilmez. Yeni kapsam/dönem/senaryoda yanıt temizlenir.
- v0.9.4 araştırma HTML ve DOM giriş yolu korunur, ek ekran burada ilerler.
  Turkuaz T korunur; nihai onaylı ikon henüz eklenmedi. Üretim UI yok.

## Kabul
Node 24: 8 yeni hedefli test; eski ekranla birleşik 17/17, bütün 22 zorunlu
deney dosyası 153/153 PASS. Yerel test sunucusunda HTML ve iki JS 200,
kapalı rapor/test dosyası 404. Tarayıcı spec sözdizimi PASS.

Mevcut Playwright projelerine (chromium-desktop, webkit-iphone) 5 test
eklendi: iki gün/skip/undo/reset; ayrı analiz ve anlama açıklaması; 320/390/430
px ve klavye; navigasyon ve reload; kısıtlı sunucu listesi. 10 proje-test
örneği beklenir; CI sonucu alınana kadar PASS denmez. Yerel ortamda browser
binary/bundle yok. Doğal BFCache kullanımı ayrıca doğrulanmalı; gerçek
iPhone/iOS WebKit, batarya veya cihaz süresi kabulü değildir.
Test sunucusu yalnız gerekli 12 araştırma dosyasını sunar; üretim sunucusu,
service worker, depolama, güvenlik audit, bağımlılıklar ve izinler değişmez.

## Kurucu deneme protokolü (K0/K1, yalnız örnek)
1. Ön bilgi vermeden ekrana bak: hangi işlemi yapacağını kendi cümlenle anlat.
2. Örnek gün 1'de tek kayıt ekle, geri al. Sonraki örnek güne geç ve kayıt yap.
   Süreyi kronometreyle ölç; zorlanma ve yanlış tıklamayı not et.
3. Ayrı örnek geçmişten bir ilişki aç. Ekrandaki soruya cevap vermeden
   önce bu gözlemin ne söylediğini anlat. Sonra açıklamayı oku.
4. Bir analizi kapat ve tümünü durdur. Kartların gerçekten temizlendiğini kontrol et.
5. "Yarın neden geri gelirdin? Hangi bilgi yeterli değer taşırdı? Hangi kısım
   gereksizdi?" sorularını açık uçlu cevapla. Bu cevaplar yazılıma girilmez.

Önerilen pilot ölçütü (TÜBİTAK kanıtı değil): ilk örnek kaydı yardımsız
tamamlama; 30 saniye hedefi (ölçülmedi); ilk açıklamadan önce bağımsız
doğru yorum (dönem + birlikte değişim + nedensellik yok); stop başarılı.
Her biri ayrı evet/hayır/ölçülemedi, süre, sürtünme noktası. Gerçek
katılımcı pilotu ayrı onay, 3 kişi/48 saat; katılımcı başına gerçek sonuç
ve fiyat görüşmesi gerekir. 2 kurgusal gün elde tutma ölçümü sayılmaz.

## Açık
Yeni CI; gerçek browser/cihaz doğrulaması; #66 bağımlılık güvenliği;
izinli gerçek veri adaptörü ve pilot; gerçek kullanım/elde tutma/fiyat;
algoritmik dış doğrulama. v1.0, merge, deploy yok.
