# FizyoPlan — Sayfalar

> İP-02 çıktısı: çekirdek sayfalar (AU-1, AU-2, TD-1, SV-1, PL-1, PL-2, PL-3, PL-4, EX-1, EX-2), kullanıcı kabuğu ve
> genel durumlar (GE-1, GE-2). Görsel örnek: `design/ekranlar.html` (tıklanabilir, genişlik 375 / 768 / 1280; `.md` ile
> çelişirse `.md` kazanır).
> Bu belgede "§ 7.x" tasarım dilinin (`design/tasarim-dili.md`) bölüm numarasıdır; bu belgenin kendi bölümü "bu belge § x"
> diye yazılır. Bütün renk, yazı, ölçü ve bileşenler tasarım dilinden gelir. Bu belgede olmayan bir sayfa ya da durum
> kodlanmaz; yenisi önce buraya eklenir (Fehmi onaylar). Sayfa kodları ve kurallar `docs/KAPSAM.md` § 9 ve § 4'ten.
> Tırnak içindeki Türkçe metinler kullanıcının göreceği metinlerdir; kodda `web/src/strings/` içine taşınır. Sonraki
> tasarım paketleri (İP-03 panel kalıpları, İP-14, İP-22, İP-31, İP-32) kendi sayfalarını bu belgeye ekler.

## 1. Ortak

### 1.1 Örnek veri

Bütün çerçeveler aynı kullanıcıyı gösterir: **Ayşe Yılmaz**, doğum tarihi 14 Mayıs 1974 (52 yaş), `ayse.yilmaz@ornek.com`.
Anket: boy 165 cm, kilo 72 kg, "Az hareketli", ağrı bölgeleri bel ve boyun, kronik rahatsızlık "Hiçbiri", belirti
"Hiçbiri", ameliyat "Hayır", travma "Hayır" → risk sonucu: plan alabilir (K-4).

**Anlar** (gün adları takvimden doğrulandı):

| An | Çerçeveler |
|----|-----------|
| 22 Mart 2027 Pazartesi, 10:00-10:15 | Kayıt (AU-1), anket (SV-1), plan isteği (PL-1 … PL-4), TD-1b/c/d/j |
| **7 Nisan 2027 Çarşamba, 09:30** (ana an) | TD-1a, e, f, h, k, l · EX-1 · EX-2 · AU-2 · GE |
| 9 Nisan 2027 Cuma | TD-1g (dinlenme günü) |
| 19 Nisan 2027 Pazartesi | TD-1i (plan tamamlandı) |

**Plan:** 22 Mart Pazartesi onaylandı (1. gün), 18 Nisan Pazar biter (28. gün, K-10). Haftalar Pazartesi başlar.
Egzersiz günleri Pzt, Sal, Çar, Per, Cmt (her gün aynı 4 egzersiz); Cum ve Paz dinlenme. Haftada 20, planda 80 egzersiz.

| Egzersiz | Bölge · zorluk | Video | 1. hafta | 2. hafta | 3. hafta | 4. hafta |
|----------|----------------|-------|----------|----------|----------|----------|
| Kedi-deve esnetmesi | Bel · Kolay | 0:40 | 2 × 8 tekrar | 2 × 10 tekrar | 2 × 10 tekrar | 3 × 10 tekrar |
| Köprü kurma | Bel · Orta | 0:45 | 2 × 10 tekrar | 3 × 10 tekrar | 3 × 12 tekrar | 3 × 12 tekrar |
| Çene içe çekme | Boyun · Kolay | 0:30 | 2 × 20 sn | 2 × 25 sn | 2 × 30 sn | 3 × 30 sn |
| Boyun yana esnetme | Boyun · Kolay | 0:35 | 2 × 15 sn | 2 × 20 sn | 2 × 20 sn | 2 × 25 sn |

**7 Nisan (3. hafta, 3. gün = 17. gün):** Pzt 5 Nisan 4/4, Sal 6 Nisan 3/4 (Çene içe çekme yapılmadı), Çar 7 Nisan
1/4 (Kedi-deve esnetmesi yapıldı: ağrı 2, zorluk 3). Bu hafta **8 / 20 egzersiz · %40**. Sıradaki: Köprü kurma.
Eşikler taslak: ağrı θa = 7, zorluk θz = 9 (K-13; `ClinicalRule` verisinden, kodda sabit değil).

Hesaplar: hafta yüzdesi = yapılan / haftada planlanan, tam sayıya yuvarlanır (8 / 20 = %40, 9 / 20 = %45, 11 / 20 = %55,
15 / 20 = %75). Plan sonu (TD-1i): 80 egzersizden 72'si yapıldı = %90 (K-20 D'nin kullanıcıya görünen hâli).

**Değişik cevaplar** (yalnız belirtilen çerçevelerde): PL-2a'da belirtiler adımında "Geceleri geçmeyen ağrı" seçili ve
ameliyata "Evet" denmiş. SV-1b'de boy 95 yazılmış, kilo boş. AU-1b'de doğum tarihi 30 Aralık 2009 (17 yaş), e-posta kayıtlı, şifre "ayse12".

### 1.2 Kabuk: üst çubuk ve "tanı koymaz" şeridi (§ 7.1, § 7.2)

- **Giriş yapılmış kullanıcı sayfaları** (TD, SV, PL, EX, GE): üst çubuk yazı-logo "FizyoPlan", menü **Bugün** `today` ·
  **Planım** `calendar_month` · **İlerleme** `show_chart` · **Profil** `person`, sağda profil dairesi "AY". 44 em altında
  "Menü" düğmesi ve aşağı açılan panel (§ 7.1). Site Bugün sayfasında açılır.
  Seçili menü öğesi: TD-1'de Bugün; EX-1'de Bugün (Bugün'den açılır); SV-1, PL-1 … PL-4 ve GE'de hiçbiri.
  Planım ve İlerleme İP-22'de (PL-5, PR-1), Profil ve profil dairesi İP-31'de (ST-1) tasarlanır; "Çıkış yap" Profil
  sayfasındadır (KAPSAM § 9 ST-1).
- **Giriş yapılmamış sayfalar** (AU-1, AU-2; çıkış yapmış kullanıcıda GE-2): § 7.1 "giriş yapılmamış" üst çubuğu.
  Yazı-logo tanıtım sayfasına gider (LA-1, İP-37; o gelene kadar giriş sayfasına).
- K-28 şeridi her iki kabukta da üst çubuğun altındadır: "FizyoPlan tanı koymaz, muayenenin yerini almaz." EX-1'de ikinci
  cümle videonun altındaki notta (bu belge § 9).
- İçerik genişliği: kullanıcı sayfaları en çok 1120 (SV-1 en çok 680), form sayfaları tek kart en çok 480 (§ 4.1).

### 1.3 Metin kuralları

- Tarih "7 Nisan Çarşamba" (başlıkta "Bugün, 7 Nisan Çarşamba"), gün kartında "Pazartesi · 22 Mart", hafta şeridinde
  kısa gün adı (Pzt Sal Çar Per Cum Cmt Paz). Yıl yalnız geçmiş planda ve plan aralığında yazılmaz (hep bu yıl).
- Set × tekrar "3 × 12 tekrar", süreli "2 × 30 sn"; büyük sayıda (EX-1) "3 × 12" + altında "tekrar".
- Yüzde işareti önde ("%40"); rakamlar eşit genişlikte.
- Hitap "siz"; ünlem yok; hata metni ne olduğunu ve ne yapılacağını söyler, hata kodu göstermez, yazılanı silmez.
- Bölge adları: Bel, Boyun, Omuz, Diz. Zorluk: Kolay, Orta, Zor.

### 1.4 Her sayfada geçerli

- **Yükleniyor:** veri 1 sn'de gelmezse içeriğin şeklinde iskelet (§ 7.21); kabuk ve K-28 şeridi hemen görünür.
- **Bağlantı / sunucu hatası:** içeriğin yerinde GE-1b ya da GE-1c kutusu; kabuk durur.
- **Oturum süresi doldu:** hangi sayfada olursa olsun AU-2d'ye gider; girişten sonra aynı sayfaya döner.
- **Dar ekran (375):** hiçbir metin kesilmez; uzun egzersiz adı alt satıra iner. Yatay kayma yok.
- **Yazı %130:** düzen `em` kırılma noktalarıyla daha erken tek sütuna iner (§ 4.4); 1280'de bile Bugün tek sütun
  olabilir, bu doğrudur.
- **Koyu ve yüksek kontrast tema:** aynı düzen; yüksek kontrastta rozet ve uyarı kutusu 2 px kenar alır (§ 2.3).
- **Klavye:** her düğme ve bağlantı sırayla odaklanır; sayfa açılınca odak `h1`'dedir; pencere açıkken odak içinde kalır.

## 2. AU-1 · Kayıt ol

**Görev:** Yetişkin bir kullanıcının hesap açıp sağlık verisinin işlenmesine açık rıza vermesi (an: ilk kez, çoğu
masaüstünde). Kurallar: K-1 (alanlar, 18 yaş, tek e-posta, şifre), KAPSAM § 6 (alan sınırları), § 8 (KVKK rızası).

### 2.1 Düzen (yukarıdan aşağı)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Üst çubuk | § 7.1 giriş yapılmamış | "FizyoPlan" · sağda "Giriş yap" (çerçeveli) |
| 2 | Şerit | § 7.2 | K-28 metni |
| 3 | Form kartı | § 7.4, en çok 480 | aşağıdaki öğeler |
| 3.1 | Başlık | `h1` `headline` | "Hesap oluşturun" |
| 3.2 | Açıklama | `bodyMedium` `textSecondary` | "FizyoPlan ücretsizdir. 18 yaşından büyükler kullanabilir." |
| 3.3 | Hata özeti (yalnız hatada) | § 7.8 | "N alanı düzeltin:" + alan bağlantıları |
| 3.4 | Ad, Soyad | § 7.8 metin kutusu | "Ad", "Soyad" (telefonda alt alta, 44 em üstünde de alt alta: kart dar) |
| 3.5 | Doğum tarihi | § 7.8 tarih alanı | "Doğum tarihi" · üç açılır liste "Gün" / "Ay" / "Yıl", ilk seçenek "Seçin"; yıl listesi 2009'dan 1927'ye (2027'de) |
| 3.6 | E-posta | § 7.8 | "E-posta" (`type=email`, `autocomplete=email`) |
| 3.7 | Şifre | § 7.8 şifre | "Şifre" · yardım "En az 8 karakter; harf ve rakam içersin." · "Göster" |
| 3.8 | Açık rıza | § 7.9 onay kutusu | "Sağlık verilerimin aydınlatma metninde anlatıldığı gibi işlenmesine açık rıza veriyorum." |
| 3.9 | Metin bağlantısı | § 7.5 bağlantı | "Aydınlatma metnini okuyun" → AU-1c |
| 3.10 | Ana düğme | § 7.5 ana, tam genişlik | "Hesap oluştur" |
| 3.11 | Alt satır | `bodyMedium` | "Hesabınız var mı? " + bağlantı "Giriş yapın" → AU-2a |

- Alanlar boş açılır; onay kutusu işaretsiz (rıza açık ve kendiliğinden olmalı). "Hesap oluştur" hiç pasif değildir.
- **Dokununca:** "Hesap oluştur" → doğrulama; hata yoksa AU-1d, sonra TD-1b ("Hesabınız oluşturuldu." bildirimi; hoş
  geldiniz e-postası gider, KAPSAM § 5) · "Giriş yap" / "Giriş yapın" → AU-2a · "Aydınlatma metnini okuyun" → AU-1c.
- **Hata metinleri** (alanın altında ve özette aynı):

| Alan | Durum | Metin |
|------|-------|-------|
| Ad / Soyad | boş | "Adınızı yazın." / "Soyadınızı yazın." |
| Ad / Soyad | 50'den uzun | "Ad en çok 50 karakter olabilir." / "Soyad en çok 50 karakter olabilir." |
| Doğum tarihi | bir liste boş | "Doğum tarihinin gününü, ayını ve yılını seçin." |
| Doğum tarihi | olmayan gün (31 Şubat) | "Bu ayda bu gün yok." |
| Doğum tarihi | 18 yaş altı (`ERR_AGE_RESTRICTED`; yıl listesi 18 yaşa izin verse de gün ve ay henüz dolmamış olabilir) | "FizyoPlan'ı 18 yaşından büyükler kullanabilir." |
| E-posta | boş / geçersiz | "E-posta adresinizi yazın." / "E-posta adresini ad@ornek.com biçiminde yazın." |
| E-posta | kayıtlı (`ERR_EMAIL_EXISTS`) | "Bu e-postayla bir hesap var. Giriş yapın ya da başka bir e-posta yazın." |
| Şifre | kurala uymuyor | "Şifre en az 8 karakter olmalı, harf ve rakam içermeli." |
| Açık rıza | işaretsiz | "Hesap açmak için açık rıza kutusunu işaretleyin." |
| — | bağlantı / sunucu | özetin yerinde GE-1b / GE-1c metni; yazılanlar durur |

- **Erişilebilirlik:** form `aria-labelledby` başlığa bağlı; doğum tarihi `<fieldset>`; rıza kutusunun metni etiketidir.

### 2.2 Çerçeveler

**AU-1a · Boş form** — Yukarıdaki düzen, alanlar boş.

**AU-1b · Hata özeti** — "Hesap oluştur"a basılmış; odak özette. Özet "3 alanı düzeltin:" · bağlantılar "Doğum tarihi"
· "E-posta" · "Şifre". Ad "Ayşe", Soyad "Yılmaz" doğru. Doğum tarihi 30 Aralık 2009 (yıl listesinde var, gün henüz gelmedi) → "FizyoPlan'ı 18 yaşından büyükler
kullanabilir." (üç liste de kırmızı kenar). E-posta `ayse.yilmaz@ornek.com` → "Bu e-postayla bir hesap var. Giriş yapın
ya da başka bir e-posta yazın." Şifre "ayse12" (gizli) → kural metni. Rıza işaretli.

**AU-1c · Aydınlatma metni penceresi** — § 7.15 uzun metinli pencere, AU-1a'nın üstünde. Başlık "Aydınlatma metni".
Metin (taslak, son hâli İP-37'de danışmanla):
- "Bu metin taslaktır; son hâli yayından önce yazılacaktır."
- "FizyoPlan, sağlık anketinizdeki bilgileri (boy, kilo, aktivite düzeyi, ağrı bölgeleri, kronik rahatsızlıklar,
  belirtiler) yalnız size egzersiz planı hazırlamak ve planınızı izlemek için işler."
- "Bilgileriniz yalnız bizim sunucumuzda saklanır. Plan hazırlanırken yapay zekâ hizmetine adınız, e-postanız ve doğum
  tarihiniz gönderilmez; yalnız yaşınız, boyunuz, kilonuz, aktivite düzeyiniz, ağrı bölgeleriniz ve kronik
  rahatsızlıklarınız gönderilir."
- "Uzmanlar planları adınızı görmeden, bir kullanıcı koduyla inceler."
- "Hesabınızı istediğiniz zaman Profil sayfasından silebilirsiniz; bütün verileriniz birlikte silinir."
Eylem: "Kapat" (çerçeveli). Kapanınca odak "Aydınlatma metnini okuyun" bağlantısına döner.

**AU-1d · Gönderiliyor** — Alanlar dolu ve doğru, rıza işaretli; ana düğmede dönen gösterge + "Hesap oluşturuluyor…",
ikinci basış engelli.

## 3. AU-2 · Giriş yap

**Görev:** Kayıtlı kişinin (kullanıcı, uzman, yönetici) giriş yapması. Kurallar: K-2 (kapalı hesap giremez), K-25
(kayıt), K-27 (çok deneme sınırı).

### 3.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Üst çubuk | § 7.1 giriş yapılmamış | "FizyoPlan" · sağda "Kayıt ol" (çerçeveli) |
| 2 | Şerit | § 7.2 | K-28 metni |
| 3 | Form kartı | § 7.4, en çok 480 | |
| 3.1 | Başlık | `h1` | "Giriş yapın" |
| 3.2 | Uyarı kutusu (duruma göre) | § 7.7 | AU-2b / c / d |
| 3.3 | E-posta | § 7.8 | "E-posta" (`autocomplete=email`) |
| 3.4 | Şifre | § 7.8 şifre | "Şifre" (`autocomplete=current-password`) · "Göster" |
| 3.5 | Bağlantı | § 7.5 | "Şifremi unuttum" → AU-3 (İP-31) |
| 3.6 | Ana düğme | § 7.5, tam genişlik | "Giriş yap" (bekleme: "Giriş yapılıyor…") |
| 3.7 | Alt satır | | "Hesabınız yok mu? " + "Kayıt olun" → AU-1a |

- Boş alanla basınca alan hatası: "E-posta adresinizi yazın." / "Şifrenizi yazın." (§ 7.8 özetiyle).
- Yanlış bilgide hangi alanın yanlış olduğu söylenmez (uyarı kutusu, alanlar kırmızı olmaz).
- **Giriş sonrası:** kullanıcı → TD-1 (ya da oturumu düşen sayfa) · uzman ve yönetici → panel (İP-14) · uzmanın ilk
  girişi → AU-5 Yeni şifre (İP-31).

| Durum | Uyarı | Başlık | Metin |
|-------|-------|--------|-------|
| Bilgiler yanlış | `danger` `error` | "E-posta ya da şifre yanlış." | "Bilgilerinizi kontrol edip tekrar deneyin. Şifrenizi unuttuysanız sıfırlayabilirsiniz." |
| Çok deneme (K-27) | `warning` `warning` | "Çok fazla deneme yaptınız." | "Güvenliğiniz için girişi kısa bir süre durdurduk. Birkaç dakika sonra tekrar deneyin." |
| Hesap kapalı (K-2, K-24) | `warning` `person_off` | "Bu hesap kullanıma kapatılmış." | "Bilgi için FizyoPlan yöneticisine başvurun." |
| Oturum doldu | `primaryContainer` `info` | "Oturumunuzun süresi doldu." | "Kaldığınız yere dönmek için yeniden giriş yapın." |
| Bağlantı / sunucu | GE-1b / GE-1c kutusu | | |

### 3.2 Çerçeveler

**AU-2a · Normal** — Alanlar boş, uyarı yok.

**AU-2b · Bilgiler yanlış** — Uyarı kutusu (yukarıdaki tablo); e-posta `ayse.yilmaz@ornek.com` ve şifre yazıldığı gibi
durur; odak uyarıya gider (`role="alert"`).

**AU-2c · Çok deneme** — Çok deneme uyarısı; "Giriş yap" açık kalır (basılırsa aynı uyarı). Kapalı hesap uyarısı aynı
yerde aynı görünümle çıkar (ayrı çerçeve yok).

**AU-2d · Oturum süresi doldu** — Bilgi kutusu; e-posta önceden dolu (`ayse.yilmaz@ornek.com`), odak şifrede.

## 4. TD-1 · Bugün

**Görev:** Kullanıcıya bugün ne yapacağını tek bakışta göstermek ve egzersize en çok 3 etkileşimde ulaştırmak (an: evde
egzersiz, GŞÖA § 6.7). Plan yoksa bir sonraki adımı göstermek. Kurallar: K-9, K-10, K-12, K-13, K-15, K-28.

### 4.1 Düzen (aktif plan)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 1.2 | Bugün seçili |
| 2 | Sayfa başlığı | § 7.3 | "Bugün, 7 Nisan Çarşamba" + rozet "Aktif" (`play_circle`); açıklama "3. hafta, 3. gün · 4 egzersizden 1'i yapıldı" |
| 3 | Bildirim (yalnız işlemden sonra) | § 7.16 | "Kaydedildi." vb. |
| 4 | Sol sütun: "Bugünün egzersizleri" | `h2` `titleLarge` + § 7.13 kartlar, aralarında 12 | sıradaki en üstte, sonra bekleyenler plan sırasıyla, yapılanlar en altta |
| 5 | Sol sütun: "Bu hafta yapılmayanlar" (varsa) | `h2` + § 7.13 "yapılmadı" kartları | bu haftanın geçmiş günlerinde yapılmayanlar, yeniden eskiye |
| 6 | Sağ sütun (56 em altında 4'ün üstünde, başlığın hemen altında) | § 7.14 "Bu hafta" kartı | ilerleme çubuğu "8 / 20 egzersiz · %40", hafta şeridi, açıklama satırı, "Planımın tamamı" |

- 56 em ve üstünde iki sütun (`1fr` + 20 rem); altında tek sütun ve "Bu hafta" kartı egzersizlerin **üstünde** (kişi
  önce nerede olduğunu görür, sonra listeye iner).
- Egzersiz kartları (§ 7.13): sıradaki "Başla" ana düğme + "Video 0:45"; diğer bekleyenler "Başla" çerçeveli; yapılan
  "Yapıldı" rozeti + "Ağrı 2 · Zorluk 3"; yapılmayan "Yapılmadı" rozeti + meta satırında tarih "Boyun · Kolay · 6 Nisan
  Salı" + metin düğme "Şimdi işaretle". Kilitli kart İP-22'de.
- Hafta şeridi (§ 7.14) 5-11 Nisan: 5 yapıldı · 6 kısmen ("3/4") · 7 bugün · 8 gelecek · 9 dinlenme · 10 gelecek ·
  11 dinlenme. Açıklama satırı: "yapıldı · bugün · dinlenme (kesik kenar)".
- **Dokununca:** "Başla" ve "Şimdi işaretle" → EX-1 (o egzersiz, o gün) · "Planımın tamamı" → PL-5 (İP-22) · menü
  Planım / İlerleme → İP-22 · Profil ve profil dairesi → ST-1 (İP-31).
- **Erişilebilirlik:** her kart `<article>`, başlığı egzersiz adı (`h3`). "Başla" düğmesinin erişilebilir adı "Köprü
  kurma: başla". Hafta günü: "7 Nisan Çarşamba, bugün, 4 egzersizden 1'i yapıldı".

### 4.2 Plan durumuna göre sayfa

| Durum | Başlık açıklaması | Gövde | Ana eylem |
|-------|-------------------|-------|-----------|
| Anket yok | "Hoş geldiniz, Ayşe." | Boş blok (§ 7.21) `edit_note` | "Anketi doldur" → SV-1a |
| Anket var, açık plan yok (ya da plan reddedildi / sonlandırıldı) | — | Boş blok `event_note` | "Plan oluştur" → PL-1a |
| Onay bekliyor | rozet "Onay bekliyor" | Bilgi kutusu | "Planı incele" → PL-4a |
| Aktif | rozet "Aktif" | bu belge § 4.1 | "Başla" |
| Askıda | rozet "Askıda" | `danger` kutusu + "Bu hafta" kartı (salt okunur) | "Ne yapmalıyım?" → PL-6 (İP-22) |
| Yeniden değerlendiriliyor | — | İP-22 (PL-6 ile birlikte) | — |
| Tamamlandı | rozet "Tamamlandı" | `success` kutusu | "Yeni plan oluştur" → PL-1a |

### 4.3 Çerçeveler

**TD-1a · Aktif plan** (7 Nisan) — Düzen § 4.1. Bugünün egzersizleri: Köprü kurma (Bel · Orta, 3 × 12 tekrar, sıradaki,
"Başla" ana + "Video 0:45") · Çene içe çekme (Boyun · Kolay, 2 × 30 sn, "Başla" çerçeveli + "Video 0:30") · Boyun yana
esnetme (Boyun · Kolay, 2 × 20 sn, "Başla" çerçeveli + "Video 0:35") · Kedi-deve esnetmesi (Bel · Kolay, 2 × 10 tekrar,
"Yapıldı" · "Ağrı 2 · Zorluk 3"). Bu hafta yapılmayanlar: Çene içe çekme (Boyun · Kolay · 6 Nisan Salı, 2 × 30 sn,
"Yapılmadı" + "Şimdi işaretle"). "Bu hafta" kartı: 8 / 20 · %40. Dar çerçevede "Menü" düğmesi paneli açar.

**TD-1b · Anket yok (ilk kullanım)** (22 Mart, kayıttan hemen sonra) — Başlık "Bugün, 22 Mart Pazartesi", açıklama
"Hoş geldiniz, Ayşe." Boş blok: "Önce sağlık anketini doldurun." · "Size uygun bir plan hazırlayabilmemiz için 6 kısa
adımda ağrınızı ve sağlık durumunuzu soracağız. Yaklaşık 5 dakika sürer." · "Anketi doldur". Bildirim "Hesabınız
oluşturuldu."

**TD-1c · Plan yok** (22 Mart, anket kaydedilince) — Boş blok: "Henüz planınız yok." · "Sağlık anketinize göre size özel
4 haftalık bir plan oluşturabiliriz." · "Plan oluştur" (ana) ve altında "Anketi güncelle" (metin) → SV-1g. Bildirim
"Anketiniz kaydedildi." (plan reddedilince aynı sayfa, bildirim "Plan reddedildi.").

**TD-1d · Onay bekliyor** (22 Mart, kullanıcı PL-4'ten karar vermeden çıktı) — Rozet "Onay bekliyor". Bilgi kutusu
(`info`): **"Planınız onayınızı bekliyor."** "4 haftalık planı inceleyip onaylayınca ilk gün bugün başlar." · "Planı
incele" (ana) → PL-4a.

**TD-1e · Askıda** (7 Nisan, EX-2c kaydedilince) — Rozet "Askıda". `danger` uyarı kutusu (`pause_circle`), sayfa açılınca
(`role="alert"` yok): **"Planınız askıya alındı."** "Köprü kurma için ağrıyı 7 olarak bildirdiniz. Güvenliğiniz için
egzersizleri durdurduk. Anketinizi güncelleyip yeniden değerlendirme isteyin. Ağrınız şiddetliyse bir uzmana başvurun."
· "Ne yapmalıyım?" (ana) → PL-6 (İP-22). Egzersiz listeleri yok; "Bu hafta" kartı 9 / 20 · %45 (son kayıt sayılır).
Zorluk eşiği aşıldıysa: "… zorluğu 9 olarak bildirdiniz. …"

**TD-1f · İşaretlendikten sonra** (7 Nisan, EX-2b kaydedilince) — Bildirim "Kaydedildi.". Açıklama "4 egzersizden 2'si
yapıldı". Sıradaki artık Çene içe çekme ("Başla" ana); Köprü kurma alta iner: "Yapıldı" · "Ağrı 3 · Zorluk 4". Bu hafta
9 / 20 · %45. Odak sıradaki kartın "Başla" düğmesine gider.

**TD-1g · Dinlenme günü** (9 Nisan Cuma) — Açıklama "3. hafta, 5. gün · Dinlenme günü". Boş blok (`bedtime`): "Bugün
dinlenme günü." · "Dinlenmek de planın bir parçası. Yarın 4 egzersiziniz var." (eylem yok). Bu hafta yapılmayanlar:
Çene içe çekme (6 Nisan Salı). "Bu hafta" 15 / 20 · %75 (Perşembe 4/4 varsayıldı).

**TD-1h · Bugün bitti** (7 Nisan, dördü de yapıldı) — Açıklama "4 egzersizden 4'ü yapıldı". `success` kutusu
(`check_circle`): **"Bugünün egzersizleri bitti."** "Yarın 4 egzersiziniz var." Dört kart "Yapıldı" (ağrı/zorluk:
Kedi-deve 2/3, Köprü 3/4, Çene 1/2, Boyun yana 2/2). Bu hafta yapılmayanlar durur. 11 / 20 · %55.

**TD-1i · Plan tamamlandı** (19 Nisan Pazartesi, bitiş günü geçti, K-15) — Rozet "Tamamlandı". `success` kutusu
(`task_alt`): **"Planınızı tamamladınız."** "22 Mart – 18 Nisan planında 80 egzersizin 72'sini yaptınız (%90)." ·
"Yeni plan oluştur" (ana) → PL-1a ve "Anketi güncelle" (metin) → SV-1g. SUS anketi teklifi İP-31'de bu sayfaya eklenir.

**TD-1j · Onaydan hemen sonra** (22 Mart, PL-4a'da "Planı onayla") — Bildirim "Planınız başladı.". Rozet "Aktif",
açıklama "1. hafta, 1. gün · 4 egzersizden 0'ı yapıldı". Kartlar 1. hafta dozlarıyla: Kedi-deve esnetmesi 2 × 8 tekrar
(sıradaki), Köprü kurma 2 × 10 tekrar, Çene içe çekme 2 × 20 sn, Boyun yana esnetme 2 × 15 sn. "Bu hafta yapılmayanlar"
yok. Hafta şeridi 22-28 Mart: 22 bugün, 26 ve 28 dinlenme, diğerleri gelecek; 0 / 20 · %0.

**TD-1k · Yükleniyor** — Kabuk ve şerit hazır; başlık yerinde iki iskelet çizgisi, "Bu hafta" kartı ve üç egzersiz kartı
şeklinde iskelet (`aria-busy`, "Yükleniyor").

**TD-1l · Hata** — Başlık "Bugün, 7 Nisan Çarşamba" durur (tarih tarayıcıdan); içerik yerinde GE-1b kutusu ("Bağlantı
kurulamadı." … "Tekrar dene").

## 5. SV-1 · Sağlık anketi

**Görev:** Plan için gereken bilgileri 6 kısa adımda, hatasız toplamak (an: ilk kez, oturarak; ayrıca güncelleme).
Kurallar: K-3 (alanlar, alan alan hata, yaş doğum tarihinden), KAPSAM § 6, K-4 (ameliyat ve travma sorusu).

### 5.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 1.2 | seçili menü öğesi yok |
| 2 | Başlık | § 7.3 `h1` | "Sağlık anketi"; açıklama "Cevaplarınız yalnız planınızı hazırlamak için kullanılır." |
| 3 | Adım göstergesi | § 7.10 | "Adım N / 6 · <adım adı>" + 6 parçalı çubuk; 44 em üstünde adlar: Vücut · Aktivite · Ağrı bölgesi · Kronik · Belirtiler · Özet |
| 4 | Hata özeti (hatada) | § 7.8 | |
| 5 | Adım başlığı | `h2` `titleLarge` | adımın sorusu |
| 6 | Alanlar | adıma göre | aşağıda |
| 7 | Eylemler | § 7.5 | solda "Geri" (çerçeveli; 1. adımda yerine "Vazgeç" metin → TD-1), sağda "İleri" (ana); 6. adımda "Kaydet"; telefonda alt alta, ana düğme üstte ve tam genişlik |

- Sayfa genişliği en çok 680, ortada (§ 4.1). Cevaplar "Kaydet"e kadar tarayıcıda tutulur; sunucuya yalnız son adımda
  bütün anket gider (K-3: eksik anket kaydedilmez). "Vazgeç" ya da sayfadan çıkış cevapları bırakır (onay sorulmaz:
  anket kısa).
- **Güncelleme:** anket varken açılırsa bütün alanlar son anketle dolu gelir ve doğrudan 6. adım (özet) açılır.
- **Dokununca:** "İleri" → adımı doğrular, hata yoksa sonraki adım · "Geri" → önceki adım (cevaplar durur) · Özet
  "Düzenle" → o adım, adım bitince "İleri" yerine "Özete dön" · "Kaydet" → kaydeder ("Kaydediliyor…"), TD-1c
  ("Anketiniz kaydedildi."); açık plan varsa (askıda) İP-22'nin PL-6'sına döner.

| Adım | Başlık (`h2`) | Alanlar | Hata metni |
|------|---------------|---------|------------|
| 1 Vücut | "Vücut bilgileriniz" | Yaş (pasif, "52", yardım "Doğum tarihinizden hesaplanır.") · Boy (birim "cm") · Kilo (birim "kg"); rakam klavyesi | "Boyunuzu yazın." / "Boy 100 ile 250 cm arasında olmalı." · "Kilonuzu yazın." / "Kilo 30 ile 300 kg arasında olmalı." |
| 2 Aktivite | "Gün içinde ne kadar hareketlisiniz?" | 3 seçim kartı (§ 7.9): "Az hareketli" – "Günün çoğu oturarak geçiyor." · "Orta" – "Haftada 1-3 gün yürüyüş ya da spor." · "Çok hareketli" – "Haftada 4 gün ve üstü spor." | "Birini seçin." |
| 3 Ağrı bölgesi | "Ağrınız nerede?" | § 7.11 silüet + liste Boyun · Omuz · Bel · Diz; yardım "Birden fazla seçebilirsiniz." | "En az bir bölge seçin." |
| 4 Kronik | "Kronik bir rahatsızlığınız var mı?" | yardım "Doktorunuzun koyduğu bir tanı varsa seçin."; onay kutuları (uzman listesinden; taslak: "Bel fıtığı", "Boyun fıtığı", "Kemik erimesi (osteoporoz)", "Romatoid artrit") + ayırıcı + "Hiçbiri" | "Birini seçin; yoksa "Hiçbiri"ni seçin." |
| 5 Belirtiler | "Şu belirtilerden biri var mı?" | onay kutuları (uzman listesinden; taslak: "Kasık bölgesinde uyuşma", "İdrar ya da dışkı kontrolünde sorun", "Açıklanamayan kilo kaybı", "Ağrıyla birlikte ateş", "Geceleri geçmeyen ağrı", "Bacaklarda giderek artan güçsüzlük") + "Hiçbiri"; sonra iki segment (§ 7.9) "Evet / Hayır": "Yakın zamanda ameliyat oldunuz mu?" ve "Ağrınız bir düşme, kaza ya da darbeyle mi başladı?" | listede "Birini seçin; yoksa "Hiçbiri"ni seçin." · segmentte "Evet ya da Hayır'ı seçin." |
| 6 Özet | "Cevaplarınızı kontrol edin" | § 7.26 özet listesi (Boy ve kilo · Aktivite · Ağrı bölgeleri · Kronik rahatsızlıklar · Belirtiler · Ameliyat · Darbe) + "Kaydettiğinizde planınız bu cevaplara göre hazırlanır." | — |

- "Hiçbiri" seçilince listedeki diğer kutular kalkar; başka bir kutu seçilince "Hiçbiri" kalkar.
- Liste yüklenemezse (uzman listeleri sunucudan gelir) adımın yerinde GE-1b/c kutusu.
- **Erişilebilirlik:** her adım bir `<fieldset>`; adım değişince odak `h2`'ye gider ve "Adım 3 / 6" okunur.

### 5.2 Çerçeveler

**SV-1a · Vücut bilgileri** — Adım 1 / 6; Yaş 52 (pasif), Boy 165, Kilo 72; "Vazgeç" ve "İleri".

**SV-1b · Alan hataları** — Adım 1 / 6; özet "2 alanı düzeltin:" · "Boy" · "Kilo"; Boy 95 → "Boy 100 ile 250 cm arasında
olmalı."; Kilo boş → "Kilonuzu yazın.".

**SV-1c · Aktivite düzeyi** — Adım 2 / 6; "Az hareketli" seçili (`primary` 2 px kenar + `check_circle`).

**SV-1d · Ağrı bölgesi** — Adım 3 / 6; silüette ve listede Boyun ve Bel seçili; 44 em altında liste silüetin altında.

**SV-1e · Kronik rahatsızlıklar** — Adım 4 / 6; "Hiçbiri" seçili.

**SV-1f · Belirtiler, ameliyat, darbe** — Adım 5 / 6; "Hiçbiri" seçili; ameliyat "Hayır", darbe "Hayır".

**SV-1g · Özet ve kaydet** — Adım 6 / 6; özet: "165 cm · 72 kg" · "Az hareketli" · "Bel, boyun" · "Hiçbiri" · "Hiçbiri" ·
"Hayır" · "Hayır", her satırda "Düzenle"; "Geri" ve "Kaydet".

## 6. PL-1 · Plan hazırlanıyor

**Görev:** K-5 sırası çalışırken (en çok 30 sn) kişiyi sakin bekletmek. Kurallar: K-5, K-6 (30 sn zaman aşımı), K-9.

### 6.1 Düzen

Kabuk + ortada § 7.21 bekleme bloğu: 48 gösterge, `h1` **"Planınız hazırlanıyor"**, "Anketiniz kontrol ediliyor ve size
uygun egzersizler seçiliyor." 10 sn sonra ikinci satır: "Bu 30 saniyeye kadar sürebilir. Sayfayı kapatmayın."
- Vazgeç düğmesi yok (sunucudaki iş yarıda kesilmez; sonuç zaten kaydedilmeden gelir).
- **Sonuç gelince kendiliğinden:** plan alabilir ve plan kaydedildi → PL-4a · riskli → PL-2a · değerlendirilemedi / uygun
  egzersiz yok / yapay zekâ ya da sunucu hatası / çok sık istek → PL-3a … d. Bekleme sırasında sayfa kapanırsa plan
  sunucuda yine kaydedilir ve Bugün TD-1d'yi gösterir.
- **Erişilebilirlik:** blok `role="status"`; ikinci satır çıkınca okunur; hareket azaltılmışsa gösterge durağan.

### 6.2 Çerçeveler

**PL-1a · Bekleme** — İlk 10 sn: gösterge, başlık, ilk satır.

**PL-1b · Uzun sürdü** — 10 sn sonra: ikinci satır da görünür.

## 7. PL-2 · Risk uyarısı

**Görev:** Riskli sonucu paniğe sokmadan, nedeniyle ve ne yapılacağıyla söylemek; plan yok (K-4). Kurallar: K-4.

### 7.1 Düzen ve çerçeve

**PL-2a · Riskli sonuç** (değişik cevaplar: "Geceleri geçmeyen ağrı" + ameliyat "Evet")

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Başlık | § 7.3 `h1` | "Size plan oluşturamıyoruz" (rozet yok) |
| 2 | Uyarı kutusu | § 7.7 `danger` `report` | **"Bir uzmana başvurun."** "Şikâyetleriniz ağırsa acil sağlık hizmetine başvurun." |
| 3 | Kart "Bu sonuca yol açan cevaplarınız" | § 7.4, `h2` `titleMedium` + liste | "Geceleri geçmeyen ağrı" · "Yakın zamanda ameliyat: Evet" |
| 4 | Açıklama | `bodyLarge`, satır en çok 680 | "Bu bir tanı değildir. Bu cevaplar, egzersize başlamadan önce bir uzmanın sizi görmesi gerektiğini gösteriyor. Cevaplarınızdan biri yanlışsa anketi düzeltebilirsiniz." |
| 5 | Eylemler | § 7.5 | "Anketi güncelle" (çerçeveli) → SV-1g · "Bugün'e dön" (metin) → TD-1c |

- Ana (dolu) düğme yok: asıl eylem sitenin dışında (uzmana gitmek); "Anketi güncelle" yanlış cevap içindir.
- Cevap listesi riskin kaynağını yalnız kullanıcının kendi cevaplarıyla söyler; kural adı, eşik ya da kod gösterilmez.

## 8. PL-3 · Plan oluşturulamadı

**Görev:** Plan çıkmadığında nedeni sade Türkçeyle ve doğru eylemle söylemek; hiçbir şey kaydedilmedi (K-5).
Kurallar: K-4 (değerlendirilemedi), K-5, K-8, K-27.

### 8.1 Düzen

Başlık `h1` **"Plan oluşturulamadı"**; altında § 7.7 `warning` uyarı kutusu (`info`, § 2.3 "Plan oluşturulamadı") ve
eylemler. Hata kodu gösterilmez.

| Çerçeve | Neden (kod) | Kutu başlığı | Metin | Eylemler |
|---------|-------------|--------------|-------|----------|
| PL-3a | Anket eksik ya da geçersiz (`unassessable`, `ERR_INVALID_INPUT`) | "Anketinizde eksik cevap var." | "Anketi gözden geçirip kaydedin, sonra tekrar plan isteyin." | "Anketi güncelle" (ana) → SV-1g |
| PL-3b | Uygun egzersiz kalmadı (`ERR_PLAN_NOT_CREATED`) | "Size uygun egzersiz bulamadık." | "Kütüphanemizde şu an ağrı bölgelerinize ve sağlık durumunuza uyan egzersiz yok. Bu sizinle ilgili bir sorun değil; kütüphane büyüdükçe tekrar deneyebilirsiniz." | "Bugün'e dön" (çerçeveli) → TD-1c |
| PL-3c | Yapay zekâ ya da sunucu hatası (`ERR_AI_TIMEOUT`, `ERR_AI_INVALID_RESPONSE`, `ERR_AI_UNAVAILABLE`, `ERR_DB_CONNECTION`, `ERR_RULE_NOT_FOUND`) | "Plan şu anda hazırlanamadı." | "Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin." | "Tekrar dene" (ana) → PL-1a · "Bugün'e dön" (metin) |
| PL-3d | Çok sık istek (K-27) | "Kısa sürede çok fazla plan istediniz." | "Biraz bekleyip tekrar deneyin." | "Bugün'e dön" (çerçeveli) |

### 8.2 Çerçeveler

**PL-3a · Anket eksik** · **PL-3b · Uygun egzersiz yok** · **PL-3c · Geçici hata** · **PL-3d · Çok sık istek** —
yukarıdaki tablonun satırları, aynı düzen.

## 9. PL-4 · Plan önizleme ve onay

**Görev:** 4 haftalık planı anlaşılır gösterip onay ya da ret almak. Kurallar: K-9, K-10 (1. gün = onay günü), K-11.

### 9.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Başlık | § 7.3 | "Planınız hazır" + rozet "Onay bekliyor"; açıklama "Onaylarsanız bugün (22 Mart Pazartesi) başlar, 18 Nisan Pazar biter." |
| 2 | Özet kartı | § 7.4 | dört bilgi yan yana (telefonda 2 × 2): "4 hafta" · "Haftada 5 gün" · "Günde 4 egzersiz" · "Bel, boyun"; sayı `number`, etiket `bodyMedium` `textSecondary` |
| 3 | Bilgi kutusu | § 7.7 bilgi | **"Egzersizler uzman onaylı kütüphaneden seçildi ve klinik kurallarla denetlendi."** "Bir egzersiz ağrınızı artırırsa durun ve egzersizden sonra bildirin." |
| 4 | Hafta seçici | § 7.9 segment, etiket "Hafta" | "1. hafta" · "2. hafta" · "3. hafta" · "4. hafta"; telefonda tam genişlik, dört eşit parça |
| 5 | Gün kartları | § 7.25 | seçili haftanın 7 günü (1. hafta: 22-28 Mart; Cum 26 ve Paz 28 dinlenme) |
| 6 | Eylemler | § 7.5 | "Planı onayla" (ana) · "Reddet" (çerçeveli); 44 em üstünde sağa yaslı yan yana, altında tam genişlik alt alta (ana üstte) |

- Varsayılan 1. hafta seçili; hafta değişince gün kartları değişir, sayfa kaymaz, odak segmentte kalır.
- **Dokununca:** "Planı onayla" → "Onaylanıyor…", TD-1j · "Reddet" → PL-4b · sayfadan karar vermeden çıkmak → plan
  "Onay bekliyor" kalır (TD-1d).
- Plan bu arada başka bir durumdaysa (`ERR_INVALID_STATE`, ör. başka sekmeden onaylandı): uyarı kutusu `warning`
  "Bu plan artık onay beklemiyor." "Güncel durumu görmek için Bugün sayfasına dönün." + "Bugün'e dön".
- **Erişilebilirlik:** segment `RadioGroup` "Hafta"; gün kartları `<ol>`, başlıkları `h3`.

### 9.2 Çerçeveler

**PL-4a · 1. hafta** — Yukarıdaki düzen; gün kartları 1. hafta dozlarıyla (bu belge § 1.1): Pazartesi · 22 Mart,
Salı · 23 Mart, Çarşamba · 24 Mart, Perşembe · 25 Mart, Cumartesi · 27 Mart her biri "4 egzersiz" (Kedi-deve
esnetmesi Bel 2 × 8 · Köprü kurma Bel 2 × 10 · Çene içe çekme Boyun 2 × 20 sn · Boyun yana esnetme Boyun 2 × 15 sn);
Cuma · 26 Mart ve Pazar · 28 Mart "Dinlenme". "1. hafta" parçasına basınca 2.-4. hafta aynı kalıpla değişir (örnekte
yalnız 1. hafta çizilir).

**PL-4b · Reddet penceresi** — § 7.15 pencere, PL-4a'nın üstünde. Başlık "Planı reddetmek istiyor musunuz?" Metin
"Reddedilen plan kullanılamaz. İsterseniz anketinizi güncelleyip yeni bir plan isteyebilirsiniz." Eylemler "Vazgeç"
(metin, önce odaklanır) · "Planı reddet" (tehlikeli) → TD-1c ("Plan reddedildi.").

## 10. EX-1 · Egzersiz detayı ve video

**Görev:** Matta, 1-2 m uzaktan izlenip yapılacak egzersizi göstermek ve "Tamamladım" ile işaretlemeye götürmek.
Kurallar: K-12 (yalnız aktif plan, 1. gün … bugün, bir kez), K-28 (hareket kontrol edilmez notu).

### 10.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 1.2 | Bugün seçili |
| 2 | Geri bağlantısı | § 7.3 | "Bugün" (`chevron_left`) → TD-1 |
| 3 | Başlık | § 7.3 | egzersiz adı ("Köprü kurma"); açıklama "Bel · Orta · 3. hafta, 3. gün" |
| 4 | Sol sütun: video | § 7.22 | 16:9 video (döner, sessiz) + "Durdur" / "Oynat" (çerçeveli) + "0:12 / 0:45"; altında not şeridi: "FizyoPlan tanı koymaz, muayenenin yerini almaz. Hareketiniz otomatik olarak kontrol edilmez." |
| 5 | Sağ sütun: doz kartı | § 7.4 + § 7.22 | tekrarlı: `display` "3 × 12" + "tekrar" (`bodyLarge`); süreli: "2 × 30 sn" + sayaç (bu belge § 10.2) |
| 6 | Adımlar | `h2` "Nasıl yapılır?" + numaralı liste `bodyLarge`, satır en çok 680 | egzersizin adımları |
| 7 | Ana düğme | § 7.5 ana, `check` | "Tamamladım" → EX-2a; telefonda tam genişlik |

- 56 em ve üstünde video solda, doz kartı sağda (20 rem); altında alt alta: video, doz, adımlar, düğme.
- Bugün'den 1 tıklama ("Başla"): Bugün → egzersiz detayı (GŞÖA § 6.7, en çok 3).
- Süreli egzersizde sayaç düğmesi de ana düğmedir (§ 7.22); "Tamamladım" ana kalır. Bu, § 7.5 "bir ana düğme"
  kuralının ikinci istisnasıdır (tasarım dili § 7.5'e yazıldı).
- **Köprü kurma adımları (örnek içerik, uzman yazar):** 1 "Sırtüstü uzanın, dizlerinizi bükün, ayak tabanlarınızı kalça
  genişliğinde yere basın." 2 "Kollarınız yanlarda, avuçlarınız yere dönük dursun." 3 "Karnınızı hafifçe sıkın ve
  kalçanızı, omuzlarınızla dizleriniz düz bir çizgi olana kadar kaldırın." 4 "2 saniye bekleyin, sonra kalçanızı yavaşça
  indirin." 5 "Ağrınız artarsa durun."
- **Çene içe çekme adımları:** 1 "Dik oturun, omuzlarınızı gevşek bırakın." 2 "Başınızı eğmeden çenenizi düz bir
  çizgide geriye doğru çekin." 3 "Bu konumda süre dolana kadar kalın, normal nefes alın." 4 "Yavaşça bırakın."
- **Erişilebilirlik:** video `aria-label` "Köprü kurma videosu"; video otomatik başlar ama "Durdur" hep ilk denetimdir
  (WCAG 2.2.2); sayaç değişimi ekran okuyucuya yalnız set bitince söylenir ("1. set bitti.").

### 10.2 Sayaç (süreli egzersiz)

Doz kartında: "Set 1 / 2" (`labelLarge` `textSecondary`), `display` "0:30", "Başlat" (ana, `play_arrow`) ve "Sıfırla"
(metin). Çalışırken "Duraklat" (`pause`). Set bitince "1. set bitti. Hazır olunca 2. seti başlatın." ve düğme "2. seti
başlat". Son set bitince `check_circle` "Süre doldu" + "Şimdi Tamamladım'a basabilirsiniz." Ses yok (§ 7.22).

### 10.3 Çerçeveler

**EX-1a · Tekrarlı egzersiz** (Köprü kurma, 7 Nisan) — Düzen § 10.1; video oynuyor "0:12 / 0:45".

**EX-1b · Süreli egzersiz, sayaç çalışıyor** (Çene içe çekme) — Açıklama "Boyun · Kolay · 3. hafta, 3. gün"; doz "2 × 30
sn"; sayaç "Set 1 / 2", "0:18", "Duraklat" ve "Sıfırla".

**EX-1c · Süre doldu** (Çene içe çekme, 2. set bitti) — "Set 2 / 2", "0:00", `check_circle` "Süre doldu", "Şimdi
Tamamladım'a basabilirsiniz."; "Sıfırla" kalır.

**EX-1d · Bugün zaten yapıldı** (Kedi-deve esnetmesi) — Başlığın yanında rozet "Yapıldı"; açıklama "Bel · Kolay · 3.
hafta, 3. gün"; "Tamamladım" yerine `success` kutusu: **"Bu egzersizi bugün yaptınız."** "Ağrı 2 · Zorluk 3". Video ve
adımlar durur (tekrar izlenebilir).

**EX-1e · Geçmiş günü işaretleme** (Çene içe çekme, 6 Nisan; Bugün'deki "Şimdi işaretle") — Açıklama "Boyun · Kolay · 3.
hafta, 2. gün"; başlığın altında bilgi kutusu: **"Bu egzersiz 6 Nisan Salı gününe ait."** "Yaptıysanız şimdi
işaretleyebilirsiniz; plan bitene kadar (18 Nisan) açık." "Tamamladım" o gün için işaretler.

**EX-1f · Video yüklenemedi** (Köprü kurma) — Video alanında `videocam_off`, "Video yüklenemedi." "Adımları okuyarak devam
edebilirsiniz." + "Tekrar dene" (çerçeveli, `refresh`). Sayfanın geri kalanı aynı.

**EX-1g · Yükleniyor** — Başlık, video (16:9), doz kartı ve 4 satır adım şeklinde iskelet.

## 11. EX-2 · "Nasıldı?" penceresi

**Görev:** Egzersizden sonra, yorgun ve belki ağrılıyken ağrı ve zorluğu tek tıkla almak; eşik aşılırsa önceden
söylemek. Kurallar: K-12 (ağrı ve zorluk zorunlu, not ≤ 500), K-13 (eşik → askı).

### 11.1 Düzen

§ 7.23 pencere (en çok 640), açıldığı sayfanın (EX-1) üstünde:

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Başlık | `titleLarge` | "Köprü kurma nasıldı?" |
| 2 | Açıklama | `bodyMedium` `textSecondary` | "Egzersiz sırasında ve hemen sonrasında hissettiklerinizi seçin." |
| 3 | Hata özeti (hatada) | § 7.8 | |
| 4 | Ağrı | § 7.12 | etiket "Ağrı" · uçlar "0 hiç yok" / "10 dayanılmaz" |
| 5 | Eşik uyarısı (ağrı ≥ θa) | § 7.12 | **"7 ve üstü planınızı durdurur."** "Kaydederseniz plan askıya alınır; anketi güncelleyip yeniden değerlendirme istemeniz gerekir." |
| 6 | Zorluk | § 7.12 | etiket "Zorluk" · uçlar "0 çok kolay" / "10 yapamadım" |
| 7 | Eşik uyarısı (zorluk ≥ θz) | § 7.12 | **"9 ve üstü planınızı durdurur."** + aynı ikinci cümle |
| 8 | Not | § 7.8 çok satırlı | "Not (isteğe bağlı)" · sayaç "0 / 500" |
| 9 | Eylemler | § 7.15 | "Vazgeç" (metin) · "Kaydet" (ana) |

- Seçim yok başlar. Uyarıdaki sayılar kuraldan gelir; ikisi birden aşılırsa iki kutu.
- **Dokununca:** "Kaydet" → hata yoksa "Kaydediliyor…" (EX-2e); eşik aşılmadıysa TD-1f, aşıldıysa TD-1e · "Vazgeç" /
  Esc → pencere kapanır, hiçbir şey kaydedilmez, odak "Tamamladım"a döner.
- **Kaydedilemedi** (bağlantı / sunucu): pencere açık kalır, seçimler durur; özet yerinde `danger` kutusu "Kaydedilemedi."
  "Seçimleriniz duruyor; tekrar deneyin." Plan bu arada askıya alınmışsa (`ERR_INVALID_STATE`): "Planınız şu anda
  askıda; egzersiz işaretlenemez." + "Bugün'e dön". (Ayrı çerçeve yok.)
- **Erişilebilirlik:** iki `RadioGroup` ("Ağrı", "Zorluk"), ok tuşlarıyla; uyarı `aria-live="polite"`; pencere açılınca
  odak başlıkta.

### 11.2 Çerçeveler

**EX-2a · Boş** — Seçim yok, not boş.

**EX-2b · Dolu** — Ağrı 3, zorluk 4, not boş.

**EX-2c · Eşik uyarısı** — Ağrı 7 (uyarı kutusu ölçeğin altında), zorluk 4, not "Kalçamı kaldırınca belime batma oldu."
(37 / 500).

**EX-2d · Seçim yapılmadan Kaydet** — Özet "2 alanı düzeltin:" · "Ağrı" · "Zorluk"; ölçeklerin altında "Ağrı için 0 ile
10 arasında bir değer seçin." ve "Zorluk için 0 ile 10 arasında bir değer seçin.".

**EX-2e · Kaydediliyor** — EX-2b seçimleri; "Kaydet" yerinde gösterge + "Kaydediliyor…", "Vazgeç" pasif.

## 12. GE-1 · Yükleniyor, hata · GE-2 · Bulunamadı, izin yok

**Görev:** Her sayfada aynı yükleniyor ve hata görünümü; yanlış adreste ve yetkisiz sayfada eve dönüş yolu.

### 12.1 Kalıp

- **Yükleniyor:** bu belge § 1.4; sayfanın kendi iskeleti (TD-1k, EX-1g). Genel iskelet (sayfa bilinmiyorsa): başlık
  çizgisi + üç kart.
- **Hata kutuları** (§ 7.7 `danger`, içeriğin yerinde, kabuk durur):

| Durum | Simge | Başlık | Metin | Eylem |
|-------|-------|--------|-------|-------|
| Bağlantı yok | `wifi_off` | "Bağlantı kurulamadı." | "İnternet bağlantınızı kontrol edip tekrar deneyin." | "Tekrar dene" (`refresh`) |
| Sunucu hatası | `error` | "Bir sorun oluştu." | "Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin." | "Tekrar dene" |

- **GE-2** sayfaları boş blok (§ 7.21) ile, ortada:

| Durum | Simge | Başlık | Metin | Eylem |
|-------|-------|--------|-------|-------|
| Bulunamadı (404) | `search_off` | "Bu sayfayı bulamadık." | "Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir." | "Bugün'e dön" (giriş yapılmamışsa "Giriş sayfasına dön") |
| İzin yok (403, `ERR_FORBIDDEN`) | `lock_person` | "Bu sayfayı görme izniniz yok." | "Bu sayfa hesabınızın erişebileceği sayfalardan biri değil." | "Bugün'e dön" (uzman ve yönetici için "Panele dön", İP-14) |

### 12.2 Çerçeveler

**GE-1a · Yükleniyor (genel)** — Kullanıcı kabuğu; genel iskelet.

**GE-1b · Bağlantı yok** — Kullanıcı kabuğu; başlık yerinde iskelet yok, bağlantı kutusu.

**GE-1c · Sunucu hatası** — Kullanıcı kabuğu; sunucu kutusu.

**GE-2a · Sayfa bulunamadı** — Kullanıcı kabuğu (giriş yapılmış), 404 blok.

**GE-2b · İzin yok** — Kullanıcı kabuğu, 403 blok (kullanıcı panel adresini açmış).

## 13. Geçişler

| Nereden | Ne | Nereye |
|---------|----|--------|
| AU-1 | "Hesap oluştur" (doğru) | AU-1d → TD-1b |
| AU-1 | "Aydınlatma metnini okuyun" | AU-1c |
| AU-1 ↔ AU-2 | "Giriş yap" / "Kayıt ol" | AU-2a / AU-1a |
| AU-2 | "Giriş yap" (doğru, kullanıcı) | TD-1 (ya da oturumu düşen sayfa) |
| TD-1b | "Anketi doldur" | SV-1a |
| SV-1 | "İleri" … "Kaydet" | SV-1a → … → SV-1g → TD-1c |
| TD-1c, TD-1i | "Plan oluştur" / "Yeni plan oluştur" | PL-1a |
| PL-1 | sonuç | PL-4a · PL-2a · PL-3a-d |
| PL-2a, PL-3a | "Anketi güncelle" | SV-1g |
| PL-3c | "Tekrar dene" | PL-1a |
| TD-1d | "Planı incele" | PL-4a |
| PL-4a | "Planı onayla" / "Reddet" | TD-1j / PL-4b → TD-1c |
| TD-1a | "Başla" / "Şimdi işaretle" | EX-1a / EX-1e |
| EX-1 | "Tamamladım" | EX-2a |
| EX-2 | "Kaydet" | TD-1f (eşik altı) · TD-1e (eşik aşıldı) |
| EX-1 | "Bugün" geri bağlantısı | TD-1 |
| Herhangi bir sayfa | oturum doldu | AU-2d |
| Henüz tasarlanmamış hedefler | Dokun | Planım, "Planımın tamamı", PL-6 "Ne yapmalıyım?", İlerleme (İP-22) · Profil, profil dairesi, "Şifremi unuttum", yeni şifre (İP-31) · tanıtım sayfası (İP-37) · panel (İP-14) |

## 14. Sonraya kalanlar

- Kilitli egzersiz (K-17) TD-1 ve EX-1'de, PL-5 Planım, PL-6 askı ve yeniden değerlendirme, "Yeniden değerlendiriliyor"
  durumu, PR-1 İlerleme → İP-22.
- ST-1 Profil (Çıkış yap burada), ST-2 Ayarlar (tema, yazı boyutu), AU-3/4/5 şifre sayfaları, TD-1i'ye SUS teklifi → İP-31.
- LA-1 Tanıtım (giriş yapılmamış üst çubuğun yazı-logosu buraya gider), aydınlatma metninin son hâli (AU-1c) → İP-37.
- Panel kabuğu ve uzman/yönetici girişinden sonraki sayfa → İP-03 / İP-14.
- "Yakın zamanda ameliyat" sorusunun süresi (ör. son 6 ay) uzmanla belirlenir; belirlenince soru metnine ve KAPSAM
  § 6'ya yazılır → İP-19.
- Kronik rahatsızlık ve belirti listeleri taslaktır (KAPSAM § 7); son hâlleri → İP-19.
