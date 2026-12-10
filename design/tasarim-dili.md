# FizyoPlan — Tasarım dili

> İP-01 çıktısı; İP-02, İP-03 (panel kalıpları: § 7.17, § 7.27, § 7.28), İP-22 (plan ve ilerleme: § 2.5, § 7.25,
> § 7.29-7.33) ve İP-14 (uzman paneli: § 7.5 yeni sekme bağlantısı, § 7.9 pasif seçim kartı, § 7.18 değeri olmayan
> hücre, § 7.25 panel hâli, § 7.32 panelde, § 7.34 Uzman kararı kartı), İP-31 (§ 7.35 SUS ölçeği) ve İP-32 (tanıtım, yasal metinler, yönetim: § 7.36-7.40) ekledi. Sayfa tasarımları (`ekranlar.md`) ve web temeli (İP-06) bu belgeye göre
> yapılır. Görsel örnek: `design/tasarim-dili.html` (yerel sunucuyla aç; `.md` ile çelişirse `.md` kazanır). Değerler
> yalnız Fehmi'nin onayıyla değişir. Sayfada bu belgede olmayan renk, punto, boşluk veya bileşen kullanılmaz; gerekirse
> önce buraya eklenir.
> Seçilen yön: **A · Arduvaz** (6 Aralık 2026; diğer yönler ve neden seçilmedikleri: `design/yon-secimi.html`).
> Ölçüler CSS pikselidir ve "Normal" yazı boyutundaki değerdir; kodda `rem` yazılır (16 px = 1 rem), böylece yazı
> boyutu ayarıyla birlikte büyür (§ 3.2).

## 1. İlkeler

**Kullanıcı:** 18 yaş üstü, bel, boyun, omuz ya da diz ağrısı olan yetişkin; çoğu masa başı çalışan, duruşu bozuk ya da
yoğun tempolu (GŞÖA § 3.3). Teknoloji becerisi kişiden kişiye çok değişir, yaşlı kullanıcı da vardır (GŞÖA § 6.7).
Korkusu: egzersizin kendine zarar vermesi ve sağlık verisinin sızması. Uzman (fizyoterapist) ve yönetici panelde,
masaüstünde uzun listeler, filtreler ve onaylarla çalışır.

**Kullanım anları:**

| An | Nasıl | Tasarıma etkisi |
|----|-------|-----------------|
| Evde egzersiz | Bilgisayar ya da telefon masada, kişi matta, ekran 1-2 m uzakta; Bugün → egzersiz → video | Set × tekrar ve sayaç uzaktan okunur (`number`, `display`); düğmeler büyük |
| Egzersizden sonra | Yorgun, belki ağrılı; "Tamamladım" → ağrı ve zorluk 0-10 | Tek tıkla seçilen büyük ölçek; eşiği geçen değerde açık uyarı |
| İlk kez | Oturarak, çoğu masaüstünde; 6 adımlı sağlık anketi | Adım göstergesi, alan alan hata, en üstte hata özeti |
| Kötü haber | Risk uyarısı, plan oluşturulamadı, plan askıda | Net, sakin, paniğe sokmayan dil; ne yapacağı tek düğmede |
| Uzman paneli | Masaüstü, uzun oturum; listele, filtrele, onayla | Orta yoğunlukta tablo (satır 48), sakin renk, durum rozetleri |

**His: güven veren, sakin, açık.** Asla: hastane soğukluğu, oyunlaştırılmış fitness uygulaması (rozet, neon, enerji),
spa/wellness. **Tek akılda kalan şey:** set × tekrar sayıları çok büyük ve kalın; matta, iki metreden okunur.

1. **Önce okunurluk.** Gövde metni en az 16 (kullanıcı sayfalarında egzersiz adımları 18), ince (300 altı) ve açık gri
   yazı yok; yazı boyutu %130'a çıkınca da sayfa yatay kaymaz.
2. **Renk anlam taşır.** Yeşil yalnız tamamlanan ve onaylanan, amber yalnız bekleyen ve uyaran, kırmızı yalnız risk,
   askı ve hata içindir; başka hiçbir yerde kullanılmaz (§ 2.3).
3. **Durum yazıyla da söylenir.** Renk tek başına anlam taşımaz: renk + simge + metin birlikte (renk körlüğü, gri ton,
   yüksek kontrast).
4. **Herkes kullanabilsin (WCAG AA, İG-16).** Metin/zemin kontrastı en az 4.5, büyük metin, simge ve form kenarları en az
   3; yüksek kontrast temada metin en az 7, simge ve kenar en az 4.5. Tıklama hedefi en az 48 × 48 (masaüstü panelde
   en az 40, yanında 8 boşlukla). Her şey yalnız klavyeyle yapılır ve odak her zaman görünür (§ 7.0).
5. **Bu bir web sitesi.** Telefonda alt çubuk yok; üst çubuktaki "Menü" düğmesi aşağı açılan paneli açar (KAPSAM § 9).
   Bağlantı başka sayfaya gider, düğme bu sayfada iş yapar.
6. **Kötü haber sakin söylenir.** Risk ve askı uyarısı ne olduğunu, neden olduğunu ve ne yapılacağını tek kutuda söyler;
   ünlem dizisi, büyük harf ve titreşen öğe yok.
7. **Kendi görünümü.** Rakiplerin (limon yeşili, camgöbeği, lacivert, parlak mavi) ve önceki uygulamalarımızın görünümü
   kopyalanmaz; "yapay zekâ görünümü" yoktur (mor/neon gradyan, robot veya parıltı simgesi, simge yerine emoji).

Site **üç tema** ile gelir: açık, koyu ve yüksek kontrast. Varsayılan "Sistem": tarayıcının açık/koyu ayarını izler;
Ayarlar'dan (ST-2) değiştirilir. Yüksek kontrast açık zemin üzerine kurulur (siyah yazı, beyaz zemin, 2 px kenarlar).

## 2. Renkler

Kod adları CSS'de `--<ad>` olur (birebir aynı). Her rengin açık, koyu ve yüksek kontrast değeri vardır; koyu değerler
açık paletin tersi değildir, ayrıca seçilir. Kontrast oranları § 2.6'da, `kontrol.py` ile hesaplanır (üç tema).

### 2.1 Ana renk

Arduvaz (kurşun mavisi). Rakiplerin lacivertinden ve önceki uygulamaların kobalt mavisinden daha gri ve daha koyu.

| Kod adı | Açık | Koyu | Yüksek kontrast | Kullanım |
|---------|------|------|-----------------|----------|
| `primary` | `#2F5470` | `#9EC1DD` | `#1E3A52` | Ana düğme, bağlantı, seçili öğe, bugünün günü, ilerleme çubuğu |
| `primaryHover` | `#24445C` | `#B7D3E9` | `#0F2638` | Ana düğme üzerine gelince ve basılıyken |
| `onPrimary` | `#FFFFFF` | `#10283A` | `#FFFFFF` | `primary` üstündeki yazı ve simge |
| `primaryContainer` | `#DCE6EF` | `#22394D` | `#D6E2EC` | Seçili menü öğesi, seçili filtre, "Aktif" rozeti zemini |
| `onPrimaryContainer` | `#1A3448` | `#CFE1F0` | `#0B1C2A` | `primaryContainer` üstündeki yazı ve simge |

### 2.2 Nötr renkler

| Kod adı | Açık | Koyu | Yüksek kontrast | Kullanım |
|---------|------|------|-----------------|----------|
| `background` | `#F3F5F7` | `#12171C` | `#FFFFFF` | Sayfa zemini |
| `surface` | `#FFFFFF` | `#1A2128` | `#FFFFFF` | Kart, üst çubuk, kenar menü, tablo, pencere, metin kutusu içi |
| `surfaceVariant` | `#E6EAEE` | `#242D36` | `#EDEFF1` | K-28 şeridi, tablo başlığı, ilerleme çubuğu zemini, iskelet, satır üzerine gelince |
| `border` | `#C3CCD5` | `#3A4652` | `#1B232B` | Ayırıcı çizgi, kart kenarı (süs; kontrast şartı yok) |
| `outline` | `#6B7A88` | `#7F8D9A` | `#000000` | Metin kutusu, onay kutusu, ölçek düğmesi, çerçeveli düğme kenarı (≥ 3, WCAG 1.4.11) |
| `textPrimary` | `#1B232B` | `#E6EBEF` | `#000000` | Başlık ve gövde metni |
| `textSecondary` | `#495765` | `#A9B5C0` | `#1F2A33` | Yardımcı metin, etiket, tablo başlığı |
| `textDisabled` | `#8C97A2` | `#5E6A75` | `#5E6A75` | Pasif düğme ve alan yazısı (kontrast şartı yok) |
| `icon` | `#495765` | `#A9B5C0` | `#1F2A33` | Yardımcı simgeler |
| `inverseSurface` | `#27313A` | `#E6EBEF` | `#000000` | Bildirim (toast) zemini |
| `onInverseSurface` | `#F1F4F6` | `#1B232B` | `#FFFFFF` | Bildirim yazısı |
| `inversePrimary` | `#9EC1DD` | `#2F5470` | `#A9C8E2` | Bildirimdeki eylem ("Geri al") |
| `focus` | `#2F5470` | `#9EC1DD` | `#000000` | Klavye odak halkası (3 px, 2 px boşlukla) |
| `scrim` | `#0B1015` %45 | `#000000` %60 | `#000000` %60 | Pencere arkası |

`scrim` pencere arkasındaki karartmadır; kontrast şartı yoktur. Telefon menü paneli karartmaz, içeriği iter (§ 7.1).

### 2.3 Durumlar

Her durum bir yazı rengi + zemin çiftidir. Bu renkler ayrılmıştır: başka hiçbir yerde kullanılmaz. Yüksek kontrastta
zemin beyazdır; rozet ve uyarı kutusu durum renginde 2 px kenar alır.

| Kod adı | Açık | Koyu | Yüksek kontrast | Kullanım |
|---------|------|------|-----------------|----------|
| `success` | `#2B6A38` | `#8BD198` | `#174A21` | Tamamlandı, Yapıldı, Onaylı, Uygun, Başarılı (giriş kaydı): yazı ve simge |
| `successContainer` | `#DDEFE0` | `#1D3A23` | `#FFFFFF` | Aynı durumların zemini |
| `warning` | `#7F4F00` | `#EFBF62` | `#4F3100` | Onay bekliyor, Yeniden değerlendiriliyor, Kilitli, İlk giriş bekleniyor, eşik uyarısı: yazı ve simge |
| `warningContainer` | `#FBE9C4` | `#3E2E0A` | `#FFFFFF` | Aynı durumların zemini |
| `danger` | `#B02A20` | `#FF9D94` | `#7E1610` | Askıda, Risk, Uygun değil, Başarısız (giriş kaydı), hata, alan hatası, tehlikeli düğme: yazı, simge, kenar |
| `dangerContainer` | `#FADBD7` | `#4A1813` | `#FFFFFF` | Aynı durumların zemini |
| `onDanger` | `#FFFFFF` | `#4A0E09` | `#FFFFFF` | Dolu tehlikeli düğme ("Hesabımı sil") yazısı |
| `neutral` | `#4D555C` | `#C2C8CE` | `#2A2F33` | Sonlandırıldı, Yapılmadı, Dinlenme: yazı ve simge |
| `neutralContainer` | `#E6E8EA` | `#2C3238` | `#FFFFFF` | Aynı durumların zemini |

| Durum | Renk çifti | Simge | Etiket |
|-------|-----------|-------|--------|
| Plan · onay bekliyor (`pending_approval`) | `warning` / `warningContainer` | `hourglass_top` | Onay bekliyor |
| Plan · aktif (`active`) | `onPrimaryContainer` / `primaryContainer` | `play_circle` | Aktif |
| Plan · askıda (`suspended`) | `danger` / `dangerContainer` | `pause_circle` | Askıda |
| Plan · yeniden değerlendirmede (`under_review`) | `warning` / `warningContainer` | `autorenew` | Yeniden değerlendiriliyor |
| Plan · tamamlandı (`completed`) | `success` / `successContainer` | `task_alt` | Tamamlandı |
| Plan · sonlandırıldı (`terminated`) | `neutral` / `neutralContainer` | `block` | Sonlandırıldı |
| Risk sonucu · riskli (K-4) | `danger` / `dangerContainer` | `report` | Size plan oluşturamıyoruz |
| Risk sonucu · değerlendirilemedi; plan oluşturulamadı (PL-3) | `warning` / `warningContainer` | `info` | Plan oluşturulamadı |
| Egzersiz · yapıldı | `success` / `successContainer` | `check` | Yapıldı |
| Egzersiz · yapılmadı (geçmiş gün) | `neutral` / `neutralContainer` | `remove` | Yapılmadı |
| Egzersiz · kilitli (K-17) | `warning` / `warningContainer` | `lock` | Uzman incelemesinde |
| Gün · dinlenme (K-10) | `neutral` / `neutralContainer`, kesik kenar | `bedtime` | Dinlenme |
| Gün · bugün (PL-5 gün kartı, İP-22) | `onPrimaryContainer` / `primaryContainer` | `radio_button_checked` | Bugün |
| İçerik · onaylı (K-16) | `success` / `successContainer` | `verified` | Onaylı |
| İçerik · uzman onayı bekliyor (K-16, § 7) | `warning` / `warningContainer` | `pending` | Uzman onayı bekliyor |
| Uzman kararı · uygun (K-19) | `success` / `successContainer` | `thumb_up` | Uygun |
| Uzman kararı · uygun değil (K-19) | `danger` / `dangerContainer` | `thumb_down` | Uygun değil |
| Hesap · pasif (K-24) | `neutral` / `neutralContainer` | `person_off` | Pasif |
| Hesap · ilk giriş bekleniyor (K-24, İP-32): uzman geçici şifreyle henüz girmedi | `warning` / `warningContainer` | `mail` | İlk giriş bekleniyor |
| Giriş kaydı · başarılı (K-25, İP-32) | `success` / `successContainer` | `check_circle` | Başarılı |
| Giriş kaydı · başarısız (K-25, İP-32) | `danger` / `dangerContainer` | `error` | Başarısız |
| Form · alan hatası, hata özeti | `danger` (yazı, simge, kenar) | `error` | Alanın hata metni |

"Aktif" ayrılmış bir durum rengi değil, ana rengin zeminidir: plan çalışıyorsa sayfa sakin kalır.

### 2.4 Ağrı ve zorluk ölçeği

Bu uygulamada yeni renk yok. 0-10 ölçeği nötrdür (renk sıralaması yok, "kırmızıya giden" ölçek yok): seçili değer
`primary` dolu olur. Seçilen değer eşiğe (θa ağrı, θz zorluk; `ClinicalRule` verisinden, K-13) ulaşırsa ölçeğin altında
`warning` uyarı kutusu çıkar (§ 7.12). Eşik sayısı kodda sabit değildir.

### 2.5 Grafik renkleri

Kullanıcıya verilen (kategori) renk yok. Grafik renkleri yalnız çizgi grafikte (§ 7.33) seriyi ayırır; durum anlamı
taşımaz ve başka yerde kullanılmaz. Renk tek başına seriyi söylemez: her serinin kendi işareti (daire / kare) ve çizginin
ucunda adı vardır (gri tonda da okunur). İstatistik sayfasının (AD-5) grafikleri İP-32'de bu iki renkle başlar.

| Kod adı | Açık | Koyu | Yüksek kontrast | Kullanım |
|---------|------|------|-----------------|----------|
| `chartPain` | `#A23E62` | `#F09BB8` | `#7A1F42` | Ağrı çizgisi, daire işareti ve ağrı eşiği (gül kurusu) |
| `chartDifficulty` | `#3B6B8C` | `#8CC3E8` | `#173E5C` | Zorluk çizgisi, kare işareti ve zorluk eşiği (arduvaz mavisi, `primary`'den açık) |

### 2.6 Kontrast çiftleri

`kontrol.py` "Açık", "Koyu" ve "YK" (yüksek kontrast) sütunlarını okur ve oranları kendisi hesaplar; sayı yanlışsa ya da
eşiğin altındaysa hata verir. Eşik: metin 4.5, büyük metin (24+ ya da 18,5+ kalın), simge ve form kenarı 3; YK'da metin 7,
simge ve kenar 4.5.
Dekoratif çiftler (`border`) tabloya girmez.

| Ön | Zemin | Eşik | Açık | Koyu | YK |
|----|-------|------|------|------|----|
| `textPrimary` | `background` | 4,5 | 14,54 | 15,02 | 21,00 (≥ 7) |
| `textPrimary` | `surface` | 4,5 | 15,89 | 13,54 | 21,00 (≥ 7) |
| `textPrimary` | `surfaceVariant` | 4,5 | 13,14 | 11,63 | 18,22 (≥ 7) |
| `textSecondary` | `background` | 4,5 | 6,78 | 8,63 | 14,61 (≥ 7) |
| `textSecondary` | `surface` | 4,5 | 7,41 | 7,78 | 14,61 (≥ 7) |
| `textSecondary` | `surfaceVariant` | 4,5 | 6,13 | 6,69 | 12,68 (≥ 7) |
| `icon` | `surface` | 3 | 7,41 | 7,78 | 14,61 (≥ 4,5) |
| `outline` | `surface` | 3 | 4,41 | 4,78 | 21,00 (≥ 4,5) |
| `outline` | `background` | 3 | 4,03 | 5,30 | 21,00 (≥ 4,5) |
| `focus` | `background` | 3 | 7,33 | 9,55 | 21,00 (≥ 4,5) |
| `focus` | `surface` | 3 | 8,01 | 8,61 | 21,00 (≥ 4,5) |
| `primary` | `background` | 4,5 | 7,33 | 9,55 | 11,78 (≥ 7) |
| `primary` | `surface` | 4,5 | 8,01 | 8,61 | 11,78 (≥ 7) |
| `primary` | `surfaceVariant` | 4,5 | 6,62 | 7,40 | 10,22 (≥ 7) |
| `onPrimary` | `primary` | 4,5 | 8,01 | 8,02 | 11,78 (≥ 7) |
| `onPrimary` | `primaryHover` | 4,5 | 10,21 | 9,74 | 15,50 (≥ 7) |
| `onPrimaryContainer` | `primaryContainer` | 4,5 | 10,20 | 8,91 | 13,14 (≥ 7) |
| `primary` | `primaryContainer` | 3 | 6,33 | 6,32 | 8,95 (≥ 4,5) |
| `onInverseSurface` | `inverseSurface` | 4,5 | 11,98 | 13,23 | 21,00 (≥ 7) |
| `inversePrimary` | `inverseSurface` | 4,5 | 7,01 | 6,67 | 12,05 (≥ 7) |
| `success` | `successContainer` | 4,5 | 5,43 | 6,94 | 10,30 (≥ 7) |
| `success` | `surface` | 4,5 | 6,52 | 9,03 | 10,30 (≥ 7) |
| `warning` | `warningContainer` | 4,5 | 5,81 | 7,69 | 11,85 (≥ 7) |
| `warning` | `surface` | 4,5 | 6,95 | 9,52 | 11,85 (≥ 7) |
| `danger` | `dangerContainer` | 4,5 | 5,06 | 7,34 | 10,45 (≥ 7) |
| `danger` | `surface` | 4,5 | 6,57 | 8,13 | 10,45 (≥ 7) |
| `onDanger` | `danger` | 4,5 | 6,57 | 7,73 | 10,45 (≥ 7) |
| `neutral` | `neutralContainer` | 4,5 | 6,17 | 7,68 | 13,52 (≥ 7) |
| `neutral` | `surface` | 4,5 | 7,58 | 9,63 | 13,52 (≥ 7) |
| `textPrimary` | `successContainer` | 4,5 | 13,24 | 10,40 | 21,00 (≥ 7) |
| `textPrimary` | `warningContainer` | 4,5 | 13,28 | 10,93 | 21,00 (≥ 7) |
| `textPrimary` | `dangerContainer` | 4,5 | 12,24 | 12,22 | 21,00 (≥ 7) |
| `chartPain` | `surface` | 3 | 6,17 | 7,81 | 9,99 (≥ 4,5) |
| `chartDifficulty` | `surface` | 3 | 5,73 | 8,58 | 11,17 (≥ 4,5) |

## 3. Yazı

### 3.1 Yazı tipi

- **Atkinson Hyperlegible Next** (Braille Institute; SIL Open Font License; Google Fonts). Az gören okurlar için
  tasarlandı: I / l / 1 ve 0 / O karışmaz (sıfırın içi çizgili). Türkçe harflerin hepsi var (ç ğ ı İ ö ş ü).
- Ağırlıklar: 400, 600, 700, 800. 300 ve altı kullanılmaz.
- Dosyalar siteye gömülür (`web/public/fonts/`, `woff2`), Google Fonts bağlantısı kullanılmaz: kullanıcının IP adresi
  üçüncü tarafa gitmez (KAPSAM § 2 "üçüncü taraf takip yok", KVKK). Yedek: `system-ui, sans-serif`.
- Sayılar eşit genişlikte (`font-variant-numeric: tabular-nums`): set × tekrar, sayaç, tablo sütunları, tarih ve sürüm.
- Sayı biçimi: ondalık virgülle ("%64,5"), saat 24 saatlik ("09:00"), tarih "7 Nisan" / "7 Nisan Çarşamba" /
  "7 Nisan 2027"; süre "0:45" ve "30 sn"; yüzde işareti önde ("%64").

### 3.2 Yazı boyutu ayarı

Ayarlar'da (ST-2) üç kademe (KAPSAM § 2): **Normal** %100 · **Büyük** %115 · **Çok büyük** %130. Kod `html` öğesinin
`font-size` değerini değiştirir; bütün punto, boşluk ve bileşen ölçüleri `rem`, bileşen içi ölçüler `em` yazılır.
Sayfa %130'da ve 375 genişlikte yatay kaymaz; uzun Türkçe sözcükler alt satıra iner.

### 3.3 Ölçek

| Kod adı | Punto / satır | Ağırlık | Kullanım |
|---------|---------------|---------|----------|
| `display` | 40 / 48 | 800 | Egzersiz detayında set × tekrar ve sayaç (EX-1) |
| `headline` | 28 / 36 | 700 | Sayfa başlığı ("Bugün, 7 Nisan Çarşamba") |
| `titleLarge` | 22 / 30 | 700 | Pencere başlığı, bölüm başlığı |
| `titleMedium` | 18 / 26 | 700 | Kart başlığı (egzersiz adı) |
| `number` | 28 / 34 | 800 | Kart içinde set × tekrar ("3 × 12 tekrar"), sayı kutuları |
| `bodyLarge` | 18 / 28 | 400 | Kullanıcı sayfalarında egzersiz adımları, uyarı metni |
| `bodyMedium` | 16 / 24 | 400 | Gövde metni, form alanı içi, tablo hücresi |
| `labelLarge` | 16 / 24 | 600 | Düğme, menü öğesi, alan etiketi |
| `labelMedium` | 14 / 20 | 600 | Rozet, tablo başlığı, filtre çipi |
| `caption` | 13 / 18 | 400 | Ölçek uçları, açıklama satırı, gün adı (en küçük yazı) |

## 4. Ölçüler

### 4.1 Boşluk

4'ün katları: `space4` 4 · `space8` 8 · `space12` 12 · `space16` 16 · `space20` 20 · `space24` 24 · `space32` 32 ·
`space48` 48.

| Yer | Değer |
|-----|-------|
| Sayfa kenar boşluğu | 16 telefon · 24 tablet · 32 masaüstü |
| Kullanıcı sayfası içerik genişliği | en çok 1120, ortada; okunacak metin satırı en çok 680 |
| Form sayfası (giriş, kayıt) | tek kart (§ 7.4), en çok 480, ortada; üstte 32 boşluk (telefonda 16) |
| Sağlık anketi (SV-1) | en çok 680, ortada |
| Kart iç boşluğu | 20 kullanıcı (rahat) · 16 panel (orta) |
| Kartlar arası | 12 |
| Bölümler arası | 32 |
| Form alanları arası | 20; etiket ile alan arası 6 |
| Tablo hücresi | yatay 16, satır yüksekliği 48 (panel, orta yoğunluk) |

### 4.2 Köşe

| Kod adı | Değer | Kullanım |
|---------|-------|----------|
| `radiusSmall` | 6 | Düğme, metin kutusu, ölçek düğmesi, rozet, çip, menü öğesi |
| `radiusMedium` | 8 | Kart, uyarı kutusu, tablo |
| `radiusLarge` | 12 | Pencere |
| `radiusFull` | 999 | Profil dairesi, ilerleme çubuğu |

### 4.3 Gölge ve kenar

Kartlar gölgesiz, 1 px `border` kenarlıdır. Gölge yalnız üste binen öğelerde (pencere, telefon menü paneli, bildirim).
Koyu temada gölge görünmez: aynı öğeler `border` kenarla ayrılır. Yüksek kontrastta gölge yok, bütün kenarlar 2 px.

| Kod adı | Açık tema | Kullanım |
|---------|-----------|----------|
| `shadowOverlay` | 0 8 24 `scrim` %18 | Pencere, menü paneli, bildirim |
| `borderWidth` | 1 (yüksek kontrastta 2) | Kart, tablo, ayırıcı |
| `outlineWidth` | 1,5 (yüksek kontrastta 2) | Metin kutusu, onay kutusu, ölçek düğmesi, çerçeveli düğme |

### 4.4 Boyutlar ve kırılma noktaları

| Öğe | Değer |
|-----|-------|
| En küçük tıklama hedefi | 48 × 48 (panel masaüstünde tablo içi en az 40 × 40, aralarında 8) |
| Düğme yüksekliği | 48 (küçük düğme, yalnız panel tablosunda: 40) |
| Metin kutusu yüksekliği | 48 |
| Simge | 24 (düğmede ve rozette 20) |
| Üst çubuk yüksekliği | 64 |
| Kenar menü genişliği | 240 |
| Pencere genişliği | en çok 560 (telefonda tam genişlik, kenarda 16) |

**Kırılma noktaları** sayfa kabuğunun kendi genişliğine göre (CSS container query) ve `em` cinsindendir; böylece yazı
boyutu büyüyünce düzen de daha erken tek sütuna iner:

| Kod adı | Değer | Ne değişir |
|---------|-------|-----------|
| `bpTablet` | 44 em (Normal'de 704) | Üst çubukta menü öğeleri görünür, "Menü" düğmesi gizlenir; tablo kart listesinden tabloya geçer |
| `bpDesktop` | 56 em (Normal'de 896) | Bugün iki sütun (egzersizler + bu hafta); panelde kenar menü görünür |

Denenen genişlikler: 375, 768, 1280 (ve kontrol adımında 1024, 1440). Ekran yönü serbesttir.

## 5. Hareket

| Kod adı | Süre | Eğri | Kullanım |
|---------|------|------|----------|
| `motionFast` | 150 ms | ease-out | Üzerine gelme, basma, rozet ve ölçek seçimi |
| `motionStandard` | 200 ms | ease-out | Menü paneli açılması, pencere, bildirim |

- Sayfa yüklenirken öğeler kaymaz, solmaz; hareket yalnız kullanıcının yaptığı işin sonucudur.
- "Hareketi azalt" (`prefers-reduced-motion: reduce`) açıksa süreler 0'a iner; yalnız anında değişim.
- Video kendiliğinden döner ama sessizdir; "Durdur" düğmesi her zaman vardır (WCAG 2.2.2).

## 6. Simgeler

**Material Symbols Outlined** (Google; Apache 2.0). Ayar: dolgu 0, kalınlık 400, derece 0, optik boyut 24. Paket
eklenmez: kullanılan simgelerin SVG dosyaları `web/src/assets/icons/` içine kopyalanır (İP-06). Tek set, karışmaz.
Simge her zaman metinle birlikte kullanılır; metnin yanındaki simge süstür ve ekran okuyucudan gizlenir
(`aria-hidden="true"`). Yalnız simgeli düğmede `aria-label` zorunludur (ör. sayfalama okları).

| Yer | Simge |
|-----|-------|
| Kullanıcı menüsü | Bugün `today` · Planım `calendar_month` · İlerleme `show_chart` · Profil `person` · Menü `menu` · Kapat `close` |
| Panel menüsü | Planlar `assignment` · Egzersizler `directions_run` · Klinik kurallar `rule` · Genel bakış `dashboard` · Kullanıcılar `group` · Giriş kayıtları `history` · İstatistik `monitoring` |
| Egzersiz | Başla `play_arrow` · Durdur `pause` · Sayaç `timer` · Tamamladım `check` |
| Durumlar | § 2.3 tablosunda |
| Form ve gezinme | Ara `search` · Açılır liste `expand_more` · Önceki / sonraki `chevron_left` / `chevron_right` · Ekle `add` · Düzenle `edit` · Şifreyi göster / gizle `visibility` / `visibility_off` · Bilgi `info` · Uyarı `warning` · Hata `error` · Çıkış yap `logout` · Sıralama (tablo başlığı) `arrow_upward` / `arrow_downward` |
| Plan ve ilerleme (İP-22) | Değişiklik (eski → yeni) `arrow_forward` · Tablo olarak göster `table` · Grafik olarak göster `show_chart` · Satır bağlantısı `chevron_right` |
| Uzman paneli (İP-14) | Yeni sekmede aç `open_in_new` · Yeni kural `add` · Kararı değiştir `edit` (karar rozetleri `thumb_up` / `thumb_down` § 2.3'te) |
| Hesap (İP-31) | Ayarlar `settings` · Hesabımı sil `delete` · Kullanılabilirlik anketi `rate_review` |
| Tanıtım ve yönetim (İP-32) | Yeni uzman hesabı `person_add` · Risk değerlendirmesi (tanıtım) `health_and_safety` · İlk giriş bekleniyor `mail` (tanıtımın diğer maddeleri `verified`, `pause_circle`, `lock`) |
| Sonuç ve sayfa durumları | Başarı `check_circle` · Bugün (hafta şeridi) `radio_button_checked` · Bağlantı yok `wifi_off` · Tekrar dene `refresh` · Plan yok `event_note` · Anket `edit_note` · Sayfa bulunamadı `search_off` · Yetki yok `lock_person` · Video yüklenemedi `videocam_off` |

## 7. Bileşenler

Her bileşen yalnız § 2–6'daki token'ları kullanır. Örnek Türkçe metinler örnektir; gerçek metinler `ekranlar.md`'de ve
kodda `web/src/strings/` içinde durur. Her bileşen `react-aria-components` üzerine kurulur (§ 8.3), görünümü bizimdir.

### 7.0 Ortak durumlar

- **Üzerine gelme (fare):** dolu düğmede `primaryHover`; zeminsiz öğede `surfaceVariant` zemin. Dokunmatikte yok.
- **Basılı:** üzerine gelmeyle aynı renk; ayrıca hareket yok.
- **Odak (klavye):** 3 px `focus` dış çizgi, öğeden 2 px boşlukla; yalnız klavyeyle gelince görünür
  (`:focus-visible`, react-aria'da `[data-focus-visible]`). Hiçbir öğede kaldırılmaz. Windows'un "zorlanmış renkler"
  modunda da görünsün diye çizgi `outline` ile çizilir (`box-shadow` değil).
- **Pasif:** zemin `surfaceVariant`, yazı `textDisabled`, imleç normal; tıklanmaz ama ekran okuyucu "pasif" der.
  Olabildiğince pasif düğme yerine düğme açık bırakılıp eksik söylenir (form: § 7.8).
- **Yükleniyor:** düğmede metnin yerinde dönen 20 px gösterge + "Kaydediliyor…" (genişlik değişmez, ikinci tıklama
  engellenir); sayfada iskelet (§ 7.21).
- **Seçili:** `primaryContainer` zemin + `onPrimaryContainer` yazı + (menüde) `aria-current="page"`.

### 7.1 Üst çubuk (kullanıcı) ve telefon menü paneli

- Yükseklik 64, zemin `surface`, altta 1 px `border`. Solda yazı-logo "FizyoPlan" (`titleLarge`, 800, `primary`;
  gerçek logo İP-37'de gelir), sonra menü, sağda profil dairesi (40, baş harfler "AY").
- **Tablet ve üstü (≥ `bpTablet`):** menü öğeleri yan yana: simge + metin, `labelLarge`, iç boşluk 10 × 14,
  `radiusSmall`; seçili öğe § 7.0 "seçili".
- **Telefon (< `bpTablet`):** öğeler gizlenir; sağda "Menü" düğmesi (`menu` simgesi + "Menü" yazısı, 48 yükseklik).
  Basınca çubuğun hemen altında panel açılır (`surface`, alt kenar `border`, `motionStandard` ile aşağı kayar) ve
  sayfa içeriğini aşağı iter; arkada karartma (`scrim`) yoktur, sayfa görünür kalır (Fehmi, 2026-12-07): dört öğe
  alt alta, her biri 48 yükseklik, `bodyLarge`. Panel açıkken düğme "Kapat" (`close`) olur, `aria-expanded="true"`;
  Esc ve panel dışına tıklama kapatır, odak düğmeye döner. Bir öğe seçilince ya da sayfa değişince panel kapanır.
- Telefonda %130'da (yazı-logo, profil dairesi ve "Menü" tek satıra sığmaz): profil dairesi çubuktan kalkar; profile
  paneldeki "Profil" öğesiyle gidilir. Çubuk tek satır kalır (Fehmi, 2026-12-07).
- Çubuk sayfayla birlikte kaymaz (yapışkan değil); telefonda yer kaplamasın diye.
- Erişilebilirlik: `<nav aria-label="Ana menü">`; seçili öğede `aria-current="page"`; profil dairesi "Profil:
  Ayşe Yılmaz" diye okunur. Sayfanın ilk odaklanılabilir öğesi "İçeriğe geç" bağlantısıdır: yalnız klavye odağında
  görünür (sol üstte, `surface` zemin, odak halkası), ana içeriğe (`<main tabindex="-1">`) götürür; panel kabuğunda
  da aynıdır (Fehmi, 2026-12-07).
- %130'da: tablette dört öğe sığmazsa düzen "Menü" düğmesine iner (kırılma noktası `em` olduğu için kendiliğinden).
- **Giriş yapılmamış sayfalarda (AU-1, AU-2, GE-2) üst çubuk:** aynı yükseklik ve zemin; solda yazı-logo, sağda tek
  bağlantı düğmesi (çerçeveli: kayıtta "Giriş yap", girişte "Kayıt ol"). Menü, "Menü" düğmesi ve profil dairesi yok.
  K-28 şeridi (§ 7.2) bu sayfalarda da durur.

### 7.2 "Tanı koymaz" şeridi (K-28)

Her kullanıcı sayfasında üst çubuğun altında: zemin `surfaceVariant`, yazı `textSecondary`, `bodyMedium`, simge `info`,
iç boşluk 10 × 16. Metin: "FizyoPlan tanı koymaz, muayenenin yerini almaz." Kapatılamaz. Video sayfasında ikinci satır:
"Hareketiniz otomatik olarak kontrol edilmez."

### 7.3 Sayfa başlığı

`headline` başlık; yanında (sığmazsa altında) durum rozeti; altında `bodyMedium` `textSecondary` açıklama satırı
("3. hafta, 3. gün · 4 egzersizden 1'i yapıldı"). Sağda (telefonda başlığın altında) sayfanın tek ana eylemi.
Başlık `h1`; sayfada bir tane.
Menüde olmayan bir alt sayfada (egzersiz detayı) başlığın üstünde geri bağlantısı: metin düğme görünümünde `chevron_left`
+ dönülecek sayfanın adı ("Bugün"); bu bir bağlantıdır (`<a>`), tarayıcının geri tuşuyla aynı yere gider.

### 7.4 Kart

Zemin `surface`, 1 px `border`, `radiusMedium`, iç boşluk 20 (panelde 16), gölge yok. Tıklanabilir kart yok: kartın
içindeki düğme ya da bağlantı tıklanır (klavye ve ekran okuyucu için tek hedef). Kart başlığı `titleMedium`.

### 7.5 Düğmeler

| Tür | Zemin / yazı | Kullanım |
|-----|--------------|----------|
| Ana | `primary` / `onPrimary` | Sayfada ya da kartta tek, en önemli eylem: "Başla", "Kaydet", "Planı onayla" |
| Çerçeveli | yok, `outlineWidth` `primary` / `primary` | İkinci eylem: "Anketi güncelle", "Reddet" |
| Metin | yok / `primary` | Az önemli: "Vazgeç", "Planımın tamamı" |
| Tehlikeli | `danger` / `onDanger` | Geri alınamaz: "Hesabımı sil" (önce pencereyle onay) |

- Yükseklik 48 (panel tablosunda küçük 40), iç boşluk 0 × 20, `radiusSmall`, `labelLarge`, simge 20 + 6 boşluk.
- Durumlar: § 7.0 (üzerine gelme, odak, pasif, yükleniyor).
- Bir sayfada en çok bir ana düğme; istisnalar: Bugün listesinde sıradaki egzersizin "Başla" düğmesi ana, diğerleri
  çerçeveli · egzersiz detayında süreli egzersizin sayaç düğmesi ("Başlat" / "Duraklat", § 7.22) "Tamamladım" ile
  birlikte ana (matta uzaktan basılır) · tanıtım sayfasının (§ 7.36) kapanış bölümündeki "Kayıt ol" açılıştaki ana düğmenin
  aynı eylemidir, o da ana.
- Telefonda formun ana düğmesi tam genişlik.
- Bağlantı (`<a>`) metin içinde `primary`, altı çizili; "düğme gibi görünen bağlantı" yalnız sayfa değiştiren ana
  eylemde ("Planımın tamamı").
- **Bekleme süreli eylem (İP-31):** bir süre sonra açılacak eylem pasif düğme olarak durmaz (pasif yazı okunmaz): yerinde
  `bodyMedium` `textSecondary` satır kalan süreyi söyler ("Kod gelmediyse 0:42 sonra yeniden isteyebilirsiniz.", sayaç eşit
  genişlikte rakam, saniyede bir); süre bitince satırın yerine metin düğme çıkar ("Kodu yeniden gönder"). Ekran okuyucu
  sayacı her saniye okumaz: satır `aria-live` değildir, düğme çıkınca `aria-live="polite"` bölge "Yeni kod isteyebilirsiniz."
  der.
- **Yeni sekmede açılan bağlantı (İP-14):** yalnız açık formdaki yazılanlar kaybolmasın diye (sürüm çakışması, XP-4f):
  metnin sonunda 20 `open_in_new` ve ekran okuyucu için gizli "(yeni sekmede açılır)"; `target="_blank"` +
  `rel="noopener"`. Başka yerde bağlantı aynı sekmede açılır.

### 7.6 Rozet

Yükseklik 28, iç boşluk 2 × 10, `radiusSmall`, `labelMedium`, simge 20. Renk çiftleri ve metinler § 2.3. Yüksek
kontrastta 2 px durum rengi kenar. Rozet tıklanmaz.

### 7.7 Uyarı kutusu

Zemin durum zemini, yazı `textPrimary`, başlık 700; solda 24 simge durum renginde; `radiusMedium`, iç boşluk 12 × 16;
yüksek kontrastta 2 px kenar. Türler: bilgi (`primaryContainer` / `info`), uyarı (`warning` / `warning`), risk ve hata
(`danger` / `report` ya da `error`), başarı (`success` / `check_circle`). İçinde en çok bir eylem (metin ya da çerçeveli
düğme). Örnek (PL-2): **"Size plan oluşturamıyoruz."** "Bir uzmana başvurun; şikâyetleriniz ağırsa acil sağlık
hizmetine başvurun." Kapatılamaz. Uzun bir sözcük (e-posta adresi) dar ekranda satır sonunda bölünür (İP-31). `role="alert"` yalnız sonradan çıkan uyarıda; sayfa açılırken olanda değil.

### 7.8 Form alanı, alan hatası, hata özeti

- Etiket alanın üstünde, `labelLarge`; zorunlu olmayan alanda "(isteğe bağlı)". Yer tutucu metin etiket yerine
  kullanılmaz.
- Metin kutusu: yükseklik 48, zemin `surface`, `outlineWidth` `outline` kenar, `radiusSmall`, iç boşluk 0 × 12,
  `bodyMedium`. Odak: § 7.0 halkası. Birim gerekiyorsa sağda `textSecondary` ("cm", "kg").
- Yardım metni altında `caption` `textSecondary`.
- **Alan hatası:** kenar 2 px `danger`, altında `error` simgesi + `danger` metin ("Boy 100 ile 250 cm arasında olmalı.");
  alan `aria-invalid="true"`, metin `aria-describedby` ile bağlı. Hata gönderince gösterilir, alan düzeltilince kalkar.
- **Hata özeti:** gönderimde hata varsa formun en üstünde `danger` uyarı kutusu: "2 alanı düzeltin:" ve her alanın
  bağlantısı (bağlantı alana odaklanır); kutu `role="alert"` ve `tabindex="-1"`, odak özete gider. Alan hataları
  da yerinde kalır. Her alandan çıkışta (blur) odak taşınmaz.
- Çok satırlı metin (not): en az 96 yükseklik, sağ altta "0 / 500" sayacı (`caption`).
- Şifre: sağda "Göster" metin düğmesi (`visibility`), basılınca "Gizle".
- Pasif alan: zemin `surfaceVariant`, yazı `textDisabled`, kenar `border`.
- **Tarih alanı (doğum tarihi):** `<fieldset>` + `<legend>` ("Doğum tarihi"); içinde üç açılır liste yan yana, her
  birinin kendi etiketi: "Gün" (1-31, en az 88), "Ay" (Ocak … Aralık, en az 104), "Yıl" (yeniden eskiye, bu yıldan 18 yıl
  öncesinden 100 yıl öncesine; en az 88), aralarında 8, kalan yeri 1 : 1,6 : 1,3 paylaşırlar; ok simgesi 20, sağ iç
  boşluk 28; 375'te üçü bir satıra sığar ("Seçin" ve "Ağustos" kesilmez), %130'da yıl alt satıra iner (İP-07b,
  Fehmi 2026-12-07: 72 / 112 / 96 ile "Seçin" kesiliyordu).
  İlk seçenek boş ("Seçin"). Tarayıcının kendi listesi kullanılır (`<select>`): telefonda sistemin çark ya da liste
  seçicisi açılır, masaüstünde açılır liste; klavyeyle yazınca ("1974", "May") o seçeneğe atlar. Görünüm metin kutusuyla
  aynı (48, `outline` kenar, sağda `expand_more`). Hata tek metinle bütün alan için ("Doğum tarihinin gününü, ayını ve
  yılını seçin."); yalnız boş ya da hatalı liste(ler) 2 px `danger` kenar alır. Hata özetindeki bağlantı ilk hatalı
  listeye odaklanır. Ay ve yıla göre olmayan gün (31 Şubat) hata verir: "Bu ayda bu gün yok."
- **Kod alanı (İP-31, şifre sıfırlama):** metin kutusu, en çok 11 rem genişlik, 6 rakam, rakamlar arası `.2em` boşluk ve eşit
  genişlikte rakam; `inputmode="numeric"`, `autocomplete="one-time-code"` (telefon e-postadaki kodu önerebilir), `maxlength=6`.
  Arada boşluk ya da tire yazılırsa atılır. Kutular tek tek bölünmez (tek alan: yapıştırma ve ekran okuyucu kolay).
- **Sayı aralığı (panel formu, İP-03):** `<fieldset>` + `<legend>` ("Set sayısı"); içinde iki metin kutusu, her birinin kendi
  etiketi: "En az" ve "En çok" (her biri 112 genişlik, rakam klavyesi, eşit genişlikte rakam), aralarında `textSecondary`
  "–" (ekran okuyucudan gizli); birim gerekiyorsa kutunun içinde sağda ("sn"). Hata tek metinle bütün alan için ("En az
  değer en çok değerden büyük olamaz."); yalnız hatalı kutu(lar) 2 px `danger` kenar alır. Dar alanda ve %130'da ikinci
  kutu alt satıra iner.

### 7.9 Seçim alanları

- **Onay kutusu:** 24 kutu, `outlineWidth` `outline`, `radiusSmall` 4; seçili: `primary` dolu + beyaz tik; hedef
  48 yükseklikte bütün satır (metin dahil). Örnek: KVKK açık rıza kutusu.
- **Seçim düğmesi (radio):** 24 daire, aynı kurallar; seçili: `primary` halka + iç nokta.
- **Seçim kartı:** büyük seçenek (aktivite düzeyi "Az hareketli" + bir satır açıklama): kart görünümü, seçili olanda
  `primary` 2 px kenar + `primaryContainer` zemin + sağda `check_circle`. Bir grup radio gibi çalışır (ok tuşları).
- **Pasif seçim kartı + neden (İP-14, XP-6):** seçilemeyen seçenek gizlenmez, nedeniyle görünür: zemin `surfaceVariant`,
  1 px `border` kenar, başlık ve açıklama `textDisabled`; altında `textSecondary` satır: 20 `info` + neden ("Eşik kuralı
  zaten var; değiştirmek için onu düzenleyin."). Neden okunur kalır (kontrast `textSecondary` / `surfaceVariant`).
  Kart `aria-disabled="true"`, neden `aria-describedby` ile bağlı; ok tuşları onu atlar. %130'da neden alt satırlara iner.
- **Açılır liste (select):** metin kutusu görünümü + sağda `expand_more`; açılan liste `surface`, `shadowOverlay`,
  satır 48, seçili satırda `check`.
- **Segment (seçenek grubu):** 2-4 eşit seçenek yan yana (ST-2 yazı boyutu; "Evet / Hayır"): ortak
  `outline` kenar, seçili parça `primaryContainer` + `check`; 48 yükseklik. **Tam genişlik hâli (İP-31, ST-2):** üç ya da
  dört parça bütün satırı eşit paylaşır, söz ortalanır ve sığmazsa alt satıra iner (375'te %130'da "Çok büyük").

### 7.10 Adımlı form (SV-1)

- Üstte adım göstergesi: "Adım 2 / 6 · Aktivite düzeyi" (`labelLarge`) ve altında 6 parçalı çubuk (biten `primary`,
  şimdiki `primary` çerçeveli, gelecek `surfaceVariant`). Telefonda yalnız metin + çubuk; masaüstünde parçaların altında
  adım adları (`caption`).
- Altta "Geri" (çerçeveli) ve "İleri" (ana); son adımda "Kaydet". Her adım kendi alanlarını doğrular; hata varsa
  ilerlemez ve § 7.8 kuralları geçerlidir.
- Adım değişince odak yeni adımın başlığına gider; başlık `h2`.

### 7.11 Vücut bölgesi seçici (SV-1)

- Basit, süssüz bir insan silueti (önden): baş, gövde, kollar, bacaklar düz şekiller; renk `surfaceVariant` dolgu,
  `outline` kenar. Seçilebilir dört bölge: boyun, omuz (iki omuz tek seçenek), bel, diz (iki diz tek seçenek).
- Seçili bölge `primary` dolgu %100 + yanında etiket; seçili olmayan bölge `outline` kesik kenar.
- **Siluetin yanında (telefonda altında) aynı dört seçenek onay kutusu listesi olarak durur:** asıl erişilebilir
  denetim listedir; silüet tıklaması listeyi değiştirir. En az bir bölge zorunlu (KAPSAM § 6).
- Erişilebilirlik: silüet `aria-hidden`; liste `<fieldset>` + `<legend>` "Ağrınız nerede?".

### 7.12 0-10 ölçeği (EX-2)

- 11 düğme (0-10), her biri en az 48 yükseklik, `outlineWidth` `outline`, `radiusSmall`, `labelLarge`, eşit
  genişlikte rakam. Seçili: `primary` dolu + `onPrimary`. Altında uçların anlamı (`caption`): ağrıda "0 hiç yok" /
  "10 dayanılmaz", zorlukta "0 çok kolay" / "10 yapamadım".
- Dar alanda (< 35 em) iki satır: 0-5 ve 6-10. Düğmeler arası 4 (iki satırda 6): düğmeler 48 olduğu için WCAG
  2.5.8'in aralık şartı (24'ten küçük hedefler) gerekmez; tek satır ancak 568 genişlikte sığar.
- Eşik uyarısı (K-13): seçilen değer eşiğe ulaşırsa ölçeğin hemen altında `warning` uyarı kutusu: **"7 ve üstü planınızı
  durdurur."** "Kaydederseniz plan askıya alınır; anketi güncelleyip yeniden değerlendirme istemeniz gerekir." (Sayı
  kuraldan gelir.)
- Erişilebilirlik: `RadioGroup` ("Ağrı"), ok tuşlarıyla değişir; uyarı `aria-live="polite"`.

### 7.13 Egzersiz kartı (TD-1)

- Kart (§ 7.4) içinde: solda 48 × 48 simge kutusu (`surfaceVariant`, `radiusSmall`, simge `icon`), sağda ad
  (`titleMedium`), "Bel · Kolay" (`bodyMedium` `textSecondary`), set × tekrar (`number`, eşit genişlikte rakam).
- Alt satır duruma göre:
  - Sıradaki: ana düğme "Başla" + "Video 0:45" (`textSecondary`).
  - Bekleyen: çerçeveli düğme "Başla".
  - Yapıldı: "Yapıldı" rozeti + "Ağrı 2 · Zorluk 3".
  - Yapılmadı (geçmiş gün): "Yapılmadı" rozeti + metin düğme "Şimdi işaretle" (plan bitene kadar, K-12).
  - Kilitli (K-17): `warningContainer` şerit: `lock` + "Bu egzersiz uzman incelemesinde, şimdilik yapmayın."; düğme
    yok.
- Bugün'den egzersiz detayına en çok 3 etkileşim (GŞÖA § 6.7): "Başla" detay sayfasını açar (1 tıklama).

### 7.14 Hafta şeridi ve ilerleme çubuğu (TD-1)

- İlerleme çubuğu: yükseklik 12, `radiusFull`, zemin `surfaceVariant`, dolu kısım `primary`; altında "9 / 14
  egzersiz · %64" (`bodyMedium`). Erişilebilirlik: `role="progressbar"` + değer metni.
- Hafta şeridi: 7 gün yan yana, her gün kare kutu (en çok 44, `radiusSmall`) + altında gün adı (`caption`).
  Yapıldı: `successContainer` + `check` simgesi gün adının altında. Bugün: `primary` dolu. Dinlenme: `surfaceVariant`,
  kesik kenar + `bedtime`. Gelecek: `surface` + `outline` kenar. Kısmen yapıldı: gelecek görünümü + "2/4" (`caption`).
  Altında açıklama satırı (renkleri sözle anlatır).

### 7.15 Pencere (dialog)

Arkada `scrim`; pencere `surface`, `radiusLarge`, `shadowOverlay`, en çok 560 genişlik, iç boşluk 24; telefonda ekranın
altından yukarı tam genişlik, üst köşeler yuvarlak. Başlık `titleLarge`; sağ altta eylemler (telefonda tam genişlik, ana
eylem en altta). Odak pencerenin içinde kalır; Esc ve "Vazgeç" kapatır; kapanınca odak açan düğmeye döner. Geri
alınamaz eylemde (hesap silme) "Vazgeç" önce odaklanır.
**Uzun metinli pencere** (KVKK aydınlatma metni): başlık ve eylemler sabit, aradaki metin kendi içinde kayar (en çok
ekran yüksekliğinin %60'ı; telefonda %70), `bodyMedium`, satır en çok 680; metin alanı klavyeyle kaydırılabilsin diye
odaklanabilir (`tabindex="0"`). Tek eylem "Kapat" (çerçeveli); pencere onay vermez, onay kutusu formda kalır.

### 7.16 Bildirim (toast)

Kısa sonuç mesajı: "Kaydedildi.", "Egzersiz onaylandı." Zemin `inverseSurface`, yazı `onInverseSurface`, `radiusSmall`,
`shadowOverlay`, en çok 480; masaüstünde sağ altta, telefonda altta tam genişlik (kenarda 16). 5 sn sonra kaybolur,
üzerine gelince ya da odaktayken durur; eylem varsa (`inversePrimary` "Geri al") 10 sn. Hata ve risk bildirimle
söylenmez: uyarı kutusu kullanılır (§ 7.7). `role="status"`.

### 7.17 Panel kabuğu ve kenar menü (uzman, yönetici)

- Masaüstünde (≥ `bpDesktop`) solda 240 genişlik kenar menü: `surface`, sağ kenar `border`; üstte yazı-logo, altında
  menü öğeleri (48, simge + metin, seçili § 7.0), en altta "Ayarlar" (`settings`; tema ve yazı boyutu, ST-2; İP-31),
  kullanıcı adı ve rolü ("Uzman · Dr. Fzt. Elif Kara") ve "Çıkış yap".
- **Uzman menüsü** başlıksız: Planlar · Egzersizler · Klinik kurallar. **Yönetici menüsü** iki grup, her biri `caption`
  600 `textSecondary` başlıklı: önce "Yönetim" (Genel bakış · Kullanıcılar · Giriş kayıtları · İstatistik), sonra
  "İçerik" (Planlar · Egzersizler · Klinik kurallar). Her rol girişten sonra menüsünün ilk sayfasında açılır: uzman
  Planlar, yönetici Genel bakış (KAPSAM § 9.3; İP-03, 6 Aralık 2026).
- Daha dar ekranda kenar menü gizlenir; üstte 64 yükseklik çubuk: solda yazı-logo, sağda "Menü" düğmesi (§ 7.1 ile aynı
  panel). Panelde aynı öğeler alt alta, en altta "Ayarlar", ayırıcı çizgi, kullanıcı adı ve rolü, "Çıkış yap".
- Panelde K-28 şeridi yok (K-28 kullanıcı sayfaları içindir).
- İçerik alanı kenar boşluğu 32 (telefonda 16), en çok genişlik yok (tablolar geniş ekranı kullanır); form ve ayrıntı
  sayfaları kendi genişlik sınırlarını taşır (§ 7.27, § 7.28).
- Erişilebilirlik: `<nav aria-label="Panel menüsü">`; grup başlıkları liste başlığıdır (`aria-labelledby`), menü öğesi
  değildir.

### 7.18 Tablo (panel)

- Zemin `surface`, 1 px `border` kenar, `radiusMedium`. Başlık satırı `surfaceVariant`, `labelMedium` `textSecondary`,
  yükseklik 40. Satır 48, hücre yatay 16, satırlar arası 1 px `border`. Üzerine gelince satır `surfaceVariant`.
- İlk sütun kaydın adı ve bağlantısıdır (`primary`, 600): satırın tamamı tıklanmaz. Sayılar ve tarihler eşit genişlikte,
  sayılar sağa yaslı; sayı ve tarih hücresi satır atlamaz (dar tabloda ad sütunu alt satıra iner). Durum sütunu rozettir.
- **Değeri olmayan hücre (İP-14):** boş bırakılmaz, "—" yazılmaz: ne olduğunu söyleyen kısa söz `textSecondary` ile
  ("Başlamadı", "İncelenmedi"). Rozet değildir (ayrılmış durum rengi yok); kart listesinde de aynı söz.
- Dar tabloda (ör. %130 yazıda kenar menüyle) hücredeki rozetin metni iki satıra inebilir; tablo panelin dışına taşmaz.
- Sıralanabilir sütunda başlık düğmedir; yanında `arrow_upward` / `arrow_downward`, `aria-sort`.
- Dar ekranda (< `bpTablet`) tablo kart listesine döner: her satır bir kart (ad bağlantısı, ikinci satırda diğer
  sütunlar "Bel · Kolay · Sürüm 3", altta rozet).
- Boş tablo: § 7.21 boş blok tablonun yerinde.
- **Ayrıntı sayfası olmayan kayıt (İP-32):** ilk sütundaki ad düz yazıdır (`textPrimary` 600), bağlantı değildir; kart
  listesinde de. Aynı tabloda bağlantılı ve bağlantısız satır olabilir (Kullanıcılar: yalnız uzman satırı bağlantı).
- **Rozetin altında kısa neden (İP-32):** gerekiyorsa rozetin altında `caption` `textSecondary` bir söz ("Şifre yanlış");
  satır yüksekliği büyür. Kart listesinde rozetin yanında.

### 7.19 Filtre çubuğu

Tablonun üstünde: arama kutusu (`search`, en az 240), açılır listeler ("Bölge: Tümü"), durum çipleri (aralarında 8). Çip: yükseklik 40,
`radiusSmall`, `outlineWidth` `border`; seçili `primaryContainer` + `primary` kenar + `check`; sayısı yanında ("Onay
bekleyen · 2"). Filtre değişince tablo hemen güncellenir ve sayfa 1'e döner; seçili filtre adres çubuğunda da durur
(paylaşılabilir). Sonda "Filtreleri temizle" metin düğmesi (yalnız filtre varken).

### 7.20 Sayfalama

Tablonun altında: solda "1–20 / 128 egzersiz" (`bodyMedium` `textSecondary`), sağda önceki / sonraki ok düğmeleri ve
sayfa numaraları (40 × 40, `radiusSmall`, seçili `primary` dolu + `aria-current="page"`); çok sayfada "1 2 3 … 7".
Telefonda yalnız "Önceki" / "Sonraki" ve "Sayfa 1 / 7". Sayfa başına 20 satır. İlk sayfada önceki, son sayfada sonraki
ok pasiftir (§ 7.0); tek sayfa varsa yalnız sol yazı kalır.

### 7.21 Boş, yükleniyor, hata (GE-1)

- **Boş blok:** ortada 48 simge (`icon`), `titleMedium` başlık, bir cümle açıklama, bir eylem. Örnek: "Henüz planınız
  yok." / "Sağlık anketinizi doldurduktan sonra size özel 4 haftalık plan oluşturabilirsiniz." / "Plan oluştur".
- **Yükleniyor:** içeriğin şeklinde iskelet (`surfaceVariant` bloklar, köşeler bileşeninki gibi); 1 sn'den kısa
  sürede bir şey göstermez; hareket azaltılmışsa iskelet durağan. Ekran okuyucuya "Yükleniyor" (`aria-busy`).
- **Bağlantı hatası:** `danger` uyarı kutusu: "Bağlantı kurulamadı." "İnternet bağlantınızı kontrol edip tekrar deneyin."
  + "Tekrar dene" düğmesi.
- **Bekleme bloğu (PL-1):** sunucunun uzun süren işi (en çok 30 sn) için tam sayfa: ortada 48 dönen gösterge (`primary`,
  § 7.0 göstergenin büyüğü, kenar 4), altında `titleLarge` başlık ve `bodyLarge` açıklama; en çok 480 genişlik. 10 sn'den
  sonra ikinci satır çıkar (`textSecondary`). Kutu `role="status"` + `aria-live="polite"`; hareket azaltılmışsa gösterge
  dönmez, durağan halka kalır. Sahte ilerleme çubuğu ya da adım sayacı yok (sunucu adımı bildirmiyor).

### 7.22 Video çerçevesi ve sayaç (EX-1)

- Video 16:9, `radiusMedium`, zemin `surfaceVariant` (yüklenirken), en çok 720 genişlik. Kendiliğinden döner, sessiz,
  denetimler altında: "Durdur" / "Oynat" düğmesi (çerçeveli) + süre. Altta K-28 iki satır (§ 7.2).
- Yanında (telefonda altında) set × tekrar `display` ile ("3 × 12"), altında "tekrar" (`bodyLarge`).
- Sayaç (süreli egzersizde): `display` ile "0:30", altında "Başlat" / "Duraklat" ana düğme ve "Sıfırla" metin düğmesi;
  bitince sesli uyarı yok, yazı "Süre doldu" + `check_circle`.
- Adımlar numaralı liste, `bodyLarge`, satır en çok 680.
- Sayfa altında ana düğme "Tamamladım" (`check`) → § 7.12 penceresi.

### 7.23 Seçenekli pencere içeriği: "Nasıldı?" (EX-2)

§ 7.15 penceresinde, ama en çok 640 genişlik (0-10 ölçeği tek satıra 48'lik düğmelerle ancak 568'de sığar; daha dar
olunca iki satıra iner, § 7.12): başlık "Köprü kurma nasıldı?", "Ağrı" ölçeği, gerekirse eşik uyarısı, "Zorluk" ölçeği, not alanı
(isteğe bağlı, 500), eylemler "Vazgeç" (metin) ve "Kaydet" (ana). İkisi de seçilmeden "Kaydet" basılırsa § 7.8 hata
özeti.

### 7.24 Profil dairesi

40 daire, `surfaceVariant` zemin, `textPrimary` baş harfler (`labelLarge`). Bağlantıdır (Profil sayfası).

### 7.25 Plan gün kartı (PL-4)

- Kart (§ 7.4, iç boşluk 16): başlık satırı gün adı ve tarih ("Pazartesi · 22 Mart", `titleMedium`) ve sağda egzersiz
  sayısı ("4 egzersiz", `bodyMedium` `textSecondary`). Altında her egzersiz bir satır: ad (`bodyLarge`), "Bel"
  (`textSecondary`) ve sağa yaslı set × tekrar ya da süre (`labelLarge`, eşit genişlikte rakam); satırlar arası 1 px
  `border`, satır en az 48.
- Dinlenme günü: aynı kart, zemin `surfaceVariant`, kenar `outlineWidth` kesik `outline` (hafta şeridiyle aynı dil),
  başlığın yanında "Dinlenme" rozeti (§ 2.3); satır yok.
- Kartlar en az 20 rem (Normal'de 320) genişlikte sütunlara dizilir: telefonda alt alta, tablette iki, masaüstünde üç
  sütun; %130 yazıda masaüstünde iki sütun (gün sırası soldan sağa, yukarıdan aşağı; İP-22'de sabit kırılma noktalarının
  yerine geldi, satır durumu dar kartta sığsın diye). Liste `<ol>`; her kart `<li>`, başlık `h3`.
- **Satır durumu (PL-5, İP-22):** planı yürüyen kullanıcıya her satır durumunu söyler. Solda 24 simge sütunu (durum
  renginde; simgesi olmayan durumda boş kalır, adlar hizalı durur), ortada ad (`bodyLarge`) ve altında ikinci satır
  (`bodyMedium`): bölge `textSecondary` + " · " + durum sözcüğü (durum renginde, 600), sağda doz. İkinci satır dozun
  altına da uzanır (dar kartta ve %130 yazıda ad daha az kırılır).

  | Durum | Simge | İkinci satır | Ne zaman |
  |-------|-------|--------------|----------|
  | Yapıldı | `check` `success` | "Bel · **Yapıldı** · Ağrı 2, Zorluk 3" | geçmiş gün ve bugün |
  | Yapılmadı | `remove` `neutral` | "Boyun · **Yapılmadı**" | yalnız geçmiş gün |
  | Bekliyor | — | "Bel · Bekliyor" (`textSecondary`) | yalnız bugün |
  | Kilitli (K-17) | `lock` `warning` | "Boyun · **Uzman incelemesinde**" | her gün |
  | Gelecek | — | "Bel" | gelecek gün |

  "Ağrı 2, Zorluk 3" `textSecondary`; dar alanda ikinci satır alt satıra iner, doz kesilmez.
- **Tıklanır satır (PL-5):** aktif planda bugünün ve geçmiş günlerin satırı bağlantıdır (`<a>`; bütün satır tek hedef,
  en az 48): sağ uçta `chevron_right` (`icon`), üzerine gelince `surfaceVariant` zemin, odak halkası satırın çevresinde.
  Gelecek günün satırı, askıdaki ve geçmiş plandaki satırlar bağlantı değildir ve ok taşımaz (K-12: gelecek gün
  işaretlenmez). Erişilebilir ad satırın tamamıdır: "Köprü kurma, 7 Nisan, bekliyor". Bu, § 7.4 "tıklanabilir kart yok"
  kuralının istisnası değildir: kart değil, kartın içindeki satır bağlantıdır.
- **Başlık sayacı:** geçmiş günde ve bugün "3 / 4 yapıldı", gelecek günde "4 egzersiz" (`bodyMedium` `textSecondary`);
  kilitli egzersiz sayılmaz ("3 / 3 yapıldı", K-17).
- **Bugün kartı:** kenar 2 px `primary`; başlığın yanında "Bugün" rozeti (§ 2.3, `radio_button_checked`). Rozet asıl
  işarettir (yüksek kontrastta bütün kenarlar zaten 2 px).
- **Panel hâli (XP-2, İP-14):** uzman kullanıcının planını aynı kart ve satır durumlarıyla okur, ama satırlar bağlantı
  değildir (ok yok, üzerine gelme yok). Kullanıcının notu olan satırın altında, adla aynı hizada `bodyMedium` satır:
  "Not:" (600 `textSecondary`) + tırnak içinde not (`textPrimary`); uzun not alt satıra iner, kesilmez. Henüz başlamamış
  (onay bekleyen) planda başlık tarih yerine gün sırasıdır ("1. gün", "2. gün"), bugün kartı yoktur.

### 7.26 Özet listesi (SV-1)

- Anketin son adımında verilen cevaplar: kart (§ 7.4) içinde `<dl>`; her satır soru (`labelLarge` `textSecondary`),
  cevap (`bodyLarge`) ve sağda "Düzenle" metin bağlantısı (`edit`), satırlar arası 1 px `border`, satır en az 48.
- "Düzenle" o adıma götürür; adım bitince "İleri" yerine "Özete dön" ana düğmesi çıkar. Bağlantının erişilebilir adı
  "Boy ve kiloyu düzenle" gibi tam adı söyler.
- Telefonda soru üstte, cevap altında, "Düzenle" sağ üstte.
- **Salt okunur hâli (panel ayrıntı sayfası, İP-03):** aynı `<dl>`, "Düzenle" bağlantısı yok; satır iç boşluğu 10, en
  az yükseklik yok; cevap `bodyMedium`. Kartın üstünde `titleMedium` başlık ("Bilgiler"). Değer yoksa "—" değil, söz:
  "Yok".

### 7.27 Ayrıntı sayfası (panel)

Bir kaydı (egzersiz, plan, klinik kural, kullanıcı) değiştirmeden okumak ve onunla ilgili kararı vermek için.
- Yukarıdan aşağı: geri bağlantısı (§ 7.3) listenin adıyla ("Egzersizler"; liste filtreleri adreste durduğu için
  geri dönünce korunur) · **ayrıntı başlığı** · gerekiyorsa durum kutusu (§ 7.7) · gövde.
- **Ayrıntı başlığı:** `headline` ad (`h1`) + durum rozeti (§ 2.3); altında `bodyMedium` `textSecondary` açıklama satırı
  ("Bel · Orta · Sürüm 2"). Eylemler 44 em ve üstünde başlığın sağında, altında başlığın altında; aralarında 8. En çok bir
  ana düğme (o durumda beklenen karar: onay bekleyen egzersizde "Onayla"); "Düzenle" çerçeveli; geri alınabilir ama
  kullanıcıları etkileyen eylem ("Onayı kaldır") çerçeveli ve önce pencereyle sorulur (§ 7.15).
- **Gövde:** 56 em ve üstünde iki sütun (`1fr` + 20 rem): solda kaydın asıl içeriği (video, adımlar), sağda bilgi
  kartları (§ 7.26 salt okunur); kartlar arası 12. 56 em altında tek sütun, asıl içerik önce.
- Yetkisi olmayan rol eylemi görmez (yönetici "Onayla"yı görmez); gerekiyorsa açıklama satırı nedenini söyler
  ("Onaylamayı yalnız uzman yapabilir.").
- Kararın sonucu bildirimle söylenir (§ 7.16, "Egzersiz onaylandı."); rozet ve bilgi kartı hemen güncellenir.
- Erişilebilirlik: başlık `h1`, kartların başlığı `h2`; sayfa açılınca odak `h1`'de.

### 7.28 Form sayfası (panel)

Bir kaydı eklemek ya da düzenlemek için uzun form (egzersiz, klinik kural, uzman hesabı).
- Yukarıdan aşağı: geri bağlantısı (düzenlemede kaydın adı, eklemede listenin adı) · sayfa başlığı (§ 7.3; "Egzersizi
  düzenle", açıklama "Köprü kurma · Sürüm 2") · gerekiyorsa bilgi ya da uyarı kutusu (§ 7.7) · hata özeti (§ 7.8) ·
  bölümler · eylemler.
- Form en çok 680 genişlik, sola yaslı (panelin içerik alanında); alanlar formun tam genişliğinde, kısa sayı alanları
  kendi genişliğinde (§ 7.8 sayı aralığı).
- **Bölüm:** `titleLarge` başlık (`h2`) + alanları; bölümler arası 32, alanlar arası 20 (§ 4.1). Bölüm başlığı bir
  sözcük grubu ("Temel bilgiler", "Doz sınırları").
- **Eylemler** formun sonunda: "Vazgeç" (metin) ve "Kaydet" (ana); 44 em ve üstünde sağa yaslı yan yana, altında alt
  alta ve tam genişlik, ana üstte (§ 7.5). Çubuk sayfaya yapışmaz. "Kaydet" hiç pasif değildir; hata § 7.8 özetiyle.
- **Kaydedilmemiş değişiklik:** form değiştiyse sayfadan her çıkışta ("Vazgeç", geri bağlantısı, menü, tarayıcının geri
  tuşu) § 7.15 pencere: başlık "Değişiklikler kaydedilmedi", metin "Çıkarsanız bu sayfada yazdıklarınız silinir.",
  eylemler "Sayfada kal" (çerçeveli, önce odaklanır) ve "Kaydetmeden çık" (tehlikeli). Sekme kapanırken tarayıcının
  kendi uyarısı çıkar. Form değişmediyse pencere yok (KAPSAM § 9.3).
- Kaydedince kaydın ayrıntı sayfasına dönülür ve bildirim çıkar (§ 7.16).
- Erişilebilirlik: her bölüm `<section aria-labelledby>`; birden çok seçenekli alan `<fieldset>` + `<legend>`.

### 7.29 Hafta değiştirici (PL-5)

- § 7.9 segment, etiket "Hafta": "1. hafta" · "2. hafta" · "3. hafta" · "4. hafta"; telefonda tam genişlik, dört eşit
  parça; 30 em altında (375'te %130 yazı) 2 × 2 ızgara; 44 em ve üstünde kendi genişliğinde, sola yaslı. PL-4'teki hafta seçici aynı bileşendir (özet satırı olmadan).
- Altında **özet satırı:** `titleMedium` tarih aralığı ("5 – 11 Nisan") ve yanında (sığmazsa altında) `bodyMedium`
  `textSecondary` "20 egzersizden 8'i yapıldı" (gelecek haftada "Henüz başlamadı"; kilitli egzersizler sayılmaz).
- Varsayılan hafta: aktif ve askıdaki planda bu hafta, geçmiş planda son hafta. Hafta değişince gün kartları değişir,
  sayfa kaymaz, odak segmentte kalır; seçili hafta adreste durur (`?hafta=3`, geri tuşu ve paylaşım için).
- Erişilebilirlik: `RadioGroup` "Hafta", ok tuşlarıyla; özet satırı `aria-live="polite"`.

### 7.30 Geçmiş plan satırı (PL-5)

- Kart (§ 7.4, iç boşluk 0) içinde liste (`<ul>`); her satır bir bağlantı (`<a>`, en az 56, iç boşluk 12 × 20), satırlar
  arası 1 px `border`, üzerine gelince `surfaceVariant`. Yeniden eskiye sıralı. Kartın üstünde `h2` `titleLarge`
  "Geçmiş planlar".
- Satır: solda tarih aralığı (`labelLarge` `primary`, "22 Mart – 18 Nisan 2027") ve altında `bodyMedium` `textSecondary`
  "80 egzersizin 72'si yapıldı (%90)"; sağda durum rozeti (§ 2.3 "Tamamlandı" ya da "Sonlandırıldı") ve `chevron_right`.
  Dar alanda rozet ikinci satırın altına iner.
- Erişilebilir ad: "22 Mart – 18 Nisan 2027 planı, tamamlandı, 80 egzersizin 72'si yapıldı".

### 7.31 Adım listesi (PL-6)

- Sırayla yapılacak birkaç adım (PL-6: anketi güncelle → yeniden değerlendir). `<ol>`; her adımda solda 32 daire ve
  sağda içerik; daireler arası 2 px `border` dikey çizgi; adımlar arası 20.
- Daire: **şimdiki** `primary` dolu + `onPrimary` sayı (`labelLarge`) · **biten** `successContainer` + `check` `success`
  (yüksek kontrastta 2 px `success` kenar) · **açılmamış** `surface` + `outlineWidth` `outline` kenar + `textSecondary`
  sayı.
- İçerik: başlık `titleMedium`, açıklama `bodyMedium` `textSecondary` (satır en çok 680), sonra durum ya da eylem:
  - şimdiki adım: eylem düğmesi (§ 7.5; sayfanın ana eylemi);
  - biten adım: `success` `check_circle` + "Bugün 10:12'de güncellendi." ve gerekirse metin düğme;
  - açılmamış adım: eylem **görünmez**; yerine `textSecondary` cümle "Önce 1. adımı tamamlayın." (K-14).
- Erişilebilirlik: şimdiki adımda `aria-current="step"`; biten adımın dairesi "tamamlandı", açılmamış adımınki
  "henüz açılmadı" diye okunur (gizli metin).

### 7.32 Değişiklik listesi (PL-6)

- Yeniden değerlendirmede plana ne olduğunu söyler. Kart (§ 7.4) içinde `h2` `titleMedium` "Planınızdaki değişiklikler"
  ve liste; satırlar arası 1 px `border`, satır en az 48.
- Satır: egzersiz adı (`bodyLarge` 600); altında eski ve yeni doz: "3 × 12 tekrar" (`bodyMedium` `textSecondary`) +
  `arrow_forward` (`icon`, 20) + "2 × 8 tekrar" (`labelLarge` `textPrimary`); sonra `caption` `textSecondary` "Kalan 7
  gün". Plandan çıkarılan egzersizde ok ve yeni doz yerine `remove` `neutral` + "Plandan çıkarıldı".
  Üstü çizili yazı kullanılmaz (okunurluk).
- Erişilebilirlik: ok gizli; satır "Köprü kurma: 3 × 12 tekrar yerine 2 × 8 tekrar, kalan 7 gün" diye okunur (gizli
  metin "yerine").
- **Panelde (XP-8, İP-14):** aynı liste, onay bekleyen kural sürümünün geçerli sürümden farkı için: başlık "Onay
  bekleyen değişiklik", satır adı değerin adı ("Zorluk eşiği"), eski → yeni değer ("9" → "8"); değişmeyen değer satır
  olmaz, listenin altında `caption` `textSecondary` "Diğer değerler aynı."; "Kalan … gün" yazısı yok.

### 7.33 Çizgi grafik (PR-1)

- Kart (§ 7.4) içinde, yukarıdan aşağı: `h2` `titleLarge` başlık, `bodyMedium` `textSecondary` açıklama, **açıklama
  satırı** (her seri: 24 genişlikte çizgi parçası + işareti + adı; eşik için kesik parça + "eşik"), çizim, sonra metin
  düğme "Tablo olarak göster" (`table`).
- **Çizim** SVG'dir (paket yok): kartın tam genişliği, yükseklik 240 (44 em altında 200). Dikey eksen 0-10, ızgara
  çizgileri 0, 5 ve 10'da 1 px `border`; eksen yazıları `caption` `textSecondary`, eşit genişlikte rakam. Yatay eksen
  yalnız egzersiz yapılan günler (dinlenme günü yok), etiket "22 Mar" biçiminde; 56 em altında her ikinci, 44 em altında her dördüncü gün yazılır (son gün hep yazılır).
- **Seriler:** Ağrı `chartPain`, 2 px çizgi, daire işaret (çap 8); Zorluk `chartDifficulty`, 2 px çizgi, kare işaret
  (8 × 8). Son noktanın sağında serinin adı (`caption` 600, serinin renginde): renk ayırt edilemese de çizgi okunur.
  Yüksek kontrastta çizgiler 3 px. Her gün bir nokta: o gün işaretlenen egzersizlerin ortalaması, bir ondalık.
- **Eşik çizgileri (K-13):** serisinin renginde 1,5 px kesik çizgi (6 / 4); çizimin sağ ucunda, çizginin hemen üstünde
  `caption` 600 serinin renginde "Ağrı eşiği 7", "Zorluk eşiği 9" (sayılar `ClinicalRule` verisinden). Açıklama
  satırında eşik parçası `textSecondary` ve metni "eşik (planı durduran değer)".
- **Yerleşim:** noktaların yatay ve dikey yeri yüzde olarak verilir (SVG `viewBox` ölçeklemesi yok); böylece çizgi, işaret
  ve yazı her genişlikte ve yazı boyutunda kendi ölçüsünde kalır. Çizimin solunda eksen yazısına 28, sağında seri adına
  60 boşluk.
- **Tablo hâli:** "Tablo olarak göster" çizimin yerine aynı verinin tablosunu açar: § 7.18 görünümü, sütunlar Gün · Ağrı ·
  Zorluk (sayılar sağa yaslı); üç kısa sütun olduğu için dar ekranda kart listesine dönmez. Düğme "Grafik olarak göster"
  (`show_chart`) olur. Seçim adreste durmaz.
- Hareket yok (çizim animasyonu yok). %130 yazıda çizim yüksekliği aynı kalır, yazılar büyür, etiketler seyrekleşir.
- Erişilebilirlik: SVG `role="img"` + özet `aria-label` ("Ağrı 3,8'den 2,0'a, zorluk 5,0'dan 3,0'a indi; 13 egzersiz
  günü."); tablo verinin asıl erişilebilir hâlidir; düğme `aria-pressed` değil, metni değişen düğmedir.

### 7.34 Uzman kararı kartı (XP-2)

Uzmanın plan hakkındaki kararı (K-19: uygun / uygun değil + not; karar planı değiştirmez). Plan inceleme sayfasının
sağ sütununda ilk kart (§ 7.27 gövdesi); 56 em altında § 7.27 gibi planın altında, bilgi kartlarından önce (uzman önce
planı okur, sonra karar verir; okuma ve odak sırası görünen sırayla aynı kalır).
- Kart (§ 7.4, iç boşluk 16) içinde `h2` `titleMedium` "Uzman kararı".
- **Karar yok (uzman):** `labelLarge` soru "Bu plan bu kullanıcı için uygun mu?" ve § 7.9 segment iki parça, kartın tam
  genişliğinde: "Uygun" / "Uygun değil" (seçilene kadar ikisi de seçisiz; renk ancak kayıttan sonra rozetle gelir).
  Altında not (§ 7.8 çok satırlı, isteğe bağlı, 500 sayaçlı; yardım "Kullanıcı bu notu görmez."), `caption`
  `textSecondary` "Karar planı değiştirmez." ve tam genişlik ana düğme "Kararı kaydet".
- **Karar verildi:** § 2.3 rozeti ("Uygun" `thumb_up` / "Uygun değil" `thumb_down`), altında `bodyMedium`
  `textSecondary` "Dr. Fzt. Elif Kara · 7 Nisan 2027, 09:40"; not varsa "Not" (`labelMedium` `textSecondary`) ve metni
  (`bodyMedium`), yoksa `textSecondary` "Not yazılmadı."; tam genişlik çerçeveli düğme "Kararı değiştir" (`edit`).
- **Değiştirirken:** soru, segment ve not dolu; eylemler "Vazgeç" (metin) ve "Kaydet" (ana), yan yana sağa yaslı (sığmazsa
  alt alta, ana üstte).
- **Hata:** kısa form, hata özeti yok: § 7.8 alan hatası segmentin altında ("Uygun ya da Uygun değil seçin.") ya da notun
  altında ("Not en çok 500 karakter olabilir."); odak ilk hatalı alana gider.
- **Diğer kararlar:** kartın altında 1 px `border` ayırıcıdan sonra `h3` `labelMedium` `textSecondary` "Diğer uzmanların
  kararları"; her karar bir satır: rozet + "Fzt. … · tarih" ve varsa notu. Yönetici kendi kararını vermez: soru ve
  segment yerine `textSecondary` "Karar vermeyi yalnız uzman yapabilir.", başlık "Uzman kararları"; hiç karar yoksa
  "Henüz uzman kararı yok."
- Kaydediliyor § 7.0; kayıttan sonra bildirim "Karar kaydedildi." ve odak kartın başlığına gider.
- %130'da segment iki parça kalır, uzun söz alt satıra iner; kart tek sütunda tam genişliktir.
- Erişilebilirlik: `<section aria-labelledby>`; segment `RadioGroup` "Karar"; not `aria-describedby` ile yardıma bağlı.

### 7.35 SUS 1-5 ölçeği (SU-1)

On maddelik kullanılabilirlik anketinin bir maddesi; § 7.12 ölçeğinin 5 düğmeli kardeşi.
- **Madde kartı** (§ 7.4, iç boşluk 16 × 20): üstte madde metni `bodyLarge` 600, başında numarası ("4. Bu sistemi
  kullanabilmek için…"); altında 5 düğme (1-5) bir satırda, en çok 22 rem genişlikte eşit paylaşılır (her biri en az 48,
  aralarında 6); altında uçların anlamı (`caption` `textSecondary`): solda "1 Hiç katılmıyorum", sağda "5 Tamamen
  katılıyorum" (sözler SUS-TR'den, KAPSAM § 7). Düğmeler § 7.12 gibi: `outline` kenar, seçili `primary` dolu.
- Hiçbir düğme önceden seçili değildir; seçim değiştirilebilir. Beş düğme 375'te %130'da da tek satırdır (her biri ≥ 48);
  uç sözleri sığmazsa kendi taraflarında alt satıra iner.
- **Hata:** gönderimde boş kalan maddenin kartı 2 px `danger` kenar alır, düğmelerin altında § 7.8 alan hatası
  ("Bir seçenek seçin."); formun üstünde § 7.8 hata özeti, bağlantı adı "Soru 4".
- Kartlar alt alta, aralarında 12; sayfa SV-1 gibi en çok 680 genişlik.
- Erişilebilirlik: kart `role="radiogroup"`, `aria-labelledby` madde metnine, `aria-describedby` uç sözlerine bağlı; ok
  tuşları seçimi değiştirir; düğmenin adı "1, Hiç katılmıyorum" … "5, Tamamen katılıyorum", aradakiler yalnız rakam.

### 7.36 Tanıtım sayfası (LA-1)

Giriş yapmamış birine ne olduğunu, nasıl çalıştığını ve neden güvenli olduğunu anlatıp kayda götüren tek sayfa.
- **Kabuk:** giriş yapılmamış üst çubuk (§ 7.1; sağda "Giriş yap" çerçeveli) ve K-28 şeridi (§ 7.2). İçerik en çok 1120,
  ortada; kenar 16 (44 em ve üstünde 32). Bölümler arası 48. Yönlendirme: giriş yapmış biri gelirse rolünün açılış sayfası.
- **Açılış bölümü:** 56 em ve üstünde iki sütun (`1fr` + 26 rem, arası 48, dikeyde ortalı); altında tek sütun, önizleme
  metinden sonra. Sol: `h1` (44 em ve üstünde `display` 40 / 48 800, altında `headline`; sayfanın tek `display` başlığı) ·
  `bodyLarge` açıklama (satır en çok 680) · `bodyMedium` `textSecondary` kısa bilgi satırı ("Ücretsiz · Reklam yok · 18 yaş
  ve üstü") · eylemler "Kayıt ol" (ana) ve "Giriş yap" (çerçeveli), aralarında 12; 44 em altında alt alta tam genişlik.
- **Önizleme:** sitenin kendi bileşenleriyle çizilmiş küçük bir Bugün kartı (§ 7.4, `radiusLarge`): `caption` "Bugün",
  `titleMedium` "3. hafta, 3. gün", bir egzersiz satırı (ad + `number` doz), ilerleme çubuğu (§ 7.14) ve "Bu hafta %40".
  Fotoğraf, çizim ya da maske yok. Süs olduğu için `aria-hidden="true"` ve `inert`; tıklanmaz, odak almaz.
- **Adımlar ("Nasıl çalışır?"):** `h2` `headline` + `<ol>`; her adım bir kart (§ 7.4): solda üstte 32 daire (`primary` dolu,
  `onPrimary` sayı, § 7.31 "şimdiki" görünümü), `titleMedium` başlık, `bodyMedium` `textSecondary` açıklama. Kartlar
  `repeat(auto-fit, minmax(min(100%, 16rem), 1fr))`, aralarında 12.
- **Maddeler ("Güvenliğiniz için"):** `h2` `headline` + `<ul>`; her madde kartsız: solda 48 daire `primaryContainer` içinde
  24 simge `onPrimaryContainer`, sağda `titleMedium` başlık ve `bodyMedium` `textSecondary` metin. 44 em ve üstünde iki
  sütun, aralarında 24.
- **Uyarı:** § 7.7 bilgi kutusu, en çok 680.
- **Kapanış bölümü:** kart (§ 7.4, iç boşluk 24, ortada metin): `h2` `titleLarge`, `bodyMedium` `textSecondary` bir cümle,
  "Kayıt ol" (ana; § 7.5 istisnası).
- **Alt bilgi:** sayfanın tam genişliğinde `surfaceVariant` bant, üst kenar 1 px `border`, iç boşluk 24 × 16; `bodyMedium`
  `textSecondary` proje cümlesi; altında bağlantılar (§ 7.5, alt çizgili `primary`) yan yana, her biri en az 48 yüksek,
  sığmazsa alt satıra iner. `<footer>`; bağlantılar `<nav aria-label="Yasal metinler">`.
- Hareket yok. %130'da sütunlar erken tek sütuna iner; başlık sarar.
- Erişilebilirlik: `<header>`, `<main>`, `<footer>`; tek `h1`; her bölüm `<section aria-labelledby>`.

### 7.37 Yasal metin sayfası (AU-6)

Uzun hukuki metinleri (aydınlatma metni, açık rıza metni, gizlilik politikası) tek sayfada okumak.
- **Kabuk:** giriş yapılmamışsa § 7.1 giriş yapılmamış üst çubuk (sağda "Giriş yap"); kullanıcıysa kullanıcı kabuğu (menüde
  seçili öğe yok); uzman ya da yöneticiyse giriş yapılmamış üst çubuğun aynısı, sağdaki düğme "Panele dön". K-28 şeridi
  panel rolü dışında durur.
- **Üst:** sayfa başlığı (§ 7.3, `h1` "Yasal metinler", açıklama satırı) ve gerekiyorsa § 7.7 uyarı kutusu (taslak notu).
- **"Bu sayfada" listesi:** `<nav aria-label="Bu sayfada">`, başlık `labelMedium` `textSecondary`; bağlantılar alt alta, her
  biri en az 48, `bodyMedium`. Adresteki bölüm (`#gizlilik`) seçili görünür: solda 3 px `primary` çizgi, yazı `primary` 600,
  `aria-current="true"`. Seçim kaydırmayla değişmez (yalnız adres). 56 em ve üstünde solda 15 rem sütun, sayfayla birlikte
  kaymaz (`position: sticky`, üstten 16); altında başlığın altında, kart (§ 7.4) içinde.
- **Metin:** en çok 680. Her metin bir bölüm: `h2` `titleLarge` + altında `caption` `textSecondary` "Son güncelleme: …";
  alt başlık `h3` `titleMedium`; paragraf ve madde `bodyLarge` (18 / 28), paragraflar arası 12, madde işaretli liste. Bölümler
  arası 48 ve 1 px `border` üst çizgi. Bölüm başlığına atlanınca başlık üst çubuğun altında kalmaz (`scroll-margin-top` 16).
- %130'da ve 375'te tek sütun; uzun sözcük (adres) satır sonunda bölünür.
- Erişilebilirlik: bölümler `<section aria-labelledby>`; bağlantıyla gelince odak bölüm başlığına gider (`tabindex="-1"`).

### 7.38 Sayı kutusu (AD-1, AD-5)

Bir sayıyı adı ve kısa açıklamasıyla gösterir; panelde özet için.
- Kart (§ 7.4, panel iç boşluğu 16), yukarıdan aşağı: ad `labelLarge` `textSecondary` (`h2` ya da `h3`, sayfaya göre) ·
  değer `number` (28 / 34 800, eşit genişlikte rakam; yüzde "%90,3", binlik nokta "1.204") · `bodyMedium` `textSecondary`
  bir satır (bağlam ya da nasıl hesaplandığı) · varsa en altta metin bağlantısı (`chevron_right`, en az 48: "Planları gör").
- Kutular `repeat(auto-fit, minmax(min(100%, 15rem), 1fr))`, aralarında 12; aynı satırdakiler aynı yükseklikte, bağlantı
  dibe yaslı.
- Renk anlamı yok: değer yeşil ya da kırmızı olmaz, ok ya da eğilim simgesi yok.
- **Değeri yoksa** (ör. henüz incelenen plan yok): değerin yerinde `titleMedium` `textSecondary` söz ("Henüz yok"); açıklama
  satırı nedenini söyler. 0 bir değerdir ve yazılır.
- Erişilebilirlik: kutu `<section aria-labelledby>` (adı başlıktır); değer ve açıklama sırayla okunur.

### 7.39 Tarih aralığı süzgeci (AD-4)

Filtre çubuğunda (§ 7.19) tarihe göre süzmek.
- Açılır liste "Tarih: Son 7 gün" (§ 7.9): Bugün · Son 7 gün · Son 30 gün · Son 1 yıl · Tarih aralığı… Açılışta "Son 7 gün".
- "Tarih aralığı…" seçilince listenin hemen yanında (sığmazsa altında) iki alan çıkar: "Başlangıç" ve "Bitiş" (tarayıcının
  tarih alanı `<input type="date">`, her biri 11 rem, etiket üstte `labelMedium`), arada "–". Son seçili aralıkla dolu gelir.
  İkisi de geçerli olunca tablo güncellenir; adres `?tarih=2027-04-01..2027-04-07`.
- Sınırlar: en erken bugünden 1 yıl önce (kayıtlar 1 yıl saklanır, K-25), en geç bugün.
- **Hata** (§ 7.8 alan hatası, iki alanın altında; alanlar `danger` kenar): bitiş başlangıçtan önce → "Bitiş tarihi
  başlangıçtan önce olamaz."; 1 yıldan eski → "Kayıtlar 1 yıl saklanır; <tarih> ve sonrasını seçin." Hata varken tablo son
  geçerli sonucu gösterir.
- Erişilebilirlik: iki alan `<fieldset>` + gizli `<legend>` "Tarih aralığı"; hata `aria-describedby` ile iki alana bağlı.

### 7.40 Çubuk grafik (AD-5)

Birkaç kategorinin sayısını karşılaştırmak (plan durumları, SUS puan aralıkları); § 7.33 kartının kardeşi.
- Kart (§ 7.4) içinde: `h2` `titleLarge` başlık, `bodyMedium` `textSecondary` açıklama, çubuklar, metin düğme "Tablo olarak
  göster" (`table`; basınca § 7.18 tablosu, düğme "Grafik olarak göster" `show_chart`).
- **Satır:** ad (`bodyMedium` `textPrimary`; 44 em ve üstünde solda 12 rem sütun, altında çubuğun üstünde) · çubuk
  (yükseklik 20, `chartDifficulty` dolu, sağ uçta `radiusSmall`; uzunluğu satırların en büyüğüne göre yüzde) · çubuğun
  hemen sağında değer `labelLarge` eşit genişlikte rakam. Değer 0 ise çubuk çizilmez, değer çubuğun başında yazılır.
  Satır en az 40, satırlar arası 4. Zemin izi yok, eksen yok: değer yazıdır.
- Tek seri: renk yalnız çubuktur, anlam taşımaz (§ 2.5); durumların ayrılmış renkleri kullanılmaz. Yüksek kontrastta çubuk
  aynı renk, 2 px `textPrimary` kenarla.
- Satır sırası veri sırasıdır (durumlar § 2.3 sırasıyla, puan aralıkları yüksekten düşüğe).
- %130'da ad sütunu daralmaz, çubuk kısalır; 44 em altında ad üstte.
- Erişilebilirlik: satırlar `<ul>`; her satır "Aktif: 18" diye okunur (çubuk `aria-hidden`); tablo aynı verinin ikinci
  hâlidir.

### 7.41 Sonraya kalanlar

| Bileşen | Paket |
|---------|-------|
| Gerçek logo ve ad (tanıtım sayfası, kabuklar, sekme simgesi) | İP-37 (ad İP-40'tan önce) |

## 8. CSS'e aktarım (İP-06)

### 8.1 Dosyalar

- `web/src/styles/tokens.css`: `:root` açık değerler, `[data-theme="dark"]` koyu, `[data-theme="hc"]` yüksek kontrast;
  adlar § 2'deki kod adları (`--primary`, `--textSecondary`…). Punto, boşluk, köşe, hareket de burada (`--space16`,
  `--radiusMedium`, `--motionFast`, `--titleMedium-size`).
- `web/src/styles/fonts.css`: `@font-face` (Atkinson Hyperlegible Next 400/600/700/800, `woff2`, `font-display: swap`).
- `web/src/styles/base.css`: `html { font-size: var(--textScale) }`, gövde, odak halkası, `prefers-reduced-motion`.
- Bileşen stilleri CSS Modules (`Button.module.css`); yalnız `var(--…)` kullanır, ham renk yazmaz.

### 8.2 Tema ve yazı boyutu

- `<html data-theme="light|dark|hc" data-text="100|115|130">`. "Sistem" seçiliyse kod `prefers-color-scheme`'e göre
  `light` ya da `dark` yazar ve değişikliği dinler. Seçim tarayıcıda (`localStorage`) saklanır, giriş yapınca hesapla
  eşlenmez (ilk sürüm).
- İlk boyamadan önce `index.html` içindeki küçük bir betik temayı yazar (açık temadan koyuya "parlama" olmasın).
- `[data-text="115"] { --textScale: 115% }`, `[data-text="130"] { --textScale: 130% }`.
- Kırılma noktaları uygulama kabuğunda `container-type: inline-size` ve `@container (min-width: 44em)` ile; `@media`
  kırılma noktası kullanılmaz (`@media`'daki `em` bizim yazı boyutu ayarımızı görmez).
- `@media (forced-colors: active)`: kenarlar ve odak `CanvasText` / `Highlight` sistem renkleriyle; durumlar simge ve
  metinle okunmaya devam eder.

### 8.3 Bileşen → kod

| Bileşen | `react-aria-components` | Bizim bileşen (`web/src/components/`) |
|---------|------------------------|-------------------------------------|
| Düğme (§ 7.5) | `Button` | `Button` (`variant`: primary, outline, text, danger; `size`: md, sm) |
| Bağlantı | `Link` (+ React Router) | `TextLink` |
| Üst çubuk, telefon menüsü (§ 7.1) | `Button` + `Disclosure` / kendi `aria-expanded` | `UserShell`, `TopBar`, `MenuPanel` |
| Panel kabuğu (§ 7.17) | — | `PanelShell`, `SideNav` |
| K-28 şeridi (§ 7.2) | — | `DiagnosisNotice` |
| Sayfa başlığı (§ 7.3) | `Heading` | `PageHeader` |
| Kart (§ 7.4) | — | `Card` |
| Rozet (§ 7.6) | — | `StatusBadge` (`status`: § 2.3 adları) |
| Uyarı kutusu (§ 7.7) | — | `Alert` (`tone`: info, warning, danger, success) |
| Metin kutusu, alan hatası (§ 7.8) | `TextField`, `Label`, `Input`, `TextArea`, `FieldError`, `Text slot="description"` | `TextField`, `PasswordField`, `NumberField` |
| Hata özeti (§ 7.8) | — | `ErrorSummary` |
| Onay kutusu, radio, seçim kartı (§ 7.9) | `Checkbox`, `RadioGroup`, `Radio` | `Checkbox`, `RadioGroup`, `ChoiceCard` |
| Açılır liste (§ 7.9) | `Select`, `Popover`, `ListBox` | `Select` |
| Segment (§ 7.9) | `ToggleButtonGroup`, `ToggleButton` | `Segmented` |
| Adımlı form (§ 7.10) | — | `Stepper` |
| Vücut bölgesi seçici (§ 7.11) | `CheckboxGroup` | `BodyRegionPicker` |
| 0-10 ölçeği (§ 7.12) | `RadioGroup` | `ScaleInput` |
| Egzersiz kartı, hafta şeridi (§ 7.13-7.14) | `ProgressBar` | `ExerciseCard`, `WeekStrip` |
| Pencere (§ 7.15, § 7.23) | `Modal`, `Dialog`, `Heading` | `Dialog`, `FeedbackDialog` |
| Bildirim (§ 7.16) | `ToastRegion`, `Toast`, `ToastQueue` | `toast()` |
| Tablo (§ 7.18) | `Table`, `TableHeader`, `Column`, `TableBody`, `Row`, `Cell` | `DataTable` (dar ekranda kart listesi) |
| Filtre, sayfalama (§ 7.19-7.20) | `SearchField`, `ToggleButton` | `FilterBar`, `Pagination` |
| Boş, yükleniyor, hata (§ 7.21) | — | `EmptyState`, `Skeleton`, `ErrorState` |
| Video ve sayaç (§ 7.22) | `Button` | `ExerciseVideo`, `Timer` |
| Tarih alanı (§ 7.8) | `DateField` kullanılmaz: üç yerel `<select>` + `Label`, `Group` | `DateParts` |
| Bekleme bloğu (§ 7.21) | `ProgressBar` (`isIndeterminate`) | `WaitBlock` |
| Plan gün kartı, özet listesi (§ 7.25-7.26) | — | `PlanDayCard`, `AnswerSummary` |
| Geri bağlantısı (§ 7.3) | `Link` | `BackLink` |
| Sayı aralığı (§ 7.8) | `NumberField` × 2, `Label`, `Group` | `RangeField` |
| Ayrıntı sayfası, salt okunur liste (§ 7.27, § 7.26) | `Heading` | `DetailHeader`, `InfoList` |
| Form sayfası, kaydedilmemiş değişiklik penceresi (§ 7.28) | `Form`, `Modal`, `Dialog`; React Router'ın gezinmeyi durdurma kancası | `FormPage`, `UnsavedChangesDialog` |
| Gün kartı satırı, hafta değiştirici (§ 7.25, § 7.29) | `Link`, `ToggleButtonGroup` | `PlanDayCard` (satır durumu), `WeekSwitcher` |
| Geçmiş plan satırı (§ 7.30) | `Link` | `PastPlanList` |
| Adım listesi, değişiklik listesi (§ 7.31-7.32) | — | `StepList`, `ChangeList` |
| Çizgi grafik (§ 7.33) | `Button`; çizim kendi SVG'miz (grafik paketi yok) | `LineChart`, tablo hâli `DataTable` |
| Uzman kararı kartı (§ 7.34) | `Form`, `ToggleButtonGroup`, `TextArea` | `ReviewDecisionCard` |
| Pasif seçim kartı (§ 7.9), yeni sekme bağlantısı (§ 7.5) | `Radio` (`isDisabled`), `Link` | `ChoiceCard` (`disabledReason`), `TextLink` (`newTab`) |
| Tanıtım sayfası (§ 7.36) | `Link` | `LandingPage` (`Hero`, `StepCards`, `SafetyList`, `SiteFooter`) |
| Yasal metin sayfası (§ 7.37) | `Link`, `Heading` | `LegalPage`, `TocNav` |
| Sayı kutusu (§ 7.38) | `Heading`, `Link` | `StatTile` |
| Tarih aralığı süzgeci (§ 7.39) | `Select`, `Label`, `Group`; tarih alanları yerel `<input type="date">` | `DateRangeFilter` |
| Çubuk grafik (§ 7.40) | `Button`; çubuklar kendi CSS'imiz (grafik paketi yok) | `BarChart`, tablo hâli `DataTable` |

react-aria durum öznitelikleri CSS'de doğrudan kullanılır: `[data-focus-visible]`, `[data-hovered]`, `[data-pressed]`,
`[data-selected]`, `[data-disabled]`, `[data-invalid]`, `[data-expanded]`. Bileşen adları ve öznitelikler İP-06'da
kullanılan sürümün belgesiyle doğrulanır.
