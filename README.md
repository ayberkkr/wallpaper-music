# Wallpaper Music

Wallpaper Engine için siyah zeminli, dönen plaklı bir müzik paneli. Spotify'da ya da Windows'ta ne çalıyorsa onu gösterir.

**Canlı önizleme (sahte veriyle):** https://ayberkkr.github.io/wallpaper-music/

![Önizleme](docs/preview.jpg)

Benim masaüstüm: arka planda kendi resmim, üstünde duvar kağıdı ve sol üstte Plak Mini.

![Örnek masaüstü](docs/ornek-masaustu.jpg)

## Özellikler

- **Dönen plak:** Şarkının kapağı plağın üstünde döner, müzik başlayınca pikap kolu plağa iner. Plak hızı %5–100 arası ayarlanır.
- **BPM:** Tempo, ses verisindeki vuruş aralıklarından tahmin edilir. Yanında vuruşla yanan dört nokta var.
- **Spektrum:** 32, 48 veya 64 çubuk, tepe noktası göstergeli.
- **Şarkı sözü:** [lrclib.net](https://lrclib.net) üzerinden senkron sözler gelir, karaoke gibi dolar.
- **Saat ve tarih:** Alt köşede durur.
- **Panelde çiçekler:** Şeffaf, hafifçe sallanan kır çiçekleri.
- **Müziğe göre arka plan:** 15 şeffaf sahne var: gece, deniz, şehir, dağlar, orman, kutup ışıkları, galaksi, çöl, sakura, bahçe, bulutlar, tepeler, ışıklar ve soyut. Sahne şarkının temposuna, enerjisine ve kapak rengine göre seçilir. Yanında kar, yağmur, ateş böceği ya da düşen yapraklar olabilir.
- **Kendi resmin ya da videon:** Sahne yerine kendi resmini (jpg, png, gif, webp) ya da videonu (mp4, webm) koyabilirsin. Kar, yağmur, arka ışık, plak ve saat üstünde çalışmaya devam eder. Karartma, bulanıklık ve yerleşim (ekranı doldur / sığdır) ayarlanır.
- **Renkler:** Renkli veya siyah-beyaz tema seçilebilir. Panel rengi için 8 hazır renk ve özel ton ayarı var. Yazı ve vurgu rengi de değişir.
- **Ayar paneli:** Duvar kağıdının içinde, sol alttaki çark simgesinden açılır. Her öğenin boyutu ve X/Y konumu ayrı ayarlanır. Ayarlar kaydedilir.

![Ayarlar](docs/settings.jpg)
![Sahneler](docs/scenes.jpg)

## Kurulum

1. Bu depoyu indir: **Code → Download ZIP**. Sonra bir klasöre çıkar.
2. Wallpaper Engine'de **Duvar Kağıdı Aç**'a tıkla ve klasördeki `project.json` dosyasını seç.
   - İstersen klasörü doğrudan `...\steamapps\common\wallpaper_engine\projects\myprojects\` içine de koyabilirsin.
3. Spotify'da ya da başka bir uygulamada müzik çal.

Şarkı bilgisi gelmezse Wallpaper Engine ayarlarında medya entegrasyonunun, ayar paneli açılmazsa fare girişinin açık olduğundan emin ol.

## Kendi resmini koymak

1. Duvar kağıdındaki çark simgesinden **Arka plan** sekmesini aç ve Sahne'de **Kendi resmim**'i seç.
2. **Wallpaper Engine'de:** WE penceresinde bu duvar kağıdına tıkla. Sağdaki **Özellikler** bölümünde **Arka plan resmi** ya da **Arka plan videosu** alanından dosyanı seç. WE, duvar kağıdının içinden dosya penceresi açılmasına izin vermediği için seçim buradan yapılır. Alanlar görünmezse WE'yi bir kez kapatıp aç.
3. **Mac'te (Plak Mini):** Duvar kağıdı ayarlarında **Dosya seç…** düğmesiyle seçilir.
4. Kar istersen **Uçuşanlar → Kar**'ı seç, yoğunluğunu **Uçuşan sayısı** ile ayarla.

Seçtiğin dosya bilgisayarından okunur, hiçbir yere yüklenmez. Dosyayı taşır ya da silersen ekranın üstünde "Arka plan dosyası açılamadı" notu çıkar. O zaman yeniden seçmen gerekir.

## Plak Mini (Mac ve Windows)

**Plak Mini** her zaman üstte duran küçük bir kart, pencereler açıkken de görünür. Wallpaper Engine Mac'te olmadığı için Mac'te bu uygulama **duvar kağıdını da** masaüstünün arkasına yerleştirir. Duvar kağıdının ayarları menüdeki "Duvar kağıdı ayarları…" ile açılır. Windows'ta duvar kağıdı Wallpaper Engine'de kalır, Plak Mini yalnızca mini oynatıcıdır.

![Plak Mini](docs/mini.png)

- Dönen plak ve pikap kolu. Plağa ya da ▶ düğmesine tıklayınca şarkı durur veya çalar. Önceki ve sonraki şarkı düğmeleri de var.
- Kartın içinde duvar kağıdındaki gibi şeffaf, hafifçe sallanan kır çiçekleri var. Menüden kapatılabilir, rengi değiştirilebilir (pastel, krem, kapaktan) ve yeniden dizilebilir.
- Sözler varsayılan olarak kapalıdır. ☰ düğmesiyle açılır, açılınca kart aşağı doğru uzar. Kart ekranın alt yarısındaysa yukarı doğru uzar.
- **Konum:** ⋯ menüsünden sağ üst, sol üst, sağ alt ya da sol alt seçilebilir. Kartı sürükleyip istediğin yere de bırakabilirsin. Köşeye yakın bırakırsan köşeye yapışır.
- Menüde boyut, plak hızı, panel rengi, "her zaman üstte" ve "bilgisayar açılınca başlat" seçenekleri var. Aynı menü menü çubuğundaki plak simgesinde de var. Uygulama Dock'ta görünmez.
- Mac'te şarkı bilgisi **Spotify**, **Müzik (Apple Music)** ve tarayıcıda açık **YouTube / YouTube Music** sekmesinden gelir (Chrome, Brave, Edge, Arc, Safari). Mac sistem sesini dışarıya vermediği için Mac'te BPM ve spektrum yok. Windows'ta Spotify, tarayıcı ya da medya kontrolünü destekleyen her uygulama çalışır.

**Windows'ta kurulum:** [Releases](../../releases) sayfasından `Plak-Mini-…-Windows.exe` dosyasını indir ve çift tıkla. Windows "tanınmayan uygulama" uyarısı verirse **Ek bilgi → Yine de çalıştır** de.

**Mac'te kurulum**

1. [Releases](../../releases) sayfasından `Plak-Mini-…-arm64.dmg` dosyasını indir (M1/M2/M3/M4 Mac). Intel Mac için adında `arm64` olmayan dosyayı indir.
2. Uygulamayı **Uygulamalar** klasörüne sürükle.
3. Uygulama Apple'a ücretli geliştirici hesabıyla imzalatılmadığı için ilk açılıştan önce Terminal'de bir kez şunu çalıştır:
   ```
   xattr -cr "/Applications/Plak Mini.app"
   ```
4. Uygulamayı aç. İlk şarkıda Mac, "Plak Mini, Spotify'ı denetlemek istiyor" diye sorar: **İzin Ver**. Sonradan değiştirmek için: Sistem Ayarları → Gizlilik ve Güvenlik → Otomasyon.
5. YouTube'u tarayıcıda dinliyorsan tarayıcıda bir kez şu ayarı aç. Açmazsan yalnızca şarkı adı ve kapak gelir, oynat/durdur ve süre çalışmaz.
   - **Chrome / Brave / Edge:** Menü çubuğunda Görünüm → Geliştirici → **Apple Events'ten JavaScript'e izin ver**
   - **Safari:** Ayarlar → Gelişmiş → "Web geliştiricileri için özellikleri göster", sonra Geliştir menüsü → **Apple Events'ten JavaScript'e izin ver**

Kaynak kodu `mini/` klasöründe (Electron). Kendin derlemek için: `cd mini && npm install && npm run dist:mac` (Windows'ta `dist:win`).

## Performans

- Cam efekti yok, bulanıklaştırma yalnızca kendi resmine sen açarsan uygulanır. Arka plan sahneleri ve çiçekler yalnızca ayar değiştiğinde bir kez çizilir, sonra sadece CSS ile hareket eder.
- Spektrumun FPS sınırı ayarlanabilir: 20, 30 veya 60.
- Müzik durunca çizim de durur.
- Wallpaper Engine'de "başka uygulama tam ekrandayken duraklat" açıksa oyun oynarken tamamen durur.

## Gizlilik

İnternete giden tek istek şarkı sözü aramasıdır: çalan şarkının adı ve sanatçısı `lrclib.net` adresine gönderilir. Plak Mini bunlara ek olarak şarkının kapağını indirir. Kapak Mac'te Spotify'dan gelir. Apple Music'te yerel kapak yoksa ve Windows'ta kapak iTunes aramasından bulunur. Ayarlar dışarı gönderilmez, yalnızca bilgisayarında saklanır. Sözleri ayarlardan kapatabilirsin.

## Bilinen durum

Ayar panelindeki kaydırıcıyı sürüklerken masaüstünde Windows'un mavi seçim kutusu görünebilir. Bunu Windows çiziyor ve duvar kağıdının içinden engellenemiyor. Kutu görünmeden değer değiştirmek için − / + düğmelerini kullanabilirsin.

---

## English

A black, vinyl-style music panel for **Wallpaper Engine**. It shows whatever is playing in Spotify or any Windows media app.

- Spinning picture-disc vinyl with a tonearm, BPM estimation, spectrum, synced karaoke lyrics (lrclib.net) and a clock.
- 15 translucent background scenes picked from the song's tempo, energy and cover colour, with optional snow, rain, fireflies or petals.
- **Your own image or video** as the background (Background → Scene → "Kendi resmim"). In Wallpaper Engine, pick the file from the wallpaper's **Properties** panel ("Arka plan resmi" / "Arka plan videosu"); snow, rain and glow keep running on top.
- Colour and mono themes, custom panel colour, and per-element size and X/Y position. All settings are in the in-wallpaper gear menu.
- **Install:** download the ZIP, then in Wallpaper Engine choose **Open Wallpaper** and pick `project.json`.
- **Plak Mini** (`mini/`): a small always-on-top player for macOS and Windows (spinning vinyl, play/pause, optional lyrics). On macOS it also places the wallpaper behind the desktop, since Wallpaper Engine is Windows-only. Downloads are on the Releases page. On macOS, run `xattr -cr "/Applications/Plak Mini.app"` once before the first launch, because the app is unsigned.
- **Live preview** with fake data: https://ayberkkr.github.io/wallpaper-music/

## Lisans / License

MIT — bkz. [LICENSE](LICENSE).
