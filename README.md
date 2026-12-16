# Wallpaper Music

Wallpaper Engine için siyah zeminli, dönen plaklı bir müzik paneli. Spotify'da ya da Windows'ta ne çalıyorsa onu gösterir.

**Canlı önizleme (sahte veriyle):** https://ayberkkr.github.io/wallpaper-music/

![Önizleme](docs/preview.jpg)

## Özellikler

- **Dönen plak:** Şarkının kapağı plağın üstünde döner, müzik başlayınca pikap kolu plağa iner. Plak hızı %5–100 arası ayarlanır.
- **BPM:** Tempo, ses verisindeki vuruş aralıklarından tahmin edilir. Yanında vuruşla yanan dört nokta var.
- **Spektrum:** 32, 48 veya 64 çubuk, tepe noktası göstergeli.
- **Şarkı sözü:** [lrclib.net](https://lrclib.net) üzerinden senkron sözler gelir, karaoke gibi dolar.
- **Saat ve tarih:** Alt köşede durur.
- **Panelde çiçekler:** Şeffaf, hafifçe sallanan kır çiçekleri.
- **Müziğe göre arka plan:** 15 şeffaf sahne var: gece, deniz, şehir, dağlar, orman, kutup ışıkları, galaksi, çöl, sakura, bahçe, bulutlar, tepeler, ışıklar ve soyut. Sahne şarkının temposuna, enerjisine ve kapak rengine göre seçilir. Yanında kar, yağmur, ateş böceği ya da düşen yapraklar olabilir.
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

## Performans

- Bulanıklaştırma (blur) ya da cam efekti yok. Arka plan sahneleri ve çiçekler yalnızca ayar değiştiğinde bir kez çizilir, sonra sadece CSS ile hareket eder.
- Spektrumun FPS sınırı ayarlanabilir: 20, 30 veya 60.
- Müzik durunca çizim de durur.
- Wallpaper Engine'de "başka uygulama tam ekrandayken duraklat" açıksa oyun oynarken tamamen durur.

## Gizlilik

İnternete giden tek istek şarkı sözü aramasıdır: çalan şarkının adı ve sanatçısı `lrclib.net` adresine gönderilir. Ayarlar dışarı gönderilmez, yalnızca bilgisayarında saklanır. Sözleri ayarlardan kapatabilirsin.

## Bilinen durum

Ayar panelindeki kaydırıcıyı sürüklerken masaüstünde Windows'un mavi seçim kutusu görünebilir. Bunu Windows çiziyor ve duvar kağıdının içinden engellenemiyor. Kutu görünmeden değer değiştirmek için − / + düğmelerini kullanabilirsin.

---

## English

A black, vinyl-style music panel for **Wallpaper Engine**. It shows whatever is playing in Spotify or any Windows media app.

- Spinning picture-disc vinyl with a tonearm, BPM estimation, spectrum, synced karaoke lyrics (lrclib.net) and a clock.
- 15 translucent background scenes picked from the song's tempo, energy and cover colour, with optional snow, rain, fireflies or petals.
- Colour and mono themes, custom panel colour, and per-element size and X/Y position. All settings are in the in-wallpaper gear menu.
- **Install:** download the ZIP, then in Wallpaper Engine choose **Open Wallpaper** and pick `project.json`.
- **Live preview** with fake data: https://ayberkkr.github.io/wallpaper-music/

## Lisans / License

MIT — bkz. [LICENSE](LICENSE).
