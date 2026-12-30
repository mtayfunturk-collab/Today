import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {PACKAGE_FILES,RUNTIME_FILES,sha256,verifyPackage} from './founder-preview-server-v096.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const readme=`Today II — Kurucu Önizlemesi 0.9.6 (sentetik araştırma)
Bu paket mevcut Today uygulamanıza bağlanmaz; gerçek günlük, sağlık, cihaz izni, depolama, hesap veya bildirim içermez.

Windows / Mac: Node.js 24 kurulu olmalı. ZIP'i yeni bir klasöre çıkarın.
Terminali o klasörde açın: node preview-server.mjs
Ekrana yazılan http://127.0.0.1... adresini tarayıcıda açın.
Durdurmak için terminalde Ctrl+C. Kurulum/bağımlılık indirme gerekmiyor.

iPhone 15 Safari (isteğe bağlı): kişisel/güvenilir yerel Wi-Fi'da telefon ve bilgisayar aynı ağda olsun.
Windows ipconfig ile bilgisayarın özel IPv4 adresini belirleyin (ör. 192.168.1.20).
Yalnız sentetik önizleme için: node preview-server.mjs --lan 192.168.1.20
Örnek IP yerine kendi bilgisayarınızın yerel IPv4 adresini yazın; terminalde çıkan tam adresi telefonda açın.
HTTP şifreli değildir: yalnız örnek veri; internet/port yönlendirme yok. Güvenlik duvarını kapatmayın; bağlantı engellenirse masaüstünde kalın.
Test bitince Ctrl+C. Bu gerçek PWA kurulumu, mağaza yayını veya fiziksel kabul sonucu değildir.

Kurucu kontrolü:
1. İlk ekranda gözlem kapalı mı? İki ayrı analiz seçimi var mı?
2. Örnek kayıt ekleyin, geri alın, günü atlayıp yeni örnek günde kayıt yapın.
3. Ayrı örnek geçmişte bir ilişki inceleyin; ne anlama geldiğini kendi cümlenizle söyleyin.
4. Analizi kapatın; eski kartlar ve açıklama temizleniyor mu? Durdur ve temizle ardından her şey sıfır mı?
5. Geri/ileri ve yenilemede sonuçlar temiz mi? 30 saniye kayıt hedefini kronometre ile sınayın.
6. Neden ertesi gün tekrar açardınız, hangi kısım değersizdi? Yanıtı ayrı not edin; uygulamaya gerçek veri girmeyin.

Manifest SHA-256 ile dosya bütünlüğü kontrol edilir; dijital imza değildir. Paket yalnız 15 gerekli runtime dosyasını sunar.
`;
export async function buildPreview(output,sourceRef,sourceRoot=root){
 if(!/^[a-f0-9]{40}$/.test(sourceRef??''))throw Error('A 40-character source commit is required');
 output=resolve(output);
 await mkdir(output); // Never overwrite an existing folder.
 for(const file of RUNTIME_FILES){const dest=join(output,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(sourceRoot,file),dest);}
 await copyFile(new URL('./founder-preview-server-v096.mjs',import.meta.url),join(output,'preview-server.mjs'));
 await writeFile(join(output,'README-TR.txt'),readme,'utf8');
 const files={};for(const file of PACKAGE_FILES)files[file]=sha256(await readFile(join(output,file)));
 const manifest={version:'0.9.6',syntheticOnly:true,sourceRef,files};
 await writeFile(join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n','utf8');
 await verifyPackage(output);
 return manifest;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==4)throw Error('Usage: node build-founder-preview-v096.mjs NEW_DIRECTORY SOURCE_COMMIT');const manifest=await buildPreview(process.argv[2],process.argv[3]);console.log('Verified files:',Object.keys(manifest.files).length);}
 catch(e){console.error(e.message);process.exitCode=1;}
}
