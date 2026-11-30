# Today AI Staging işletim kaydı

## Dağıtım ve doğrulama

Today Staging, sentetik kabul için ayrılmış Cloudflare Pages projesidir. GitHub Actions'tan onaylı adayın tam SHA'sı ve aynı SHA'ya ait dört başarılı platform işiyle çalıştırılır. `staging` ortam onayı yükleme öncesinde zorunludur. Workflow ve paketleyici değişiklikleri ayrı `main` onayına tabidir.

Doğrulayıcı mevcut dağıtım adresini Cloudflare Pages API'sindeki `canonical_deployment` kaydından alır. Yüklemeden önce sabit ve güncel hash adresindeki Access koruması ile servis erişimini doğrular. Yükleme sonrası yeni dağıtım kimliğini, hash adresini ve SHA'yı aynı API'den alır. İki adreste de `/`, `/index.html`, `/sw.js` ve `/candidate.json` oturumsuz olarak bilinen Access girişine yönlendirmelidir. Ardından servis kimliğiyle alınan `candidate.json` ve `sw.js` onaylı paketin dosyalarıyla bayt düzeyinde eşleşmelidir. Yeşil doğrulama adımı ve Actions özetindeki adres, commit ve Worker sürümü tam doğrulamanın kanıtıdır. Yükleme sonrası doğrulama başarısızsa iş başarısız raporlanır ve yayımlanmış olabilecek adayın durumu incelenir. Yeniden yükleme veya geri alma ayrı onaylı işlemdir.

Önceki hash adreslerini elle güncellemek gerekmez. `CLOUDFLARE_STAGING_PREVIEW_URLS` yeni workflow tarafından okunmaz. Eski değişkenin kaldırılması gerekmez. Aday kodu GitHub runner'da yürütülmez. Workflow yalnız `today-ai-staging.pages.dev` projesini hedefler.

## Yeni servis erişimi için ürün sahibi onayı

Cloudflare Zero Trust'ta süreli **Today Staging CI** Service Token oluştur. Sabit Staging ve wildcard Staging Access uygulamalarına **Service Auth** kuralı ekle. **Include → Service Token** alanında yalnız bu token'ı seç. Mevcut ürün sahibi Allow kurallarını koru. Token'ı başka Access uygulamasına veya canlı hosta ekleme. Kimlik bilgilerini GitHub'daki yalnız `staging` ortamına `CLOUDFLARE_STAGING_ACCESS_CLIENT_ID` ve `CLOUDFLARE_STAGING_ACCESS_CLIENT_SECRET` secret'ları olarak gir. Mevcut Pages API token'ı ve hesap kimliği yükleme ve dağıtım metadatası için ayrı kalır. Service Token başlıkları yönlendirme takip edilmeden yalnız doğrulanan Staging adreslerine gönderilir. Servis erişimi eksikse iş yüklemeden önce durur. [Cloudflare Service Tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)

## 26 Kasım 2026 — Worker 115

İlk otomatik Staging çalışması başarılı. Dağıtılan paket `9a2f07d069fa29e99dbbb8d4a4e1e9793ed49f38` ve `foundation-115` içeriyor. Sabit adres ve yeni hash adresinde sekiz oturumsuz isteğin tamamı Access'e yönlendi. Yayımlanan `candidate.json` için servis kimliğiyle içerik teyidi henüz yapılmadı. Fiziksel AUTH01 ve AUTH01-BIO kabulü açık. Canlı GitHub Pages kaynağı `4061839`. [Actions 45773111486](https://github.com/mtayfunturk-collab/Today/actions/runs/45773111486) · [Staging dağıtımı](https://61bf0577.today-ai-staging.pages.dev/) · [AUTH01 PR #50](https://github.com/mtayfunturk-collab/Today/pull/50)

## 30 Kasım 2026 — Worker 116 doğrulama olayı

Onaylı aday `e3834464116ddafde14fad662742725c51f98b14`, `foundation-116`. Service Auth ve yükleme öncesi kontroller geçti. Cloudflare yüklemeyi tamamladı ve `9b903192.today-ai-staging.pages.dev` adresini bildirdi. Yaklaşık bir saniye sonra sabit adreste oturumlu `candidate.json` paketle eşleşmedi. İş ilk farkta durduğu için aynı çalışmada hash adresinin dosyaları ve sabit adresin Worker dosyası ölçülmedi. Dar yayılma/cache aralığı olasıdır. İlk çalışmada dönen manifest ve cache başlıkları kaydedilmediği için CDN cache ile alias yayılımı ayrımı açık. [Başarısız iş](https://github.com/mtayfunturk-collab/Today/actions/runs/46389773837/job/141749104821).

Dağıtım paketinin dış arşiv özeti doğrulandı. İç dosyaların baytları aynı aday SHA’dan yeniden üretilen paketle birebir eşleşti.

| Dosya | Onaylı SHA-256 |
| --- | --- |
| candidate.json | `7ad96076b51e0a430064454dddc59c654f177df558da495f01f088cfc89de4cf` |
| sw.js | `b0202fce22a32a379e671208b9c1c5b6732d49d72ee31358cbd32b01594374cc` |

İki hostun dört rotası da oturumsuz 302 ile beklenen Cloudflare Access girişine yönlendi. Her iki giriş sayfası 200 yanıtı verdi. Bu sonuç ürün sahibinin erişim oturumunu doğrulamaz. Servis kimliği ve kişisel Allow birbirinden bağımsızdır. Gerçek cihazdaki giriş/uygulama sorunu, sabit origin’in authenticated yayımlanan sürümü ile ayrıştırılır. Kullanıcı verileri, site depolaması, Access kuralları veya CDN cache’i bu tanı için sıfırlanmaz. Hash adresi farklı bir origin olduğu için mevcut PWA verisiyle fiziksel kabul sabit adreste yapılır.

Wrangler uyarısı, deploy checkout’unda aday Git nesnesi bulunmadığında istemcinin commit mesajını `git show -s --format=%B <SHA>` ile aramasından kaynaklanır. Uyarı yüklemeyi durdurmadı. İş akışı doğrulanmış aday SHA’sını ve açık dağıtım mesajını kullanır, Wrangler’ı Git çalışma ağacı dışında çalıştırır. [Wrangler Pages dağıtım uygulaması](https://github.com/cloudflare/workers-sdk/blob/main/packages/wrangler/src/pages/deploy.ts).

### Yeniden yüklemeden doğrulama

`Today Staging` iş akışını `main` üzerinden `mode=verify-existing`, `candidate_sha=e3834464116ddafde14fad662742725c51f98b14`, `ci_run_id=46387712479`, `deployment_url=https://9b903192.today-ai-staging.pages.dev` ile çalıştır. İş akışı mevcut `staging` onayından geçer. Wrangler yükleme adımı atlanır. Cloudflare API’deki güncel hash ve tam commit aynı olmalıdır.

Karşılaştırma önce hash, sonra sabit adres dosyalarını alır. Normal dosya yolları kullanılır. Dosya özeti, doğrulanmış manifest kimliği, sınırlı `CF-Cache-Status` ve `Age` kanıtı kaydedilir. Sabit adresin bayt farkında en fazla beş kez 5/10/15/20/25 saniye beklenir. Her yinelemede sabit adresin Access koruması ve canonical dağıtım kimliği yeniden denetlenir. Hash dosyası farkı, kimlik değişimi ve yetkilendirme hatası işi durdurur. İki hostta da dosyaların tam eşleşmesi zorunludur. [Cloudflare cache yanıtları](https://developers.cloudflare.com/cache/concepts/cache-responses/).
