<p align="center">
  <img src="assets/banner.svg" alt="quickband: Claude Code için yan panel" width="100%">
</p>

# quickband: Claude Code için yan panel

[![Release](https://img.shields.io/github/v/release/YigitBolat/quickband-claude-code)](https://github.com/YigitBolat/quickband-claude-code/releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) ![macOS](https://img.shields.io/badge/platform-macOS-lightgrey)

**Terminaldeki Claude Code için bir yan panel (macOS).** Projeniz, Claude'un yazdığı dosyalar, bütün sohbetleriniz, kullanımınız ve kayıtlı istemleriniz sohbetin yanında, bir tık uzakta durur. Mesajlar ve araç çağrıları da Claude masaüstü uygulamasındaki gibi daha sakin görünür.

**Neden:** terminalde Claude Code pek çok şeyi gözden uzak tutar. O sohbet hangisiydi, hangi klasördeydi? Claude neyi değiştirdi, haftanın ne kadarı kaldı, hangi model açık? Bunları öğrenmek komut yazmak ve geriye kaydırmak demektir. quickband yanıtları sohbetin yanına koyar; tek tıkla açar, bulur, değiştirirsiniz. Claude Code'un kendisi olduğu gibi kalır.

*[English](README.md) · Resmî değildir: bir topluluk projesidir, Anthropic tarafından yapılmadı ve desteklenmiyor.*

<p align="center">
  <img src="assets/demo.gif" alt="quickband kısa tur: yan panel, sohbet listesi, kullanım limitleri, proje sekmesi, katlanan çıktı ve paletler (İngilizce arayüz, örnek veriler)" width="100%">
</p>

## Kurulum

ZIP’ten bu sürümü denemek için arşivi açın. Terminalde eklenti klasörüne geçip `claude --plugin-dir "$PWD"` çalıştırın. Aşağıdaki GitHub kurulumu depodaki sürümü indirir.

Claude Code içinde:

```
/plugin marketplace add YigitBolat/quickband-claude-code
/plugin install quickband@quickband
```

*Install for you* satırında Enter'a basın. Panel kendiliğinden açılır.

Kabuktan: `claude plugin marketplace add YigitBolat/quickband-claude-code`, ardından `claude plugin install quickband@quickband`.

**Gerekenler:** macOS, güncel bir Claude Code (2.1.347 ve 2.1.348 ile denendi) ve fareyi destekleyen bir terminal. Başka sistemler desteklenmez: orada panel çizilir, ama macOS gerektiren işler bunu söyler ve bir şey yapmaz. VS Code eklentisinde, masaüstü ve telefon uygulamasında mod bir şey çizmez.

> Mod'lar sizin kullanıcı yetkilerinizle çalışır, yalıtılmış değildir. Bu mod'un neyi okuduğu, yazdığı ve çalıştırdığı: [docs/security.md](docs/security.md) (İngilizce).

## İlk adımlar

1. **Paneli açıp kapatın:** giriş kutusunun altındaki `◫ Panel`. 144 sütundan dar bir pencerede siz basana kadar açılmaz.
2. **Tıklayın.** Her şey tıklanabilen bir kelimedir. Kayıtlı bir isteme tıklamak Claude'a bir şey göndermez, yalnızca kutuyu doldurur.
3. **Renkleri ve dili seçin:** *Ayarlar*. Zemininiz açık renkse *Tema → Kâğıt*.
4. **Kendinize göre düzenleyin:** site ve klasörleri kendi sekmelerinden ekleyin; kendi istemleriniz için İstemler sekmesindeki `ayar dosyasını aç`.

## Kısa bir tur

Karşınıza çıktığı sırayla. Resimlerdeki bütün veriler uydurmadır.

<p align="center">
  <img src="assets/preview-tr.png" alt="quickband ile Claude Code: solda sohbet, sağda proje, sohbetler ve kullanım (örnek veriler)" width="100%">
</p>

### İlk açılış

Panel sohbetin yanında açılır ve tek satırda neyin geldiğini, nereden kapandığını söyler. Not, yaptığınız ilk işle ya da `✕` ile kalkar.

<p align="center"><img src="assets/first-run-tr.png" alt="İlk açılışta panel: proje, sohbetler ve ayarların nerede olduğunu söyleyen yeşil bir not" width="420"></p>

### Sohbet

Mesajınız bir kartın üstünde durur. Claude'un adımları ince bir çizgi üzerinde sıralanır: bir kabuk komutu, çıktısının ilk ve son satırlarıyla bir karttır (`9 satır daha ⌄` gerisini açar); bir düzenleme değişen satırlarını ve `+2 −1`'i gösterir; art arda gelen çağrılar `2 dosya okundu ⌄` gibi tek satırda toplanır. `ctrl+o` Claude Code'un kendi görünümünü gösterir.

<p align="center"><img src="assets/tool-run-tr.png" alt="İki okumanın tek satırda toplandığı, değişikliği gösteren bir düzenleme kartı ve 9 satırı katlanmış bir kabuk kartı olan bir yanıt" width="680"></p>

### Kutunun altındaki satır

`+` dosya ekler, `◨ Panel` paneli kapatıp açar. Sağda model, efor ve mod durur; tıklayınca seçenekler aynı satırda açılır, bir şey yazmanız gerekmez. Claude çalışırken `■` onu durdurur.

<p align="center"><img src="assets/footer-menu.png" alt="Model menüsü açık, giriş kutusunun altındaki satır: Sonnet, Opus, Haiku ve Fable" width="100%"></p>

### Sohbetler

Mac'inizdeki bütün klasörlerin kayıtlı sohbetleri, en yenisi üstte. `⌕ ara` hem adlarda hem konuşulanlarda arar, `☆` bir sohbeti en üste sabitler, `✎` adını değiştirir, `✕` sorduktan sonra Çöp Sepeti'ne taşır. Tıklayınca açılır, başka bir klasörün sohbeti olsa da.

<p align="center"><img src="assets/chats-tr.png" alt="Arama açık sohbet listesi: tarif kelimesi iki sohbeti buluyor, ilki yıldızla sabitlenmiş" width="420"></p>

### Proje

Çalıştığınız klasör, git dalı, henüz kaydedilmeyen (commit) değişiklikleri anlatan tek bir cümle ve değişen dosyalar; birine tıklayınca önizlenir. Altında son yedi günün araç çağrıları.

<p align="center"><img src="assets/project-tr.png" alt="Proje sekmesi: feels-like dalı, değişen üç dosya ve haftanın grafiği" width="420"></p>

### Kullanım

Bağlamın ne kadar dolduğu, 5 saatlik ve haftalık limitler (her pencerenin neresinde olduğunuzu gösteren bir işaretle), ne zaman sıfırlandıkları ve tahmini maliyet. Üç çubuk panelin dibinde de durur, hep gözünüzün önünde.

<p align="center"><img src="assets/usage-tr.png" alt="Kullanım sekmesi: 5 saatlik kullanım %31, bu hafta %46, bağlam %6" width="420"></p>

### Klasör koruması

*Klasör* sekmesinde bir klasörü etkin yapabilirsiniz. Etkinken Claude'un dosya araçları ve dışarıya uzanan komutları engellenir, Claude'a da nedeni düz bir cümleyle söylenir. Bu, yanlışlara karşı bir korumadır, **sandbox değildir**.

<p align="center"><img src="assets/guard-tr.png" alt="Başka bir projedeki dosyayı okuyan cat komutu engellenmiş: komut etkin klasörün dışındaki bir yolu kullanıyor" width="680"></p>

### Mini Claude

Sekme satırındaki `✦ Claude`, kısa bir yan soru için ayrı, küçük bir sohbet açar. Sohbetinizi görmez, sohbetiniz de onu görmez; `yanıtı kutuya al` yanıtı giriş kutusuna taşır. Her soru kotanızdan harcar.

<p align="center"><img src="assets/mini-claude-tr.png" alt="Mini Claude, yarın Lizbon'da güneşin kaçta doğacağını yanıtlıyor" width="420"></p>

### Claude çalışırken

Panelin tepesi Claude'un ne yaptığını ve ne kadardır sürdüğünü söyler; panelin dibindeki küçük kedi de birlikte çalışır: okumalarda kazar, düzenlemelerde blok koyar, komutlarda fitil yakar. Süstür ve kapatılabilir.

<p align="center"><img src="assets/working-tr.png" alt="Bir komut çalışırken panel: tepede canlı satır, dipte kazmasıyla kedi" width="420"></p>

### Renkleriniz

*Ayarlar → Tema*'da yedi palet, sakin bir arka plan (yıldızlar, ateş böcekleri, kar, kristaller ya da noktalar), panelin zemini ve vurgu rengi var. *Kâğıt* açık zeminli terminal içindir, *Claude Code* kendi temanızın renklerini kullanır.

<p align="center"><img src="assets/theme-tr.png" alt="Yedi palet ve arka plan seçenekleriyle Tema sayfası" width="420"></p>

<p align="center"><img src="assets/palettes.png" alt="Yan yana üç palet: yıldızlı Gece, ateş böcekli Orman, kristalli Mağara" width="100%"></p>

### Dar bir pencere

110 sütundan dar bir pencerede panel kutunun yanında değil üstünde durur. 144 sütundan dar bir pencerede siz `◫ Panel`'e basana kadar açılmaz.

<p align="center"><img src="assets/narrow-tr.png" alt="Panelin giriş kutusunun üstünde durduğu 100 sütunluk bir pencere" width="680"></p>

**Panelde ayrıca:** *Çıktılar* Claude'un yazdığı dosyaları gün gün listeler, açmak ya da Finder'da göstermek için; *Siteler* yer imlerinizi tutar; *İstemler* kayıtlı istemlerinizi tek tıkla kutuya koyar, göndermeden.

Ayrıntılar (İngilizce): [docs/features.md](docs/features.md). Mikrofon düğmesi deneme aşamasındadır: [docs/dictation.md](docs/dictation.md).

## Ayarlar

*Ayarlar* sekmesinden tıklayın ya da aynı satırları `/config` içinde bulun.

| Sayfa | Orada ne seçilir |
|---|---|
| Tema | palet, arka plan, panelin zemini, vurgu rengi |
| Görünüm | dil (otomatik, English, Türkçe), açılış sekmesi, görünen sekmeler |
| Ekran | kullanım çubuğu, açılış başlığı, animasyon, hareket (sakin ya da akıcı), mesaj kartı, yanıt işareti, kod çerçevesi, araç çağrıları (kart, tek satır, Claude Code), canlı durum, haftanın grafiği |
| Kutu | istem düğmeleri, `;` kısayolu, örnek yazı, Mini Claude; panel kapalıyken görünenler |
| Kısayollar | sekme, gün ve Finder tuşları; dikte |
| Bildirim | kapalı, uzun bir iş bitince ya da Claude sizi beklerken de |

Dil *otomatik* iken Claude Code'da seçtiğiniz dil, yoksa Mac'inizin ilk dili geçerlidir: Türkçe ise Türkçe, değilse İngilizce.

Site, klasör ve istemleriniz `~/.claude/quickband.json` dosyasındadır. 1.0'dan önceki Türkçe adlı dosyalar (`siteler`, `klasorler`, `istemler`…) olduğu gibi çalışmaya devam eder. Bütün ayarlar (İngilizce): [docs/configuration.md](docs/configuration.md).

## Güncelleme

Daha önce eski depodan kurduysanız mağaza adresi değişti. Kaynağı `claude plugin marketplace list` ile kontrol edebilirsiniz. Geçiş için eklenti ayarlarınızı not edin, quickband’i kaldırın, `claude plugin marketplace remove quickband` ile eski mağazayı silin ve [kurulum adımlarını](#kurulum) izleyin. Yerel quickband.json dosyanız kalır.

Bu depodan kurduysanız terminalde aşağıdaki komutları çalıştırın.

```
claude plugin marketplace update quickband
claude plugin update quickband@quickband
```

Ardından Claude Code'u yeniden başlatın. Ayarlarınız ve listeleriniz kalır.

## Kaldırma

```
/plugin uninstall quickband@quickband
```

Tek bir projeye kurduysanız o projenin klasöründe, kabuktan: `claude plugin uninstall quickband@quickband --scope project`.

Geri dönerseniz bulasınız diye şunlar kalır; isterseniz silebilirsiniz:
- `~/.claude/quickband.json`: siteleriniz, klasörleriniz, istemleriniz
- `~/.claude/plugins/store/quickband_….json`: çıktı listesi, sayaçlar, sabitlenen sohbetler
- mağaza kaydı: `claude plugin marketplace remove quickband`
- seçtiyseniz bir `quickband …` teması: `/theme` içinden başka birini seçin

*Ayarlar* sekmesinde seçtikleriniz kalmaz: Claude Code bir eklenti kaldırılınca bunları unutur. Mod'u yalnızca durdurmak için `/plugin disable quickband@quickband` yazın.

Sohbetleriniz Claude Code'undur, onlara dokunulmaz.

## Gizlilik

Quickband’in kendi sunucusu veya izleme hizmeti yoktur. Mod, sohbet listesini oluşturmak için etkin Claude Code profilinin tüm projelerindeki yerel konuşma kayıtlarını okuyabilir. Listede sohbet başlıkları, klasör adları ve mesajların ilk satırları görünebilir. Ekran paylaşırken buna dikkat edin.

- **Mini Claude** soruyu gönderdiğinizde veya yeniden denediğinizde, kendi kısa geçmişiyle birlikte Claude Code bağlantınızı kullanır. Ana sohbeti değiştirdiğinizde Mini Claude geçmişi kalabilir. Yeni bir konuya geçerken **temizle** düğmesini kullanın.
- **Ayarlar → Kutu → Haiku başlıkları** varsayılan olarak kapalıdır. Açarsanız mod, bu projede eski başlığı devralmış sohbetlere ad vermek için ilk üç mesajınızdan kesitleri Haiku’ya gönderebilir. Bu işlem açılışta da gerçekleşebilir. İstek başına en fazla 1500 karakter gönderilir. Her iki özellik de kotanızdan harcar.
- **Dosya ve klasörler** için eklediğiniz dosyaların yolları istemlere, etkinleştirdiğiniz klasörün yolu da sohbet bağlamına eklenir. **Remote** oturumu claude.ai’ye bağlar. Site bağlantıları ve web sayfası önizlemeleri tarayıcınızda açılır.

Ayrı bir profil kullanıyorsanız Claude Code’u başlatmadan önce `CLAUDE_CONFIG_DIR` için tam klasör yolunu belirtin. Bu durumda belgelerdeki `~/.claude` profil yolları o klasörü gösterir.

Mod kendiliğinden hiçbir şey silmez. Silip onayladığınız sohbet Çöp Sepeti'ne gider.

## Bilmekte yarar var

- Klasör koruması Claude'un araç çağrılarına bakar. Bir komutun başlattığı program yine her yere ulaşabilir; arada bir zararsız bir komut da engellenir, o zaman Claude'a ne yapacağı söylenir.
- Kullanım ve maliyet Claude Code'un bildirdiği sayılardır; maliyet tahminidir.
- Bazı düğmeler sizin yerinize tuşa basar (mod, dikte, Remote'u kapatma). Bunun için macOS *Erişilebilirlik* izni ister ve terminaliniz önde olmalıdır.
- Terminaliniz bildirim gösteremiyorsa (macOS Terminal gibi) bildirimler *Script Editor* (Betik Düzenleyici) adıyla gelir. macOS önce izninizi isteyebilir.
- Claude Code'un kendi teması ayrı seçilir: *Ayarlar → Tema → Claude Code'un renkleri de değişsin*.
- Bir düğmeye tıklamak yazısını da kopyalayabilir: bu, Claude Code'un *Copy on select* ayarıdır, `/config` içinden kapatılır.

## Sorun giderme

- **Panel yok mu?** Giriş kutusunun altındaki `◫ Panel`'e basın. Orada değilse `/reload-plugins` yazın, sonra `/plugin` içinde quickband'in açık olduğuna bakın.
- **Tıklama çalışmıyor mu?** `/tui fullscreen` yazın. macOS Terminal kullanıyorsanız Görüntü menüsündeki fare bildirme seçeneği (*Allow Mouse Reporting*) açık olsun. Sonra *Ayarlar → fare testi*: panelin dibinde "Tıklama alındı ✓" yazarsa tıklamalar ulaşıyordur.
- **Yazılar zor mu okunuyor?** Açık zeminde *Ayarlar → Tema → Kâğıt*.
- **Dil mi yanlış?** *Ayarlar → Görünüm → Dil*.
- **"Limit bilgisi yok" mu?** Claude Code limitleri ilk yanıtla bildirir; API anahtarıyla hiç bildirmez.
- **`quickband.json` ile ilgili bir hata mı?** Sekme, dosyada neyin yanlış olduğunu yazar; altındaki `ayar dosyasını aç` dosyayı açar. Düzeltin ya da başka yere taşıyın; bir sonraki başlangıçta yenisi yapılır.
- **Sohbet silinemiyor mu?** `/usr/bin/trash` olmayan bir Mac'te mod Finder'dan ister; *Sistem Ayarları → Gizlilik ve Güvenlik → Otomasyon* altında izin verin.

Başka bir şey için: [sorun bildirin](https://github.com/YigitBolat/quickband-claude-code/issues).

## Lisans

[MIT](LICENSE) © YigitBolat
