# TD-II-05-01 — Test ve native bağımlılık denetimi düzeltme adayı

30 Aralık 2026. Taban release/today-backup-candidate-2a70ec9 @ 4061839b4dfdba7c8493d9f80dc1ecb82256cbac; PR #65 ayrı tutuldu. Dört manifest/kilit blob SHA'sı PR #65 başı 1818e408 ile aynı. Yerel geçici çalışma kopyasında yalnız bu dosyalar connector ile okundu; tam git checkout alınamadı (TLS sertifika doğrulaması başarısız, güvenlik kapısı gevşetilmedi). Kullanıcı verisi, üretim kodu, SW, şema, UI, izin, canlı site, native runtime SDK versiyonları değişmedi. Nihai merge/deploy ayrı onaylıdır.

## Kaynak ve iz
Actions #314 (platform job 163299800136, Android job 163299799724) ve #322 iş durumları. Önceki CI platform audit parse5 high; native 5 (1 critical,1 high,3 moderate). Lock blob SHA: package-lock.json 2bbe954aa63b523eb41d63e9a2621f26db6e3f7e; native/package-lock.json 35c46c5bea8a06da523f5518669b7ec0679c244d. Yerel başlangıç SHA-256: e1cdae9042e465dd9ccd6a26cc8a77c831526cda9b2d0846b7a7457ed056358f ve e283eeff080296596663b238318f01fb4738ac3170da9e7a5aed966b5d0d7a96.

| Paket | Ebeveyn zinciri | Başlangıç | Aday | Baseline önem |
|---|---|---|---|---|
| parse5 | root dev jsdom ^8.0.0 | 8.0.1 | 8.1.1 | high |
| cross-spawn | native dev @capacitor/cli → @ionic/utils-subprocess ^7.0.3 | 7.0.6 | 7.1.2 | critical |
| tar | native dev @capacitor/cli | 7.5.22 | 8.2.3 | high |
| glob | CLI → rimraf | 13.0.6 | 15.0.20 | moderate |
| minimatch | CLI → rimraf → glob | 10.2.6 | 11.0.31 | moderate |
| semver | CLI ^7.6.3 | 7.8.5 | 7.8.6 | moderate |

Tüm altı çözülmüş kopya dev:true. Bu kapsam üretimde istismar veya istismar yokluğu kanıtı değildir. GHSA-wp8c-jm64-5g84, GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f ve npm audit raporları başlangıç kanıtı. npm registry metadata: parse5 8.1.1 (7 Kasım), cross-spawn 7.1.2 (29 Kasım), semver 7.8.6 (2 Kasım), @capacitor/cli 8.7.2 (22 Aralık), tar 8.2.3 (28 Aralık), rimraf 6.1.7 / glob 15.0.20 / minimatch 11.0.31 (29 Aralık). AGENTS/Project Rules içinde ek yayın yaşı koşulu gözlenmedi; yeni yayımlanan paketler CI ve insan incelemesine tabidir. 

## En dar çözüm
Kök jsdom ve diğer doğrudan paketler sabit; parse5 aynı üst paket aralığında güncellenir. Native CLI 8.6.0 → 8.7.2 (aynı major), tar ^7.5.3 yerine ^8.0.2 kabul eden sürüm. rimraf mevcut ^6.0.1 aralığında 6.1.7, yeni glob aralığı ve minimatch. Native runtime @capacitor/core/android/ios 8.6.0 ve eklentiler aynı; CLI uyumluluğu gerçek derleme ile sınanmalı. npm resolver kökte 2, native'de 18 lock kayıt değişimi (eklenen/silinen dahil) üretti. Force/override, audit seviyesini düşürme, TLS bypass, lifecycle script çalıştırma yok. Manifest biçim farkı kaldırıldı; yalnız CLI pin değişti.

## Gözlenen kontroller
- Başlangıç `npm audit --package-lock-only --json`: root exit 1 (1 high); native exit 1 (3 moderate,1 high,1 critical).
- `npm update parse5 --package-lock-only --ignore-scripts --no-fund --no-audit`: exit 0.
- Native `npm install --package-lock-only --ignore-scripts --no-fund --no-audit --save-dev --save-exact @capacitor/cli@8.7.2`: exit 0.
- Native `npm update cross-spawn semver rimraf glob minimatch tar --package-lock-only --ignore-scripts --no-fund --no-audit`: exit 0.
- Son `npm audit --package-lock-only --json`: her iki ağaç exit 0, 0 bulgu (anlık registry denetimi).
- `npm ci --ignore-scripts --no-fund --no-audit`: önce/sonra root ve native 4/4 exit 0.
- Önce/sonra jsdom DOM okuma ve entity normal davranışı, native cap --version (8.6.0 ve 8.7.2) ve semver/glob/minimatch/cross-spawn/tar import/temel meşru kontroller 4/4 başarılı.
- Son `npm ls --all --json`: root ve native exit 0. Altı hedef kopya yeni versiyonda.
- Aday SHA-256: root lock 03d183eb5b95bd21c9ab06957f82571a789914799c32d2da6f7eb020e45e1270; native lock 10e08bc0ca0c6170a44d7673d64a1a5faf2664257c04b39bec8206aedbebf89f; native manifest f5555af3323dd6c4da9fca494bede870f8459b1a4cd35232a52694a72d381452.

## Kabul
**Düzeltme adayı; nihai doğrulama açık (blocked).** Yeni lock denetimi 0; güvenlik tetikleyicileri gerçek Windows/derleme üzerinde tekrar edilmedi, paket denetimi en güçlü mevcut ikame. Tam kaynak checkout alınamadığı için yerel npm test, AI, tarayıcı, Android/iOS derlemesi ve gerçek cihaz testi yapılmadı. GitHub mevcut tam CI kapıları değiştirilmeden çalıştırılmalı. Yeni native bağlantı veya mağaza sürümü yok; derleme/izin/kullanıcı verisi etkisi ölçülmeden merge yok. PR #65 araştırma dalına bu aday otomatik taşınmaz. 
