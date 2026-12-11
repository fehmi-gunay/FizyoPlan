# FizyoPlan — Sayfalar

> İP-02 çıktısı: çekirdek sayfalar (AU-1, AU-2, TD-1, SV-1, PL-1, PL-2, PL-3, PL-4, EX-1, EX-2), kullanıcı kabuğu ve
> genel durumlar (GE-1, GE-2). İP-03 ekledi: panel kabuğu ve panel kalıpları (liste XP-3, ayrıntı XP-7, form XP-4;
> bu belge § 13-16). İP-22 ekledi: PL-5 Planım, PL-6 Plan askıda / yeniden değerlendirme, PR-1 İlerleme (bu belge
> § 17-19), kilitli egzersiz TD-1m ve EX-1h (K-17). İP-14 ekledi: uzman paneli XP-1 Planlar, XP-2 Plan inceleme,
> XP-5 Klinik kurallar, XP-8 Klinik kural ayrıntısı, XP-6 Klinik kural formu (bu belge § 20-24) ve egzersiz formunda
> sürüm çakışması XP-4f. İP-31 ekledi: AU-3 Şifremi unuttum, AU-4 Şifre sıfırla, AU-5 Yeni şifre, ST-1 Profil, ST-2 Ayarlar,
> ST-3 Verilerim ve hesap silme, SU-1 Kullanılabilirlik anketi (bu belge § 25-31), Bugün'e SUS teklifi (TD-1n, TD-1o, TD-1i)
> ve hesap silindikten sonraki giriş sayfası AU-2e. İP-32 ekledi: LA-1 Tanıtım, AU-6 Yasal metinler ve yönetim sayfaları AD-1 Genel
> bakış, AD-2 Kullanıcılar, AD-3 Uzman hesabı, AD-4 Giriş kayıtları, AD-5 İstatistik (bu belge § 32-38). Görsel örnek: `design/ekranlar.html` (tıklanabilir, genişlik 375 / 768 / 1280; `.md` ile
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

**İP-03 ekleri (panel).** Aynı an: 7 Nisan 2027 Çarşamba. Uzman **Dr. Fzt. Elif Kara**, yönetici **Kerem Aydın**.
Kütüphanede **128 egzersiz** (Bel 41, Boyun 33, Omuz 30, Diz 24): 125'i onaylı, 3'ü onay bekliyor. Sayfa başına 20
satır → 7 sayfa. Listenin ilk sayfası (ada göre A → Z):

| # | Ad | Bölge | Zorluk | Onay | Sürüm | Güncellendi |
|---|----|-------|--------|------|-------|-------------|
| 1 | Ayak bileği pompalama | Diz | Kolay | Onaylı | 1 | 12 Şubat 2027 |
| 2 | Bel esnetme, diz göğse | Bel | Kolay | Onaylı | 2 | 15 Şubat 2027 |
| 3 | Boyun döndürme | Boyun | Kolay | Onaylı | 1 | 19 Şubat 2027 |
| 4 | Boyun izometrik güçlendirme | Boyun | Orta | **Onay bekliyor** (yeni) | 1 | 5 Nisan 2027 |
| 5 | Boyun yana esnetme | Boyun | Kolay | Onaylı | 1 | 19 Şubat 2027 |
| 6 | Çene içe çekme | Boyun | Kolay | Onaylı | 1 | 19 Şubat 2027 |
| 7 | Diz bükme, yüzüstü | Diz | Kolay | Onaylı | 2 | 22 Şubat 2027 |
| 8 | Duvara yaslanarak çömelme | Diz | Orta | Onaylı | 2 | 1 Mart 2027 |
| 9 | Duvarda omuz kaydırma | Omuz | Kolay | **Onay bekliyor** (onaylı 3. sürüm düzenlendi) | 4 | 6 Nisan 2027 |
| 10 | Düz bacak kaldırma | Diz | Kolay | Onaylı | 1 | 22 Şubat 2027 |
| 11 | Göğüs açma, oturarak | Omuz | Kolay | Onaylı | 1 | 25 Şubat 2027 |
| 12 | Havluyla omuz esnetme | Omuz | Orta | Onaylı | 2 | 3 Mart 2027 |
| 13 | Kalça köprüsü, tek bacak | Bel | Zor | Onaylı | 1 | 8 Mart 2027 |
| 14 | Kapı aralığında göğüs esnetme | Omuz | Orta | **Onay bekliyor** (yeni) | 1 | 6 Nisan 2027 |
| 15 | Kedi-deve esnetmesi | Bel | Kolay | Onaylı | 3 | 2 Mart 2027 |
| 16 | Kol çevirme, küçük daireler | Omuz | Kolay | Onaylı | 1 | 25 Şubat 2027 |
| 17 | Köprü kurma | Bel | Orta | Onaylı | 2 | 26 Şubat 2027 |
| 18 | Kuş-köpek | Bel | Orta | Onaylı | 2 | 10 Mart 2027 |
| 19 | Kürek kemiği sıkıştırma | Omuz | Kolay | Onaylı | 1 | 25 Şubat 2027 |
| 20 | Leğen kemiği eğme | Bel | Kolay | Onaylı | 1 | 15 Şubat 2027 |

- **Köprü kurma** (ayrıntı ve form örneği): sürüm 2, Elif Kara 26 Şubat 2027'de onayladı; 14 aktif planda. Açıklama
  "Kalça ve bel kaslarını güçlendirir; bel ağrısında sık kullanılır." Adımlar EX-1'deki beş adım (bu belge § 10.1).
  Video adresi `/videolar/kopru-kurma.mp4` (0:06). Ölçü tekrar; set 2-3, tekrar 8-15 (Ayşe'nin planındaki
  2 × 10 ve 3 × 12 bu sınırların içinde). Uygun olmadığı rahatsızlık: Bel fıtığı.
- **Duvarda omuz kaydırma** (onay bekleyen sürüm örneği): sürüm 4 onay bekliyor; 3. sürümü Elif Kara 2 Mart 2027'de
  onaylamıştı ve 5 aktif plan o sürümle sürüyor. Omuz · Kolay; ölçü tekrar, set 2-3, tekrar 10-15; uygun olmadığı
  rahatsızlık yok. Açıklama "Omuz hareket açıklığını ve dik duruşu destekler." Adımlar: 1 "Sırtınızı ve kollarınızı
  duvara yaslayarak ayakta durun; dirsekleriniz 90 derece bükülü olsun." 2 "Kollarınızı duvara değdirerek yavaşça yukarı
  kaydırın." 3 "Ağrısız gidebildiğiniz yere kadar çıkın, 2 saniye bekleyin." 4 "Kollarınızı yavaşça başlangıç konumuna
  indirin." Video 0:35. Tarih ve içerik örnektir; uzman yazar.

**İP-22 ekleri (plan ve ilerleme).** Aynı kullanıcı ve aynı plan. Bugüne kadar yapılanlar: 1. hafta 17 / 20, 2. hafta
16 / 20, 3. hafta 7 Nisan'da 8 / 20 (bu belge § 1.1); 7 Nisan'da planın 80 egzersizinden 41'i yapıldı (%51), bugüne kadar
planlanan 52 egzersizin 41'i. 13 egzersiz günü: 22, 23, 24, 25, 27, 29, 30, 31 Mart, 1, 3, 5, 6, 7 Nisan.

| Gün | 22 Mar | 23 Mar | 24 Mar | 25 Mar | 27 Mar | 29 Mar | 30 Mar | 31 Mar | 1 Nis | 3 Nis | 5 Nis | 6 Nis | 7 Nis |
|-----|--------|--------|--------|--------|--------|--------|--------|--------|-------|-------|-------|-------|-------|
| Ağrı (günlük ortalama) | 3,8 | 3,5 | 3,5 | 3,3 | 3,0 | 3,0 | 2,8 | 2,8 | 2,5 | 2,5 | 2,3 | 2,3 | 2,0 |
| Zorluk (günlük ortalama) | 5,0 | 4,8 | 4,5 | 4,5 | 4,3 | 4,0 | 4,0 | 3,8 | 3,8 | 3,5 | 3,5 | 3,3 | 3,0 |

3. haftanın işaretleri (ağrı / zorluk): 5 Nisan Kedi-deve 2 / 3, Köprü 3 / 4, Çene 2 / 3, Boyun yana 2 / 4 (ortalama 2,3 /
3,5) · 6 Nisan Kedi-deve 2 / 3, Köprü 3 / 4, Boyun yana 2 / 3, Çene yapılmadı (2,3 / 3,3) · 7 Nisan Kedi-deve 2 / 3.

Üç kol (her biri ana andan ayrılır, birbirine karışmaz):
- **Askı kolu (7 Nisan):** 09:30'da Köprü kurma ağrı 7, zorluk 4 ile işaretlenir → plan askıda (TD-1e), 9 / 20. 10:12'de
  anket güncellenir (cevaplar aynı). Olumlu sonuç: Köprü kurmanın yapılmamış 7 günü (8, 10, 12, 13, 14, 15, 17 Nisan)
  3 × 12 tekrar → 2 × 8 tekrar (kuralın en azı: set 2, tekrar 8), plan aktif. Riskli sonuç (değişik cevap: belirtilerde
  "Geceleri geçmeyen ağrı") → plan sonlandırıldı.
- **Kilit kolu (13 Nisan Salı):** uzman 12 Nisan'da Boyun yana esnetmenin onayını kaldırdı (K-17). 4. hafta (12-18 Nisan):
  12 Nisan diğer üçü yapıldı (Kedi-deve 1 / 2, Köprü 2 / 3, Çene 1 / 2); bu hafta 3 / 15 (%20; kilitli 5 egzersiz
  sayılmaz).
- **Bitiş kolu (19 Nisan):** plan 72 / 80 (%90) ile tamamlandı (TD-1i): 1. hafta 17, 2. hafta 16, 3. hafta 19, 4. hafta
  20 (4. haftanın her günü Kedi-deve 1 / 2, Köprü 2 / 3, Çene 1 / 2, Boyun yana 1 / 2).

**İP-14 ekleri (uzman paneli).** Aynı an: 7 Nisan 2027 Çarşamba 09:30, uzman Dr. Fzt. Elif Kara, yönetici Kerem Aydın;
ikinci uzman **Fzt. Deniz Uçar**. Ayşe'nin planı panelde **K-0042** kodudur (ad, e-posta, doğum tarihi yok; K-19).
Sistemde **37 plan**: 2 onay bekliyor, 18 aktif, 1 askıda, 9 tamamlandı, 7 sonlandırıldı. Son uzman kararına göre 28 uygun,
3 uygun değil, 6 incelenmedi. Planlar oluşturulma tarihine göre yeniden eskiye sıralanır.

| Kod | Bölgeler | Durum | Oluşturuldu | İlerleme | Uzman kararı |
|-----|----------|-------|-------------|----------|--------------|
| K-0057 | Omuz, Diz | Onay bekliyor | 7 Nisan 2027 | Başlamadı | İncelenmedi |
| K-0056 | Bel | Aktif | 5 Nisan 2027 | 7 / 60 · %12 | İncelenmedi |
| K-0055 | Boyun | Askıda | 1 Nisan 2027 | 13 / 60 · %22 | İncelenmedi |
| K-0054 | Diz | Sonlandırıldı (kullanıcı reddetti) | 31 Mart 2027 | Başlamadı | İncelenmedi |
| K-0051 | Bel, Diz | Aktif | 28 Mart 2027 | 30 / 80 · %38 | İncelenmedi |
| K-0042 | Bel, Boyun | Aktif | 22 Mart 2027 | 41 / 80 · %51 | İncelenmedi |
| K-0048 | Omuz | Aktif | 17 Mart 2027 | 38 / 80 · %48 | Uygun değil (Elif Kara, 2 Nisan; önce Deniz Uçar "Uygun", 30 Mart) |
| K-0045 | Bel | Sonlandırıldı | 12 Mart 2027 | 20 / 80 · %25 | Uygun değil (Deniz Uçar, 20 Mart) |
| K-0039 | Diz | Tamamlandı | 1 Mart 2027 | 56 / 60 · %93 | Uygun değil (Elif Kara, 29 Mart) |

- **K-0042** (Ayşe, örnek inceleme): anket 22 Mart 2027 — yaş 52, boy 165 cm, kilo 72 kg, Az hareketli, Bel ve Boyun,
  kronik rahatsızlık ve belirti yok, ameliyat ve travma "Hayır". Plan ve işaretler § 1.1 ve İP-22 ekleri; 6 Nisan Köprü
  kurmanın notu: "Son setlerde belimde hafif çekilme oldu." Elif Kara'nın kararı (XP-2b): **Uygun**, 7 Nisan 2027 09:40,
  not "Dozlar kademeli artıyor; bel ve boyun dengeli."
- **K-0055** (askıda): anket 1 Nisan — yaş 34, boy 178, kilo 81, Orta, Boyun, kronik ve belirti yok. Plan 1 – 28 Nisan;
  günler 1. günden (1 Nisan Perşembe) sayılır. Egzersiz günleri 1, 2, 3, 5, 6. gün (4. ve 7. gün dinlenme); her gün Çene
  içe çekme 2 × 20 sn, Boyun yana esnetme 2 × 15 sn, Boyun döndürme 2 × 10 tekrar; haftada 15, planda 60. 1. hafta (1 – 7
  Nisan): 1 Nis 3/3, 2 Nis 3/3, 3 Nis 2/3 (Boyun döndürme yapılmadı), 5 Nis 3/3, 6 Nis 2/3 → 13. 6 Nisan Boyun yana
  esnetme ağrı 8, zorluk 5, not "Sağa eğilince boynumda keskin bir ağrı oldu." → plan askıda (K-13; eşik 7); Boyun
  döndürme o gün yapılmadı. Diğer işaretler ağrı 2-3, zorluk 2-3.
- **K-0057** (onay bekliyor, bugün 09:12 oluşturuldu): anket — yaş 61, boy 160, kilo 68, Az hareketli, Omuz ve Diz,
  kronik "Kemik erimesi (osteoporoz)", belirti yok. Her egzersiz gününde Kol çevirme, küçük daireler 2 × 10 tekrar ·
  Kürek kemiği sıkıştırma 2 × 10 tekrar · Düz bacak kaldırma 2 × 10 tekrar · Ayak bileği pompalama 2 × 15 tekrar (set 2:
  yoğunluk sınırı taslağı); egzersiz günleri 1-4 ve 6, dinlenme 5 ve 7.

**İP-31 ekleri (hesap ve SUS).** Ayşe 22 Mart 2027 10:02'de kaydoldu ve açık rıza verdi; son girişi 7 Nisan 09:28. Profil ve
Verilerim ana anda (7 Nisan): 1 anket (22 Mart), 1 aktif plan (41 / 80, %51), 13 günde 41 işaret (İP-22 ekleri), tek not 6 Nisan
Köprü kurma "Son setlerde belimde hafif çekilme oldu.". SUS teklifi 29 Mart'tan (plan 7 gündür aktif, K-21) beri açık; Ayşe
henüz cevaplamadı. Örnek cevaplar 4, 2, 4, 1, 4, 2, 5, 2, 4, 2 → puan 2,5 × (16 + 16) = 80 (gösterilmez).
- **Şifre sıfırlama kolu:** 8 Nisan 2027 Perşembe 20:15, Ayşe şifresini unutur; kod e-postasına gider (örnek yanlış yazım
  "482951"). Ayrı kol: ana andan sonradır, diğer kollara karışmaz.
- **Uzmanın ilk girişi:** Kerem Aydın 15 Mart 2027 Pazartesi Fzt. Deniz Uçar'ın hesabını açtı; Deniz 11:20'de geçici şifreyle
  girer ve AU-5'i görür.
- **Silme kolu:** Ayşe 7 Nisan'da hesabını siler (ST-3b … AU-2e).

**Klinik kurallar (8):**

| Kural (açıklama) | Tür | Durum | Sürüm | Kullanılan sürüm | Güncellendi |
|------------------|-----|-------|-------|------------------|-------------|
| Açıklanamayan kilo kaybı · Ağrıyla birlikte ateş · Bacaklarda giderek artan güçsüzlük · Geceleri geçmeyen ağrı · İdrar ya da dışkı kontrolünü kaybetme · Kasık bölgesinde uyuşma (6 kural) | Kırmızı bayrak | Onaylı (Elif Kara, 1 Mart 2027) | 1 | 1 | 1 Mart 2027 |
| Planı durduran ağrı ve zorluk eşiği | Eşik | Uzman onayı bekliyor | 2 | 1 (ağrı 7, zorluk 9) | 6 Nisan 2027 |
| Kemik erimesi olanlarda set sayısı en çok 2 | Yoğunluk sınırı | Uzman onayı bekliyor (hiç onaylanmadı) | 1 | 1 (taslak) | 29 Mart 2027 |

- Eşik 2. sürümü Deniz Uçar 6 Nisan'da kaydetti: zorluk 9 → 8, ağrı 7 aynı. 1. sürümü Elif Kara 1 Mart'ta onayladı.
  Elif Kara 7 Nisan'da 2. sürümü onaylar (XP-8b): eşikler ağrı 7, zorluk 8 olur.
- Yoğunluk sınırını Kerem Aydın 29 Mart'ta ekledi (koşul: kronik rahatsızlık "Kemik erimesi (osteoporoz)", set en çok
  2); onaylı sürümü olmadığı için taslak kullanılıyor (K-18).
- Listeler onaylı (Elif Kara, 1 Mart 2027): kronik rahatsızlıklar 4 (Bel fıtığı, Boyun fıtığı, Kemik erimesi
  (osteoporoz), Romatoid artrit), belirtiler 6 (kırmızı bayrak kurallarıyla aynı).
- Sürüm çakışması (XP-4f): Elif Kara Köprü kurmanın formunu 09:30'da açtı; Kerem Aydın 09:41'de 3. sürümü kaydetti
  (açıklamayı değiştirdi); Elif Kara 09:45'te "Kaydet"e bastı.

**İP-32 ekleri (tanıtım ve yönetim).** Aynı gün, 7 Nisan 2027 Çarşamba; yönetici Kerem Aydın 09:20'de girdi, Genel bakış,
Kullanıcılar ve İstatistik 09:50'de, uzman hesabı 09:52'de, Giriş kayıtları 09:55'te.
- **Hesaplar 48:** 44 kullanıcı, 3 uzman, 1 yönetici (09:52'den sonra 49). Uzmanlar Dr. Fzt. Elif Kara (1 Şubat 2027),
  Fzt. Deniz Uçar (15 Mart 2027), **Fzt. Burak Tekin** (1 Mart 2027; Kerem Aydın 2 Nisan 2027 10:15'te kapattı, pasif).
  Yeni uzman **Fzt. Selin Koç** (`selin.koc@ornek.com`) 09:52'de açılır. Uzmanın unvanı ayrı alandır (KAPSAM § 6, 10 Aralık
  2026). Kullanıcı listesinin ilk sayfası bu belge § 35.1.
- **Genel bakış:** 44 kullanıcı · 18 aktif plan (1 askıda, 2 onay bekliyor) · bugün 1 plan (K-0057, 09:12) · 125 onaylı
  egzersiz, 3'ü onay bekliyor (İP-03 ve İP-14 ekleriyle aynı).
- **Başarı ölçüleri (K-20):** U = 28 / 31 = %90,3 (incelenen 31 plan, son karara göre 28 uygun, 3 uygun değil). D = 1.204 /
  1.486 = %81,0 (aktif olmuş 32 planın günü gelmiş, kilitsiz egzersizleri).
- **SUS (K-21):** 9 cevap: 80 · 72,5 · 85 · 67,5 · 90 · 77,5 · 70 · 82,5 · 75 (Ayşe henüz cevaplamadı). x̄ = 77,8 · s = 7,3 ·
  t = (77,78 − 68) / (7,34 / √9) = 4,00 · sd = 8 · iki yönlü p = 0,004 (Python ile hesaplandı). Aralıklar: 90–100 1 ·
  80–89,9 3 · 70–79,9 4 · 60–69,9 1 · 50–59,9 0 · 0–49,9 0.
- **Planlar duruma göre:** Onay bekliyor 2 · Aktif 18 · Askıda 1 · Yeniden değerlendiriliyor 0 · Tamamlandı 9 ·
  Sonlandırıldı 7 = 37.
- **Giriş kayıtları:** son 7 günde 312 kayıt, 23'ü başarısız; bugün 2 başarısız. İlk sayfa bu belge § 37.1.

### 1.2 Kabuk: üst çubuk ve "tanı koymaz" şeridi (§ 7.1, § 7.2)

- **Giriş yapılmış kullanıcı sayfaları** (TD, SV, PL, EX, GE): üst çubuk yazı-logo "FizyoPlan", menü **Bugün** `today` ·
  **Planım** `calendar_month` · **İlerleme** `show_chart` · **Profil** `person`, sağda profil dairesi "AY". 44 em altında
  "Menü" düğmesi ve aşağı açılan panel (§ 7.1). Site Bugün sayfasında açılır.
  Seçili menü öğesi: TD-1'de Bugün; EX-1'de Bugün (Bugün'den açılır; Planım'dan açılınca Planım); PL-5 ve PL-6'da Planım;
  PR-1'de İlerleme; SV-1, PL-1 … PL-4 ve GE'de hiçbiri.
  Planım PL-5a'yı, İlerleme PR-1a'yı açar (İP-22); Profil ve profil dairesi ST-1a'yı açar (İP-31); "Çıkış yap"
  Profil sayfasındadır (KAPSAM § 9 ST-1). ST-1, ST-2 ve ST-3'te menüde Profil seçilidir; SU-1'de hiçbiri.
- **Giriş yapılmamış sayfalar** (AU-1, AU-2; çıkış yapmış kullanıcıda GE-2): § 7.1 "giriş yapılmamış" üst çubuğu.
  Yazı-logo tanıtım sayfasına gider (LA-1a; sayfa İP-37'de kodlanana kadar giriş sayfasına).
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
| Doğum tarihi | 100 yaştan büyük ya da ileri tarih (sunucu) | "Doğum tarihini kontrol edin." |
| E-posta | kayıtlı (`ERR_EMAIL_EXISTS`) | "Bu e-postayla bir hesap var. Giriş yapın ya da başka bir e-posta yazın." |
| E-posta | 254 karakterden uzun | "E-posta en çok 254 karakter olabilir." |
| Şifre | kurala uymuyor | "Şifre en az 8 karakter olmalı, harf ve rakam içermeli." |
| Şifre | 72 bayttan uzun (bcrypt sınırı; Türkçe harf 2 bayt) | "Şifre çok uzun; daha kısa bir şifre seçin." |
| Açık rıza | işaretsiz | "Hesap açmak için açık rıza kutusunu işaretleyin." Özetteki bağlantı adı: "Açık rıza" |
| — | çok deneme (`ERR_RATE_LIMITED`, K-27) | özetin yerinde `warning` uyarısı: "Çok fazla deneme yaptınız." · "Güvenliğiniz için işlemi kısa bir süre durdurduk. Birkaç dakika sonra tekrar deneyin." |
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
| 3.5 | Bağlantı | § 7.5 | "Şifremi unuttum" → AU-3a (yazılan e-posta taşınır) |
| 3.6 | Ana düğme | § 7.5, tam genişlik | "Giriş yap" (bekleme: "Giriş yapılıyor…") |
| 3.7 | Alt satır | | "Hesabınız yok mu? " + "Kayıt olun" → AU-1a |

- Boş alanla basınca alan hatası: "E-posta adresinizi yazın." / "Şifrenizi yazın." (§ 7.8 özetiyle).
- Yanlış bilgide hangi alanın yanlış olduğu söylenmez (uyarı kutusu, alanlar kırmızı olmaz).
- **Giriş sonrası:** kullanıcı → TD-1 (ya da oturumu düşen sayfa) · uzman → XP-1 Planlar (İP-14) · yönetici → AD-1
  Genel bakış (İP-32) (KAPSAM § 9.3, İP-03) · uzmanın (ve seed ile açılan yöneticinin) ilk girişi → AU-5a.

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

**AU-2e · Hesap silindikten sonra** (silme kolu, İP-31) — `success` kutusu (`check_circle`): **"Hesabınız silindi."** "Bütün
verileriniz silindi. FizyoPlan'ı kullandığınız için teşekkür ederiz." Alanlar boş; odak kutuda. Tanıtım sayfası (LA-1,
İP-37) gelince silme oraya döner, kutu orada çıkar.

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
  Salı" + metin düğme "Şimdi işaretle". Kilitli kart (K-17): § 7.13 kilitli şeridi, düğme yok ve kart açılmaz (TD-1m);
  listede bekleyenlerden sonra, yapılanlardan önce durur ve sayaçlara girmez.
- Hafta şeridi (§ 7.14) 5-11 Nisan: 5 yapıldı · 6 kısmen ("3/4") · 7 bugün · 8 gelecek · 9 dinlenme · 10 gelecek ·
  11 dinlenme. Açıklama satırı: "yapıldı · bugün · dinlenme (kesik kenar)".
- **Dokununca:** "Başla" ve "Şimdi işaretle" → EX-1 (o egzersiz, o gün) · "Planımın tamamı" → PL-5a · menü
  Planım / İlerleme → PL-5a / PR-1a · Profil ve profil dairesi → ST-1 (İP-31).
- **Erişilebilirlik:** her kart `<article>`, başlığı egzersiz adı (`h3`). "Başla" düğmesinin erişilebilir adı "Köprü
  kurma: başla". Hafta günü: "7 Nisan Çarşamba, bugün, 4 egzersizden 1'i yapıldı".

### 4.2 Plan durumuna göre sayfa

| Durum | Başlık açıklaması | Gövde | Ana eylem |
|-------|-------------------|-------|-----------|
| Anket yok | "Hoş geldiniz, Ayşe." | Boş blok (§ 7.21) `edit_note` | "Anketi doldur" → SV-1a |
| Anket var, açık plan yok (ya da plan reddedildi / sonlandırıldı) | — | Boş blok `event_note` | "Plan oluştur" → PL-1a |
| Onay bekliyor | rozet "Onay bekliyor" | Bilgi kutusu | "Planı incele" → PL-4a |
| Aktif | rozet "Aktif" | bu belge § 4.1 | "Başla" |
| Askıda | rozet "Askıda" | `danger` kutusu + "Bu hafta" kartı (salt okunur) | "Ne yapmalıyım?" → PL-6a (anket güncellendiyse PL-6b) |
| Yeniden değerlendiriliyor | rozet "Yeniden değerlendiriliyor" | bilgi kutusu (`autorenew`): **"Planınız yeniden değerlendiriliyor."** "Birkaç saniye sürer; sonucu Planım'da görebilirsiniz." (çerçeve yok; durum kısa sürer) | "Sonucu gör" → PL-6c |
| Tamamlandı | rozet "Tamamlandı" | `success` kutusu | "Yeni plan oluştur" → PL-1a |

SUS teklifi (K-21, İP-31): plan 7 gündür aktifse ya da bittiyse, cevaplanana kadar sol sütunun en altında
"Kullanılabilirlik anketi" kartı (bu belge § 31.1); "Sonra" yarına kadar gizler.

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
· "Ne yapmalıyım?" (ana) → PL-6a. Egzersiz listeleri yok; "Bu hafta" kartı 9 / 20 · %45 (son kayıt sayılır).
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
"Yeni plan oluştur" (ana) → PL-1a ve "Anketi güncelle" (metin) → SV-1g. Altında SUS teklif kartı (İP-31; bu kolda Ayşe
daha önce "Sonra" demiştir): "Ankete başla" → SU-1a, "Sonra".

**TD-1j · Onaydan hemen sonra** (22 Mart, PL-4a'da "Planı onayla") — Bildirim "Planınız başladı.". Rozet "Aktif",
açıklama "1. hafta, 1. gün · 4 egzersizden 0'ı yapıldı". Kartlar 1. hafta dozlarıyla: Kedi-deve esnetmesi 2 × 8 tekrar
(sıradaki), Köprü kurma 2 × 10 tekrar, Çene içe çekme 2 × 20 sn, Boyun yana esnetme 2 × 15 sn. "Bu hafta yapılmayanlar"
yok. Hafta şeridi 22-28 Mart: 22 bugün, 26 ve 28 dinlenme, diğerleri gelecek; 0 / 20 · %0.

**TD-1k · Yükleniyor** — Kabuk ve şerit hazır; başlık yerinde iki iskelet çizgisi, "Bu hafta" kartı ve üç egzersiz kartı
şeklinde iskelet (`aria-busy`, "Yükleniyor").

**TD-1l · Hata** — Başlık "Bugün, 7 Nisan Çarşamba" durur (tarih tarayıcıdan); içerik yerinde GE-1b kutusu ("Bağlantı
kurulamadı." … "Tekrar dene").

**TD-1m · Kilitli egzersiz** (13 Nisan Salı, kilit kolu; İP-22, K-17) — Başlık "Bugün, 13 Nisan Salı" + rozet "Aktif",
açıklama "4. hafta, 2. gün · 3 egzersizden 0'ı yapıldı" (kilitli egzersiz sayılmaz). Bugünün egzersizleri: Kedi-deve
esnetmesi (Bel · Kolay, 3 × 10 tekrar, sıradaki, "Başla" ana) · Köprü kurma (Bel · Orta, 3 × 12 tekrar, "Başla"
çerçeveli) · Çene içe çekme (Boyun · Kolay, 3 × 30 sn, "Başla" çerçeveli) · Boyun yana esnetme (Boyun · Kolay, 2 × 25 sn)
kilitli: simge kutusunda `lock`, alt satırda `warningContainer` şerit `lock` "Bu egzersiz uzman incelemesinde, şimdilik
yapmayın."; düğme yok, kart açılmaz. "Bu hafta yapılmayanlar" yok. "Bu hafta" kartı 12-18 Nisan: 12 yapıldı · 13 bugün
("0/3") · 14 ve 15 gelecek · 16 dinlenme · 17 gelecek · 18 dinlenme; "3 / 15 egzersiz · %20".

**TD-1n · SUS teklifi** (7 Nisan, İP-31, K-21) — TD-1a ve sol sütunun en altında, "Bu hafta yapılmayanlar"ın altında kart:
`h2` "Kullanılabilirlik anketi" · "FizyoPlan'ı geliştirmemize yardım edin: 10 kısa soru, yaklaşık 2 dakika." · çerçeveli
"Ankete başla" (`rate_review`) → SU-1a · metin "Sonra" → kart kalkar, bildirim "Yarın yeniden soracağız.".

**TD-1o · SUS gönderildikten sonra** (7 Nisan) — TD-1a, kart yok; bildirim "Teşekkürler, cevaplarınız kaydedildi.".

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
  ("Anketiniz kaydedildi."); plan askıdaysa PL-6b'ye döner (aynı bildirimle).

| Adım | Başlık (`h2`) | Alanlar | Hata metni |
|------|---------------|---------|------------|
| 1 Vücut | "Vücut bilgileriniz" | Yaş (pasif, "52", yardım "Doğum tarihinizden hesaplanır.") · Boy (birim "cm") · Kilo (birim "kg", bir ondalık olabilir: "72,5"); rakam klavyesi (kiloda ondalık klavye) | "Boyunuzu yazın." / "Boy 100 ile 250 cm arasında olmalı." / "Boyunuzu tam sayı olarak yazın." · "Kilonuzu yazın." / "Kilo 30 ile 300 kg arasında olmalı." / "Kiloyu en çok bir ondalıkla yazın." |
| 2 Aktivite | "Gün içinde ne kadar hareketlisiniz?" | 3 seçim kartı (§ 7.9): "Az hareketli" – "Günün çoğu oturarak geçiyor." · "Orta" – "Haftada 1-3 gün yürüyüş ya da spor." · "Çok hareketli" – "Haftada 4 gün ve üstü spor." | "Birini seçin." |
| 3 Ağrı bölgesi | "Ağrınız nerede?" | § 7.11 silüet + liste Boyun · Omuz · Bel · Diz; yardım "Birden fazla seçebilirsiniz." | "En az bir bölge seçin." |
| 4 Kronik | "Kronik bir rahatsızlığınız var mı?" | yardım "Doktorunuzun koyduğu bir tanı varsa seçin."; onay kutuları (uzman listesinden; taslak: "Bel fıtığı", "Boyun fıtığı", "Kemik erimesi (osteoporoz)", "Romatoid artrit") + ayırıcı + "Hiçbiri" | "Birini seçin; yoksa "Hiçbiri"ni seçin." |
| 5 Belirtiler | "Şu belirtilerden biri var mı?" | onay kutuları (uzman listesinden; taslak: "Kasık bölgesinde uyuşma", "İdrar ya da dışkı kontrolünde sorun", "Açıklanamayan kilo kaybı", "Ağrıyla birlikte ateş", "Geceleri geçmeyen ağrı", "Bacaklarda giderek artan güçsüzlük") + "Hiçbiri"; sonra iki segment (§ 7.9) "Evet / Hayır": "Yakın zamanda ameliyat oldunuz mu?" ve "Ağrınız bir düşme, kaza ya da darbeyle mi başladı?" | listede "Birini seçin; yoksa "Hiçbiri"ni seçin." · segmentte "Evet ya da Hayır'ı seçin." |
| 6 Özet | "Cevaplarınızı kontrol edin" | § 7.26 özet listesi (Boy ve kilo · Aktivite · Ağrı bölgeleri · Kronik rahatsızlıklar · Belirtiler · Ameliyat · Darbe) + "Kaydettiğinizde planınız bu cevaplara göre hazırlanır." | — |

- "Hiçbiri" seçilince listedeki diğer kutular kalkar; başka bir kutu seçilince "Hiçbiri" kalkar.
- Liste yüklenemezse (uzman listeleri sunucudan gelir) adımın yerinde GE-1b/c kutusu.
- Güncellemede son anketteki bir madde uzman listesinden kalkmışsa o cevap düşer; soruda başka cevap kalmadıysa özet
  satırında "Cevaplanmadı" yazar ve "Kaydet" o adımı açar (Fehmi, 2026-12-07).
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

- **Planım'dan açılınca** (İP-22): geri bağlantısı "Planım" (seçili hafta adreste durduğu için aynı haftaya döner),
  menüde Planım seçili; sayfanın geri kalanı aynı.

**EX-1h · Kilitli egzersiz** (13 Nisan, kilit kolu; Planım'daki kilitli satırdan; İP-22, K-17) — Geri bağlantısı
"Planım" → PL-5d; menüde Planım seçili. Başlık "Boyun yana esnetme" + rozet "Uzman incelemesinde" (`lock`, § 2.3);
açıklama "Boyun · Kolay · 4. hafta, 2. gün". `warning` uyarı kutusu (`lock`): **"Bu egzersiz uzman incelemesinde,
şimdilik yapmayın."** "Uzman yeniden onaylayınca videosu ve adımları burada görünür ve egzersizi işaretleyebilirsiniz.
Planınızın diğer egzersizleri sürüyor." Video, doz kartı, adımlar ve "Tamamladım" yok (Fehmi, 9 Ara 2026: yapılmaması
gereken hareketin videosu gösterilmez). K-28 şeridi kabukta durur.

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
| İzin yok (403, `ERR_FORBIDDEN`) | `lock_person` | "Bu sayfayı görme izniniz yok." | "Bu sayfa hesabınızın erişebileceği sayfalardan biri değil." | "Bugün'e dön" (uzman ve yönetici için panel kabuğunda "Panele dön" → rolün açılış sayfası, bu belge § 13) |

### 12.2 Çerçeveler

**GE-1a · Yükleniyor (genel)** — Kullanıcı kabuğu; genel iskelet.

**GE-1b · Bağlantı yok** — Kullanıcı kabuğu; başlık yerinde iskelet yok, bağlantı kutusu.

**GE-1c · Sunucu hatası** — Kullanıcı kabuğu; sunucu kutusu.

**GE-2a · Sayfa bulunamadı** — Kullanıcı kabuğu (giriş yapılmış), 404 blok.

**GE-2b · İzin yok** — Kullanıcı kabuğu, 403 blok (kullanıcı panel adresini açmış).

## 13. Panel kabuğu (uzman, yönetici)

**Görev:** Uzman ve yöneticinin uzun oturumda listeler, kayıtlar ve onaylar arasında dolaşması (an: masaüstü, uzun
oturum). Kurallar: K-2 (rol kontrolü), K-19 (panelde kullanıcı adı, e-posta, doğum tarihi yok), KAPSAM § 9.3-9.4.

- **Kenar menü (§ 7.17), 56 em ve üstü:** yazı-logo "FizyoPlan" · menü · en altta "Ayarlar" (`settings`, ST-2b; İP-31),
  "Uzman · Dr. Fzt. Elif Kara" (ya da "Yönetici · Kerem Aydın") ve "Çıkış yap" (`logout`).
  - Uzman: **Planlar** `assignment` · **Egzersizler** `directions_run` · **Klinik kurallar** `rule` (başlıksız).
  - Yönetici: "Yönetim" başlığı altında **Genel bakış** `dashboard` · **Kullanıcılar** `group` · **Giriş kayıtları**
    `history` · **İstatistik** `monitoring`; "İçerik" başlığı altında uzmanın üç öğesi.
- **56 em altında:** üstte 64 çubuk, solda "FizyoPlan", sağda "Menü"; panel aynı öğeleri alt alta, en altta "Ayarlar",
  ayırıcı, ad ve rol, "Çıkış yap".
- Seçili öğe sayfanın bölümüdür: Egzersizler, egzersiz ayrıntısı ve formunda "Egzersizler".
- **Açılış:** uzman Planlar (XP-1a), yönetici Genel bakış (AD-1a); bunlar menünün ilk öğesidir.
- K-28 şeridi panelde yok. Yazı-logo rolün açılış sayfasına gider.
- **Her sayfada (bu belge § 1.4 gibi):** yükleniyor iskeleti, bağlantı / sunucu hatası kutusu (GE-1b, GE-1c) içeriğin
  yerinde, kabuk durur; oturum dolunca AU-2d; yetkisiz sayfada (uzman bir yönetici sayfasını açarsa) GE-2b bloğu panel
  kabuğunda, düğmesi "Panele dön". Panel sayfaları da 375'te yatay kaymaz (tablo kart listesine döner).
- **Dokununca:** "Çıkış yap" → oturum kapanır, AU-2a (bildirim "Çıkış yaptınız."). Planlar → XP-1a, Egzersizler →
  XP-3a, Klinik kurallar → XP-5a; yönetici: Genel bakış → AD-1a, Kullanıcılar → AD-2a, Giriş kayıtları → AD-4a,
  İstatistik → AD-5a (İP-32).
- Seçili öğe: Planlar, Plan inceleme'de "Planlar"; Klinik kurallar, kural ayrıntısı ve formunda "Klinik kurallar";
  uzman hesabı formu ve ayrıntısında "Kullanıcılar".
- Metin kuralı (panel): tarih yılla birlikte "26 Şubat 2027"; sürüm "Sürüm 2" (tabloda "Sürüm" sütununda yalnız sayı).

## 14. XP-3 · Egzersizler (liste kalıbı)

**Görev:** Kütüphanedeki egzersizleri bulmak, onay bekleyenleri ayırmak ve bir egzersizi açmak (an: uzman paneli,
masaüstü). Kurallar: K-16 (onay yalnız uzmanda), KAPSAM § 7 ("uzman onayı bekliyor"). Bu sayfa **liste kalıbıdır**:
Planlar, Klinik kurallar, Kullanıcılar ve Giriş kayıtları aynı düzenle çizilir (İP-14, İP-32).

### 14.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | Egzersizler seçili |
| 2 | Başlık | § 7.3, `h1` | "Egzersizler"; açıklama "128 egzersiz · 3'ü onay bekliyor"; sağda (telefonda altında) ana düğme "Yeni egzersiz" (`add`) |
| 3 | Filtre çubuğu | § 7.19 | arama "Egzersiz ara" (ada göre) · açılır liste "Bölge: Tümü" (Tümü, Bel, Boyun, Omuz, Diz) · "Zorluk: Tümü" (Tümü, Kolay, Orta, Zor) · çipler "Tümü" / "Onay bekleyen · 3" / "Onaylı" (etiket "Onay durumu") · "Filtreleri temizle" (yalnız filtre varken) |
| 4 | Tablo | § 7.18 | sütunlar Ad · Bölge · Zorluk · Onay · Sürüm (sağa yaslı) · Güncellendi; varsayılan ada göre A → Z; Ad ve Güncellendi sıralanabilir |
| 5 | Sayfalama | § 7.20 | "1–20 / 128 egzersiz" · 1 2 3 … 7 |

- 44 em altında tablo kart listesine döner: ad bağlantısı, "Bel · Orta · Sürüm 2", altında onay rozeti.
- Onay rozeti: "Onaylı" (`verified`) ya da "Uzman onayı bekliyor" (`pending`), § 2.3.
- Arama yazarken kısa bir duraksamadan sonra (0,3 sn) tablo güncellenir; arama düğmesi yok. Filtre değişince sayfa
  1'e döner ve adres çubuğuna yazılır (§ 7.19).
- Yönetici aynı sayfayı görür (onay filtresi dahil); farkı yalnız ayrıntı sayfasında (bu belge § 15).
- **Dokununca:** ad → o egzersizin ayrıntısı (XP-7) · "Yeni egzersiz" → XP-4b · çip, liste, arama → tablo süzülür ·
  sütun başlığı → sıralama değişir (yeniden basınca ters) · sayfa numarası → o sayfa.
- **Erişilebilirlik:** tablo `<caption>` gizli "Egzersizler, ada göre sıralı"; sıralı sütunda `aria-sort`; çipler
  `aria-pressed`; süzülünce sonuç sayısı `aria-live="polite"` ile okunur ("3 egzersiz").

### 14.2 Çerçeveler

**XP-3a · Liste** (uzman) — Düzen § 14.1, filtre yok ("Tümü" seçili); tablo § 1.1'deki 20 satır; ikinci satır
üzerine gelinmiş görünümde.

**XP-3b · Onay bekleyenler** — "Onay bekleyen · 3" çipi seçili; tablo üç satır: Boyun izometrik güçlendirme, Duvarda
omuz kaydırma, Kapı aralığında göğüs esnetme; sayfalama "1–3 / 3 egzersiz", sayfa numarası yok; "Filtreleri temizle"
görünür.

**XP-3c · Sonuç yok** — Arama "kalça", Bölge "Boyun". Tablonun yerinde boş blok (§ 7.21) `search_off`: "Bu filtrelere
uyan egzersiz yok." · "Aramayı ya da filtreleri değiştirip tekrar deneyin." · "Filtreleri temizle" (çerçeveli).
Sayfalama yok.

**XP-3d · Kütüphane boş** (ilk kurulum) — Açıklama satırı yok, filtre çubuğu ve başlıktaki "Yeni egzersiz" yok. Boş
blok `directions_run`: "Henüz egzersiz yok." · "İlk egzersizi ekleyin; uzman onayladıktan sonra planlara girer." ·
"Yeni egzersiz" (ana) → XP-4b.

**XP-3e · Yükleniyor** — Başlık ve filtre çubuğu hazır; tablo yerinde başlık satırı ve 6 satır iskelet (telefonda 4
kart iskeleti).

**XP-3f · Bağlantı hatası** — Başlık ve filtre çubuğu durur; tablo yerinde GE-1b kutusu ("Bağlantı kurulamadı." …
"Tekrar dene").

## 15. XP-7 · Egzersiz ayrıntısı (ayrıntı kalıbı)

**Görev:** Uzmanın bir egzersizi olduğu gibi (kullanıcının göreceği hâliyle) okuyup onaylaması ya da onayını
kaldırması; düzenlemeye geçmek (an: uzman paneli). Kurallar: K-16 (onay yalnız uzman, onaylayan ve tarih saklanır,
düzenlenen onaylı egzersiz yeni sürüm olarak onay bekler), K-17 (onay kalkınca aktif planlarda kilit). Bu sayfa
**ayrıntı kalıbıdır**: Plan inceleme (XP-2) ve yönetim ayrıntıları aynı düzenle çizilir (İP-14, İP-32).
Sayfa KAPSAM § 9.3'e İP-03'te eklendi (Fehmi, 6 Ara 2026).

### 15.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | Egzersizler seçili |
| 2 | Geri bağlantısı | § 7.3 | "Egzersizler" → XP-3 (filtreler adresten geri gelir) |
| 3 | Ayrıntı başlığı | § 7.27 | ad (`h1`) + onay rozeti; açıklama "Bel · Orta · Sürüm 2"; eylemler (aşağıda) |
| 4 | Durum kutusu (varsa) | § 7.7 | onay bekleyen sürümde `warning` kutusu |
| 5 | Sol sütun | — | açıklama (`bodyLarge`, satır en çok 680) · video (§ 7.22, oynatma denetimiyle) · "Nasıl yapılır?" (`h2`) + numaralı adımlar |
| 6 | Sağ sütun: "Bilgiler" kartı | § 7.26 salt okunur | Bölge · Zorluk · Ölçü (Tekrar / Süre) · Set sayısı "2 – 3" · Tekrar "8 – 15" (ya da Süre "20 – 40 sn") · Uygun olmadığı rahatsızlıklar |
| 7 | Sağ sütun: "Onay ve sürüm" kartı | § 7.26 salt okunur | Onay durumu · Onaylayan · Onay tarihi · Sürüm · Aktif planlarda ("14 plan") |

- 56 em altında tek sütun: başlık, durum kutusu, sol sütunun içeriği, sonra iki kart.
- **Eylemler (rol ve duruma göre):**

| Rol | Onaylı | Onay bekliyor |
|-----|--------|---------------|
| Uzman | "Düzenle" (çerçeveli, `edit`) · "Onayı kaldır" (çerçeveli) | "Onayla" (ana, `verified`) · "Düzenle" (çerçeveli) |
| Yönetici | "Düzenle" | "Düzenle"; durum kutusunda ek cümle "Onaylamayı yalnız uzman yapabilir." |

- **Dokununca:** "Düzenle" → XP-4a · "Onayla" → onaylanır, XP-7d · "Onayı kaldır" → XP-7c · video "Durdur" / "Oynat".
- **Onayı kaldırınca** (XP-7c'de "Onayı kaldır"): bildirim "Onay kaldırıldı."; rozet "Uzman onayı bekliyor"; `warning`
  kutusu **"Bu egzersizin onayı kaldırıldı."** "Yeni planlara girmez; 14 aktif planda kilitli. Yeniden onayladığınızda
  kilit kalkar." Eylemler onay bekleyen sütunundaki gibi (ayrı çerçeve yok).
- **Olmayan kayıt** (silinmiş adres): GE-2a bloğu panel kabuğunda, düğme "Egzersizlere dön".
- **Erişilebilirlik:** sayfa açılınca odak `h1`'de; "Onayla" ya da "Onayı kaldır"dan sonra basılan düğme kaybolduğu
  için odak `h1`'e gider; bildirim `role="status"` ile okunur.

### 15.2 Çerçeveler

**XP-7a · Onaylı egzersiz** (uzman, Köprü kurma) — Rozet "Onaylı"; açıklama "Bel · Orta · Sürüm 2"; eylemler "Düzenle",
"Onayı kaldır". Bilgiler: Bölge Bel · Zorluk Orta · Ölçü Tekrar · Set sayısı 2 – 3 · Tekrar 8 – 15 · Uygun olmadığı
rahatsızlıklar Bel fıtığı. Onay ve sürüm: Onaylı · Dr. Fzt. Elif Kara · 26 Şubat 2027 · Sürüm 2 · 14 plan.

**XP-7b · Onay bekleyen sürüm** (uzman, Duvarda omuz kaydırma) — Rozet "Uzman onayı bekliyor"; açıklama "Omuz · Kolay
· Sürüm 4"; `warning` kutusu (`pending`): **"Bu sürüm uzman onayı bekliyor."** "Onaylanana kadar bu egzersiz yeni
planlara girmez. 5 aktif plan onaylı 3. sürümle sürüyor." Eylemler "Onayla" (ana), "Düzenle". Onay ve sürüm: Onay
bekliyor · Son onaylı sürüm "3 · Dr. Fzt. Elif Kara · 2 Mart 2027" · Sürüm 4 · Aktif planlarda "5 plan (3. sürüm)".
Uygun olmadığı rahatsızlıklar "Yok".

**XP-7c · "Onayı kaldır" penceresi** — § 7.15 pencere, XP-7a'nın üstünde. Başlık "Onayı kaldırmak istiyor musunuz?"
Metin: "Köprü kurma yeni planlara girmez ve 14 aktif planda kilitlenir: kullanıcılar "Bu egzersiz uzman incelemesinde,
şimdilik yapmayın." uyarısını görür ve egzersizi işaretleyemez. Yeniden onayladığınızda kilit kalkar." Eylemler
"Vazgeç" (metin, önce odaklanır) · "Onayı kaldır" (ana).

**XP-7d · Onaylandıktan sonra** (XP-7b'de "Onayla") — Bildirim "Egzersiz onaylandı."; rozet "Onaylı"; durum kutusu
yok; eylemler "Düzenle", "Onayı kaldır". Onay ve sürüm: Onaylı · Dr. Fzt. Elif Kara · 7 Nisan 2027 · Sürüm 4 · Aktif
planlarda "5 plan (3. sürüm)" (planlar kendi sürümünü korur, K-16).

**XP-7e · Yönetici görünümü** (Kerem Aydın, Duvarda omuz kaydırma) — Yönetici menüsü (Egzersizler seçili). XP-7b ile
aynı; kutunun metni sonunda "Onaylamayı yalnız uzman yapabilir."; tek eylem "Düzenle" (çerçeveli).

**XP-7f · Yükleniyor** — Geri bağlantısı hazır; başlık iki çizgi, video (16:9), dört satır ve iki kart şeklinde
iskelet.

## 16. XP-4 · Egzersiz formu (form kalıbı)

**Görev:** Yeni egzersiz eklemek ya da var olanı düzenlemek; kaydetmenin onayı ve planları nasıl etkilediğini önceden
söylemek (an: uzman paneli, uzun form). Kurallar: K-16 (her kayıt sürümü 1 artırır; yeni ya da düzenlenen egzersiz onay
bekler; mevcut planlar kendi sürümünü korur), KAPSAM § 6 (ad ≤ 100, açıklama ≤ 2000), K-8 (doz sınırları klinik
filtrenin sınırlarıdır). Bu sayfa **form kalıbıdır**: Klinik kural formu (XP-6) ve uzman hesabı (AD-3) aynı düzenle
çizilir (İP-14, İP-32).

### 16.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | Egzersizler seçili |
| 2 | Geri bağlantısı | § 7.3 | düzenlemede "Köprü kurma" → XP-7a; eklemede "Egzersizler" → XP-3a |
| 3 | Başlık | § 7.3 | "Egzersizi düzenle" + açıklama "Köprü kurma · Sürüm 2" / "Yeni egzersiz" |
| 4 | Durum kutusu | § 7.7 | düzenlemede `warning`, eklemede bilgi (aşağıda) |
| 5 | Hata özeti (hatada) | § 7.8 | "N alanı düzeltin:" + bağlantılar |
| 6 | Bölüm "Temel bilgiler" | § 7.28 | Ad (metin) · Bölge (açılır liste: Seçin, Bel, Boyun, Omuz, Diz) · Zorluk (segment Kolay / Orta / Zor) · Açıklama (çok satırlı, sayaç "0 / 2000") |
| 7 | Bölüm "Nasıl yapılır?" | § 7.28 | Adımlar (çok satırlı, en az 6 satır yüksekliği); yardım "Her adımı ayrı satıra yazın; kullanıcı numaralı liste olarak görür." |
| 8 | Bölüm "Video" | § 7.28 + § 7.22 | Video adresi (zorunlu, metin; KAPSAM § 6, Fehmi, 6 ve 11 Ara 2026); yardım "Videonun sitedeki adresi, örneğin /videolar/kopru-kurma.mp4. Videosuz egzersiz kaydedilemez."; altında "Önizleme" (`labelLarge`) ve video çerçevesi; adres boşsa önizleme yerinde `videocam_off` "Video eklenmedi." |
| 9 | Bölüm "Doz sınırları" | § 7.28 | yardım "Plan bu sınırların dışına çıkamaz."; Ölçü (segment Tekrar / Süre) · Set sayısı (§ 7.8 sayı aralığı) · Tekrar (sayı aralığı) ya da Süre (sayı aralığı, birim "sn") |
| 10 | Bölüm "Uygun olmadığı rahatsızlıklar" | § 7.28 + § 7.9 | yardım "Bu rahatsızlıklardan birini seçen kullanıcının planına girmez."; onay kutuları uzman listesinden (taslak: Bel fıtığı, Boyun fıtığı, Kemik erimesi (osteoporoz), Romatoid artrit) + ayırıcı + "Hiçbiri" |
| 11 | Eylemler | § 7.28 | "Vazgeç" (metin) · "Kaydet" (ana) |

- **Durum kutusu metinleri:**
  - Düzenleme, onaylı egzersiz (`warning`, `info`): **"Kaydedince 3. sürüm oluşur ve uzman onayı bekler."** "Onaylanana
    kadar bu egzersiz yeni planlara girmez; 14 aktif plan şimdiki 2. sürümle devam eder." (KAPSAM K-16, Fehmi, 6 Ara
    2026)
  - Düzenleme, zaten onay bekleyen egzersiz (`warning`, `info`): **"Kaydedince 5. sürüm oluşur."** "Egzersiz onay
    beklemeye devam eder."
  - Yeni egzersiz (bilgi, `info`): **"Kaydedince egzersiz uzman onayı bekler."** "Onaylanana kadar hiçbir plana girmez."
- Ölçü "Süre" seçilince "Tekrar" aralığı gizlenir, "Süre" aralığı görünür (yazılan değerler durur).
- "Hiçbiri" seçilince diğer kutular kalkar; başka kutu seçilince "Hiçbiri" kalkar (SV-1 ile aynı).
- **Dokununca:** "Kaydet" → doğrular; hata yoksa XP-4e, sonra ayrıntı sayfası: onaylı egzersiz düzenlendiyse onay
  bekleyen sürüm (XP-7b kalıbı) ve bildirim "Kaydedildi. Yeni sürüm uzman onayı bekliyor."; yeni egzersizde aynı kalıp
  ve bildirim "Egzersiz eklendi. Uzman onayı bekliyor." · "Vazgeç", geri bağlantısı, menü → form değiştiyse XP-4d,
  değişmediyse doğrudan geri.
- **Hata metinleri** (alanın altında ve özette aynı):

| Alan | Durum | Metin |
|------|-------|-------|
| Ad | boş / 100'den uzun | "Egzersizin adını yazın." / "Ad en çok 100 karakter olabilir." |
| Bölge | seçilmedi | "Bir bölge seçin." |
| Zorluk | seçilmedi | "Zorluğu seçin." |
| Açıklama | boş / 2000'den uzun | "Kısa bir açıklama yazın." / "Açıklama en çok 2000 karakter olabilir." |
| Adımlar | boş | "En az bir adım yazın." |
| Video adresi | boş / kurala uymuyor | "Video adresini yazın." / "Video adresi /videolar/ ile başlayan bir .mp4 dosyası olmalı." |
| Set, tekrar, süre aralığı | boş | "En az ve en çok değeri yazın." |
| Set, tekrar, süre aralığı | tam sayı değil ya da 0 | "0'dan büyük bir tam sayı yazın." |
| Set, tekrar, süre aralığı | en az > en çok | "En az değer en çok değerden büyük olamaz." |
| Uygun olmadığı rahatsızlıklar | hiçbiri seçilmedi | "Birini seçin; yoksa "Hiçbiri"ni seçin." |
| — | bağlantı / sunucu | özetin yerinde GE-1b / GE-1c metni; yazılanlar durur |

- **Erişilebilirlik:** her bölüm `<section aria-labelledby>` başlığıyla; Zorluk, Ölçü ve sayı aralıkları `<fieldset>`;
  önizleme videosu `aria-label` "Önizleme: Köprü kurma videosu".

### 16.2 Çerçeveler

**XP-4a · Onaylı egzersizi düzenle** (Köprü kurma) — Geri "Köprü kurma"; başlık "Egzersizi düzenle", açıklama "Köprü
kurma · Sürüm 2"; düzenleme `warning` kutusu; alanlar § 1.1'deki değerlerle dolu (Açıklama "65 / 2000"); Ölçü
"Tekrar"; Set 2 – 3, Tekrar 8 – 15; "Bel fıtığı" seçili. Önizlemede video.

**XP-4b · Yeni egzersiz** — Geri "Egzersizler"; başlık "Yeni egzersiz"; bilgi kutusu; alanlar boş, Bölge "Seçin",
Zorluk seçimsiz, Ölçü "Tekrar", önizleme "Video eklenmedi.", hiçbir kutu seçili değil.

**XP-4c · Hata özeti** (yeni egzersiz, "Kaydet"e basılmış; odak özette) — Özet "3 alanı düzeltin:" · "Ad" · "Video
adresi" · "Set sayısı". Ad boş → "Egzersizin adını yazın."; Bölge Omuz, Zorluk Kolay, açıklama ve adımlar dolu; Video
adresi `https://video.ornek.com/omuz.mp4` → "Video adresi /videolar/ ile başlayan bir .mp4 dosyası olmalı."; Set 3 – 2 → "En az değer en çok değerden
büyük olamaz." (iki kutu da kırmızı); Tekrar 10 – 15; "Hiçbiri" seçili.

**XP-4d · Kaydetmeden çık penceresi** — XP-4a'da adımlar değiştirilmiş, geri bağlantısına basılmış. § 7.28 penceresi:
"Değişiklikler kaydedilmedi" · "Çıkarsanız bu sayfada yazdıklarınız silinir." · "Sayfada kal" (çerçeveli, önce
odaklanır) · "Kaydetmeden çık" (tehlikeli) → XP-7a.

**XP-4e · Kaydediliyor** — XP-4a; "Kaydet" yerinde gösterge + "Kaydediliyor…", ikinci basış engelli, "Vazgeç" pasif.

**XP-4f · Sürüm çakışması** (İP-14; KAPSAM K-16, Fehmi, 10 Ara 2026) — XP-4a'da adımlar değiştirilmiş, "Kaydet"e
basılmış, ama form açıldıktan sonra başkası yeni sürüm kaydetmiş (§ 1.1). Sunucu kaydetmez; yazılanlar durur. Durum
kutusunun yerinde `warning` kutusu (`warning`, `role="alert"`, odak kutuda): **"Bu egzersiz siz düzenlerken
değişti."** "Kerem Aydın bugün 09:41'de 3. sürümü kaydetti. Yazdıklarınız duruyor. "Yine de kaydet"e basarsanız sizin
hâliniz 4. sürüm olur ve onun değişikliklerinin yerine geçer; o da uzman onayı bekler." Kutunun içinde bağlantı (§ 7.5
yeni sekme) "3. sürümü yeni sekmede aç". Başlığın açıklaması "Köprü kurma · Sürüm 2" kalır. Eylemler "Vazgeç" (metin) ·
"Yine de kaydet" (ana) → XP-4e → ayrıntı sayfası (onay bekleyen sürüm, bildirim "Kaydedildi. Yeni sürüm uzman onayı
bekliyor."). Klinik kural formunda (XP-6) aynı kutu, "egzersiz" yerine "kural".


## 17. PL-5 · Planım

**Görev:** Planın tamamını hafta hafta göstermek: hangi gün ne var, ne yapıldı, ne kaldı; bugün ve geçmiş günlerin
egzersizine geçmek; geçmiş planlara bakmak (an: evde, çoğu zaman Bugün'den "Planımın tamamı" ile). Kurallar: K-9, K-10,
K-12 (gelecek gün işaretlenmez), K-15, K-17 (kilitli egzersiz). Geçmiş plan salt okunur (KAPSAM § 9, Fehmi, 9 Ara 2026).

### 17.1 Düzen (aktif plan)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 1.2 | Planım seçili |
| 2 | Sayfa başlığı | § 7.3 | "Planım" + plan durum rozeti; açıklama "22 Mart – 18 Nisan · 3. hafta, 3. gün" |
| 3 | Durum kutusu (varsa) | § 7.7 | askıda, kilitli egzersiz (aşağıda) |
| 4 | Hafta değiştirici | § 7.29 | "1. hafta" … "4. hafta" + özet satırı "5 – 11 Nisan" · "20 egzersizden 8'i yapıldı" |
| 5 | Gün kartları | § 7.25 (satır durumu, tıklanır satır, bugün kartı) | seçili haftanın 7 günü |
| 6 | Geçmiş planlar (varsa) | § 7.30 | `h2` "Geçmiş planlar" + satırlar, yeniden eskiye |

- Varsayılan hafta: aktif ve askıdaki planda bu hafta; geçmiş planda son hafta (§ 7.29).
- Gün kartı başlığı: "Çarşamba · 7 Nisan"; bugünün kartında "Bugün" rozeti; sayaç "1 / 4 yapıldı" (gelecekte "4
  egzersiz").
- Satırlar (§ 7.25): bugün ve geçmiş günde durumlu ve bağlantı; gelecekte yalnız bölge, bağlantı değil. Planda ağrı ve
  zorluk "Ağrı 2, Zorluk 3" diye yapılan satırda yazar.
- Geçmiş planlar bölümü yalnız geçmiş plan varsa görünür; satırı o planı salt okunur açar (PL-5f).
- **Dokununca:** bugünün ya da geçmiş bir günün satırı → EX-1 (o egzersiz, o gün; geri bağlantısı "Planım") · hafta
  parçası → o hafta (sayfa kaymaz) · geçmiş plan satırı → PL-5f · durum kutularındaki düğmeler (aşağıda).
- **Erişilebilirlik:** gün kartları `<ol>`, başlıkları `h3`; satırın erişilebilir adı "Köprü kurma, 7 Nisan, bekliyor";
  hafta değişince özet satırı okunur (`aria-live`).

### 17.2 Plan durumuna göre

| Durum | Rozet | Kutu ve gövde |
|-------|-------|---------------|
| Aktif | "Aktif" | § 17.1 |
| Aktif, bu hafta kilitli egzersiz var | "Aktif" | `warning` kutusu (`lock`) + § 17.1 |
| Askıda | "Askıda" | `danger` kutusu (`pause_circle`) "Ne yapmalıyım?" → PL-6a; satırlar bağlantı değil |
| Yeniden değerlendiriliyor | "Yeniden değerlendiriliyor" | bilgi kutusu ("Planınız yeniden değerlendiriliyor." "Birkaç saniye sürer.") + "Sonucu gör" → PL-6c; satırlar bağlantı değil |
| Onay bekliyor | "Onay bekliyor" | bilgi kutusu + "Planı incele" → PL-4a; hafta görünümü yok (PL-4'te) |
| Açık plan yok, geçmiş plan var | — | boş blok + geçmiş planlar |
| Hiç plan yok | — | boş blok ("Plan oluştur"; anket yoksa "Önce sağlık anketini doldurun." + "Anketi doldur" → SV-1a, TD-1b metni) |
| Yükleniyor / bağlantı hatası | — | iskelet / GE-1b kutusu (başlık durur) |

### 17.3 Çerçeveler

**PL-5a · Aktif plan, 3. hafta** (7 Nisan, ana an) — Rozet "Aktif"; açıklama "22 Mart – 18 Nisan · 3. hafta, 3. gün".
"3. hafta" seçili; özet "5 – 11 Nisan" · "20 egzersizden 8'i yapıldı". Gün kartları (3. hafta dozları):
- Pazartesi · 5 Nisan "4 / 4 yapıldı": Kedi-deve esnetmesi Yapıldı · Ağrı 2, Zorluk 3 · 2 × 10 / Köprü kurma Yapıldı ·
  Ağrı 3, Zorluk 4 · 3 × 12 / Çene içe çekme Yapıldı · Ağrı 2, Zorluk 3 · 2 × 30 sn / Boyun yana esnetme Yapıldı · Ağrı 2,
  Zorluk 4 · 2 × 20 sn.
- Salı · 6 Nisan "3 / 4 yapıldı": Kedi-deve Yapıldı · Ağrı 2, Zorluk 3 / Köprü kurma Yapıldı · Ağrı 3, Zorluk 4 / Çene
  içe çekme **Yapılmadı** / Boyun yana esnetme Yapıldı · Ağrı 2, Zorluk 3.
- Çarşamba · 7 Nisan, **Bugün**, "1 / 4 yapıldı": Kedi-deve Yapıldı · Ağrı 2, Zorluk 3 / Köprü kurma Bekliyor / Çene içe
  çekme Bekliyor / Boyun yana esnetme Bekliyor.
- Perşembe · 8 Nisan "4 egzersiz" (gelecek) · Cuma · 9 Nisan Dinlenme · Cumartesi · 10 Nisan "4 egzersiz" · Pazar ·
  11 Nisan Dinlenme.
Geçmiş planlar bölümü yok (Ayşe'nin ilk planı). 6 Nisan Çene içe çekme → EX-1e; 7 Nisan Kedi-deve → EX-1d, Köprü kurma →
EX-1a, Çene içe çekme → EX-1b.

**PL-5b · Askıda** (7 Nisan, askı kolu; TD-1e ile aynı an) — Rozet "Askıda". `danger` kutusu (`pause_circle`):
**"Planınız askıya alındı."** "Egzersizler durduruldu. Planınıza devam etmek için anketinizi güncelleyip yeniden
değerlendirme isteyin." · "Ne yapmalıyım?" (ana) → PL-6a. "3. hafta" seçili; özet "20 egzersizden 9'u yapıldı". Bugünün
kartında Köprü kurma Yapıldı · Ağrı 7, Zorluk 4; Çene ve Boyun yana Bekliyor. Hiçbir satır bağlantı değildir, ok yok
(askıda egzersiz işaretlenmez, K-12).

**PL-5c · Onay bekliyor** (22 Mart, TD-1d ile aynı an) — Rozet "Onay bekliyor"; açıklama yok. Bilgi kutusu (`info`):
**"Planınız onayınızı bekliyor."** "4 haftalık planı inceleyip onaylayınca ilk gün bugün başlar." · "Planı incele"
(ana) → PL-4a. Hafta görünümü yok.

**PL-5d · 4. hafta, kilitli egzersiz** (13 Nisan Salı, kilit kolu) — Rozet "Aktif"; açıklama "22 Mart – 18 Nisan · 4.
hafta, 2. gün". `warning` kutusu (`lock`): **"Boyun yana esnetme uzman incelemesinde."** "Uzman yeniden onaylayana kadar bu
egzersizi yapmayın; işaretlenemez ve ilerlemenize sayılmaz. Planınızın diğer egzersizleri sürüyor." "4. hafta" seçili;
özet "12 – 18 Nisan" · "15 egzersizden 3'ü yapıldı". Gün kartları (4. hafta dozları):
- Pazartesi · 12 Nisan "3 / 3 yapıldı": Kedi-deve esnetmesi Yapıldı · Ağrı 1, Zorluk 2 · 3 × 10 / Köprü kurma Yapıldı ·
  Ağrı 2, Zorluk 3 · 3 × 12 / Çene içe çekme Yapıldı · Ağrı 1, Zorluk 2 · 3 × 30 sn / Boyun yana esnetme **Uzman
  incelemesinde** · 2 × 25 sn.
- Salı · 13 Nisan, **Bugün**, "0 / 3 yapıldı": üçü Bekliyor, Boyun yana esnetme Uzman incelemesinde → EX-1h.
- Çarşamba · 14 Nisan "3 egzersiz" (Boyun yana satırı kilitli durumuyla, bağlantı değil) · Perşembe · 15 Nisan "3
  egzersiz" · Cuma · 16 Nisan Dinlenme · Cumartesi · 17 Nisan "3 egzersiz" · Pazar · 18 Nisan Dinlenme.
Bugün kilitli olmayan satırlar ve 12 Nisan'ın yapılmış satırları EX-1'i açar (aynı kalıp).

**PL-5e · Açık plan yok, geçmiş plan var** (19 Nisan Pazartesi, bitiş kolu; TD-1i ile aynı an) — Rozet ve açıklama yok.
Boş blok (`event_note`): "Şu anda planınız yok." · "Yeni bir plan oluşturabilir ya da aşağıdan geçmiş planlarınıza
bakabilirsiniz." · "Yeni plan oluştur" (ana) → PL-1a. Geçmiş planlar: "22 Mart – 18 Nisan 2027" · "80 egzersizin 72'si
yapıldı (%90)" · "Tamamlandı" → PL-5f. (Sonlandırılan bir plan aynı satırda "Sonlandırıldı" rozetiyle görünür.)

**PL-5f · Geçmiş plan** (19 Nisan, PL-5e'deki satırdan) — Geri bağlantısı "Planım" → PL-5e. Başlık "22 Mart – 18 Nisan
planı" + rozet "Tamamlandı"; açıklama "80 egzersizin 72'si yapıldı (%90) · Geçmiş plan yalnız görüntülenir". "4. hafta"
seçili; özet "12 – 18 Nisan" · "20 egzersizden 20'si yapıldı". Beş egzersiz gününün kartında dört satır Yapıldı (Kedi-deve
Ağrı 1, Zorluk 2 · Köprü Ağrı 2, Zorluk 3 · Çene Ağrı 1, Zorluk 2 · Boyun yana Ağrı 1, Zorluk 2), Cuma ve Pazar Dinlenme;
bugün kartı yok. Satırlar bağlantı değildir. Menüde Planım seçili.

**PL-5g · Hiç plan yok** (22 Mart, anket kaydedildi; TD-1c ile aynı an) — Boş blok (`event_note`): "Henüz planınız yok." ·
"Sağlık anketinize göre size özel 4 haftalık bir plan oluşturabiliriz." · "Plan oluştur" (ana) → PL-1a.

**PL-5h · Yükleniyor** — Başlık yerinde iki iskelet çizgisi, hafta değiştirici şeklinde blok ve üç gün kartı iskeleti.

## 18. PL-6 · Plan askıda / yeniden değerlendirme

**Görev:** Kötü haberi sakin söylemek: plan neden durdu, ne yapmalı; kişiyi iki adımda (anketi güncelle → yeniden
değerlendir) sonuca götürmek ve sonucu açıkça göstermek (an: kötü haber, belki ağrılı). Kurallar: K-13, K-14 (anket
askıdan sonra güncellenmeden "Yeniden değerlendir" görünmez; Fehmi, 9 Ara 2026), K-4 (riskli sonuç).

### 18.1 Düzen (askıda)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 1.2 | Planım seçili (sayfa planın bir hâlidir) |
| 2 | Sayfa başlığı | § 7.3 | "Planınız askıda" + rozet "Askıda"; açıklama "22 Mart – 18 Nisan planı · 7 Nisan'da durduruldu" |
| 3 | Neden kutusu | § 7.7 `danger` `pause_circle` | **"Planınızı neden durdurduk?"** "Köprü kurma için 7 Nisan'da ağrıyı 7 olarak bildirdiniz. 7 ve üstü ağrı, güvenliğiniz için planı durdurur. Ağrınız şiddetliyse ya da geçmiyorsa bir uzmana başvurun." |
| 4 | Adımlar | `h2` `titleLarge` "Planınıza devam etmek için" + § 7.31 | iki adım (aşağıda) |

- **1. adım "Sağlık anketinizi güncelleyin":** "Ağrınız ya da sağlık durumunuz değiştiyse cevaplarınızı düzeltin;
  değişmediyse kontrol edip kaydedin." Şimdiki adımken "Anketi güncelle" (ana) → SV-1g (kaydedince PL-6b'ye döner).
  Bitince `check_circle` "Bugün 10:12'de güncellendi." + metin düğme "Anketi gör" → SV-1g.
- **2. adım "Yeniden değerlendirme isteyin":** "Planınız yeni cevaplarınıza ve son bildiriminize göre kontrol edilir: ya
  hafifletilerek sürer ya da güvenliğiniz için sonlandırılır." Açılmamışken düğme yok, yerine "Önce anketinizi
  güncelleyin."; şimdiki adımken "Yeniden değerlendir" (ana, `autorenew`) → PL-6c.
- Neden kutusunun sayısı ve egzersizi askıya alan bildirimden gelir; zorlukta "… zorluğu 9 olarak bildirdiniz. 9 ve üstü
  zorluk …".
- "Anket güncellendi" yalnız askıdan sonra kaydedilen anket için doğrudur (K-14); askıdan önceki kayıt sayılmaz.
- Plan askıda değilken bu adres açılırsa PL-5 açılır. "Yeniden değerlendir"e basıldığında plan artık askıda değilse ya
  da anket güncellenmemişse (`ERR_INVALID_STATE`, ör. başka sekme): `warning` kutusu "Planınızın durumu değişti."
  "Güncel durumu görmek için Planım sayfasına dönün." + "Planım'a dön".
- **Erişilebilirlik:** neden kutusu sayfa açılırken vardır (`role="alert"` yok); adım listesinde `aria-current="step"`;
  sonuç sayfası açılınca odak `h1`'de.

### 18.2 Sonuç

| Sonuç (K-14) | Başlık + rozet | Kutu | Gövde | Eylemler |
|--------------|----------------|------|-------|----------|
| Uygun → plan aktif | "Planınız yeniden başladı" + "Aktif" | `success` `check_circle` **"Planınız yeniden başladı."** "Güvenliğiniz için bir egzersizin dozunu azalttık. Ağrınız artarsa egzersizi durdurun ve bildirin." | § 7.32 değişiklik listesi | "Bugün'e dön" (ana) · "Planımı gör" (çerçeveli) |
| Uygun ama egzersiz kalmadı → sonlandırıldı | "Planınız sonlandırıldı" + "Sonlandırıldı" | `warning` `info` **"Planınızda egzersiz kalmadı."** "Dozu azaltılamayan egzersizleri güvenliğiniz için plandan çıkardık. Ağrınız sürüyorsa bir uzmana başvurun." | § 7.32 (hepsi "Plandan çıkarıldı") | "Yeni plan oluştur" (ana) → PL-1a · "Bugün'e dön" (metin) |
| Riskli ya da değerlendirilemedi → sonlandırıldı (K-4) | "Planınız sonlandırıldı" + "Sonlandırıldı" | `danger` `report` **"Bir uzmana başvurun."** "Şikâyetleriniz ağırsa acil sağlık hizmetine başvurun." | "Bu sonuca yol açan cevaplarınız" kartı (PL-2 gibi) + açıklama | "Anketi güncelle" (çerçeveli) → SV-1g · "Bugün'e dön" (metin) → TD-1c |
| Sistem hatası → askıda kalır | "Planınız askıda" + "Askıda" | `warning` `info` **"Planınız şu anda değerlendirilemedi."** "Sistemde geçici bir sorun oldu; planınız askıda kalıyor. Birkaç dakika sonra tekrar deneyin." | adımlar (1. bitti, 2. şimdiki) | "Yeniden değerlendir" |

- Sonlandırılan plan Planım'da "Geçmiş planlar"a geçer; kayıtları durur.
- Değerlendirilemedi (anket eksik) riskli sonuçla aynı sayfadır; kart yerine cümle: "Anketinizi değerlendiremedik.
  Cevaplarınızı kontrol edip yeni bir plan isteyebilirsiniz."

### 18.3 Çerçeveler

**PL-6a · Anket güncellenmedi** (7 Nisan 09:45, askı kolu) — § 18.1 düzeni; 1. adım şimdiki ("Anketi güncelle" ana),
2. adım açılmamış ("Önce anketinizi güncelleyin.").

**PL-6b · Anket güncellendi** (7 Nisan 10:12, SV-1g'de "Kaydet"ten sonra) — Bildirim "Anketiniz kaydedildi."; 1. adım
bitti ("Bugün 10:12'de güncellendi." + "Anketi gör"); 2. adım şimdiki, "Yeniden değerlendir" (ana); odak bu düğmede.

**PL-6c · Değerlendiriliyor** — Rozet "Yeniden değerlendiriliyor" (`autorenew`) başlık yerinde; ortada § 7.21 bekleme
bloğu: **"Planınız yeniden değerlendiriliyor"** "Anketiniz ve son bildiriminiz kontrol ediliyor. Birkaç saniye sürer."
Sonuç gelince kendiliğinden PL-6d, PL-6e ya da PL-6f. Vazgeç yok.

**PL-6d · Yeniden başladı** — § 18.2 ilk satır. Açıklama "22 Mart – 18 Nisan planı · 18 Nisan'da biter". Değişiklik
listesi: Köprü kurma · "3 × 12 tekrar" → "2 × 8 tekrar" · "Kalan 7 gün". "Bugün'e dön" Bugün'ü aktif hâliyle açar
(Köprü kurma bugün yapıldı sayılır); "Planımı gör" PL-5'i açar (kalan günlerde 2 × 8).

**PL-6e · Sonlandırıldı** (değişik cevap: belirtilerde "Geceleri geçmeyen ağrı") — § 18.2 üçüncü satır. Açıklama "22 Mart
– 18 Nisan planı · 7 Nisan'da sonlandırıldı". Kart "Bu sonuca yol açan cevaplarınız": "Geceleri geçmeyen ağrı".
Açıklama (`bodyLarge`): "Bu bir tanı değildir. Güncellediğiniz cevaplar, egzersize devam etmeden önce bir uzmanın sizi
görmesi gerektiğini gösteriyor. Planınızın kayıtları Planım'daki geçmiş planlarda durur."

**PL-6f · Değerlendirilemedi (sistem hatası)** — § 18.2 son satır; kutu adımların üstünde; 1. adım bitti, 2. adım
şimdiki ("Yeniden değerlendir" tekrar dener).

## 19. PR-1 · İlerleme

**Görev:** Kişiye planın ne kadarını yaptığını ve ağrısıyla zorluğunun zamanla nasıl değiştiğini göstermek;
motivasyon, ama oyunlaştırma yok (rozet, seri yok). Kurallar: K-12 (ağrı, zorluk), K-13 (eşikler), K-17 (kilitli
sayılmaz), K-20 (D'nin kullanıcı hâli). Güncel plan, açık plan yoksa son plan (KAPSAM § 9, Fehmi, 9 Ara 2026).

### 19.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 1.2 | İlerleme seçili |
| 2 | Sayfa başlığı | § 7.3 | "İlerleme" + plan durum rozeti; açıklama "22 Mart – 18 Nisan planı · 3. hafta, 3. gün" |
| 3 | Özet kartı | § 7.4 (PL-4 özet kartı düzeni) | dört sayı: "%51" planın yapılan kısmı · "41 / 80" yapılan egzersiz · "41 / 52" bugüne kadar planlanandan · "13" egzersiz günü |
| 4 | Sol sütun: "Ağrı ve zorluk" | § 7.33 | açıklama "Egzersiz günlerinde bildirdiğiniz değerlerin günlük ortalaması (0-10)."; grafik; "Tablo olarak göster" |
| 5 | Sağ sütun: "Haftalar" | § 7.4 + § 7.14 ilerleme çubuğu | dört satır: "1. hafta" (`labelLarge`) · "22 – 28 Mart" (`textSecondary`) · çubuk · "17 / 20 · %85" |

- 56 em ve üstünde iki sütun (`1fr` + 20 rem, Bugün gibi); altında tek sütun: özet, grafik, haftalar.
- Yüzde: yapılan / plandaki egzersiz (kilitli hariç), tam sayıya yuvarlanır (bu belge § 1.1). "Bugüne kadar
  planlanan" bugünün egzersizlerini de sayar.
- Haftalar: bu hafta satırında tarihten sonra " · bu hafta"; başlamamış hafta çubuksuz "Henüz başlamadı".
- Eşik sayıları ve çizgileri kuraldan gelir (K-13); tabloda eşik yok, grafikte var.
- Plan askıdaysa rozet "Askıda", grafikte askıya alan gün de görünür (ağrı 7 eşik çizgisinde); tamamlanmış son planda
  rozet "Tamamlandı", açıklama "22 Mart – 18 Nisan planı · tamamlandı", özet "%90" · "72 / 80" (ayrı çerçeve yok).
- **Dokununca:** "Tablo olarak göster" / "Grafik olarak göster" → PR-1b / PR-1a (aynı sayfada, sayfa kaymaz, odak
  düğmede kalır).
- **Erişilebilirlik:** grafik `role="img"` + özet etiketi ("Ağrı 3,8'den 2,0'a, zorluk 5,0'dan 3,0'a indi; 13 egzersiz
  günü."); tablo `<caption>` "Günlük ağrı ve zorluk ortalamaları"; her haftanın çubuğu `progressbar` ("1. hafta, 20
  egzersizden 17'si yapıldı").

### 19.2 Çerçeveler

**PR-1a · Grafik** (7 Nisan, ana an) — Rozet "Aktif". Özet "%51" · "41 / 80" · "41 / 52" · "13". Grafik § 1.1 İP-22
tablosundaki 13 gün; eşik çizgileri "Ağrı eşiği 7", "Zorluk eşiği 9". Haftalar: 1. hafta 22 – 28 Mart 17 / 20 · %85 ·
2. hafta 29 Mart – 4 Nisan 16 / 20 · %80 · 3. hafta 5 – 11 Nisan · bu hafta 8 / 20 · %40 · 4. hafta 12 – 18 Nisan Henüz
başlamadı.

**PR-1b · Tablo** — PR-1a; grafiğin yerinde tablo (§ 7.33 tablo hâli): Gün · Ağrı · Zorluk, 13 satır ("22 Mart" · "3,8" ·
"5,0" …); düğme "Grafik olarak göster" (`show_chart`).

**PR-1c · Henüz işaret yok** (22 Mart, TD-1j ile aynı an: plan bugün başladı) — Rozet "Aktif"; açıklama "22 Mart – 18
Nisan planı · 1. hafta, 1. gün". Özet "%0" · "0 / 80" · "0 / 4" · "0". Grafik kartının içinde boş blok (`show_chart`):
"Henüz işaretlenmiş egzersiz yok." · "Egzersizlerinizi yapıp işaretledikçe ağrı ve zorluk burada görünür." (eylem
yok, tablo düğmesi yok). Haftalar: 1. hafta · bu hafta 0 / 20 · %0, diğerleri "Henüz başlamadı".

**PR-1d · Plan yok** (22 Mart, anket kaydedildi; TD-1c ile aynı an) — Başlık "İlerleme", rozet ve açıklama yok. Boş blok
(`show_chart`): "Henüz planınız yok." · "Planınız başlayınca yaptığınız egzersizler ve ağrı ve zorluk değerleriniz
burada görünür." · "Plan oluştur" (ana) → PL-1a. Plan onay bekliyorsa aynı blok: "Planınız onayınızı bekliyor." ·
"Onaylayınca ilerlemeniz burada görünür." · "Planı incele" → PL-4a.

**PR-1e · Yükleniyor** — Başlık iki iskelet çizgisi, özet kartı, grafik kartı (yükseklik 15 rem) ve haftalar kartı
şeklinde iskelet.

## 20. XP-1 · Planlar

**Görev:** Uzmanın henüz incelemediği planları bulup açması; gerekirse bütün planlara durum, bölge ve karara göre bakması
(an: uzman paneli, masaüstü; girişten sonra açılan ilk sayfa). Kurallar: K-19 (anonim: yalnız kullanıcı kodu; ad,
e-posta, doğum tarihi yok), KAPSAM § 9.3. Liste kalıbı (bu belge § 14) ile çizilir.

### 20.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | Planlar seçili |
| 2 | Başlık | § 7.27 başlığı | "Planlar"; açıklama "37 plan · 6'sı incelenmedi"; eylem yok (planı kullanıcı oluşturur) |
| 3 | Filtre çubuğu | § 7.19 | arama "Kullanıcı kodu ara" · "Bölge: Tümü" (Tümü, Bel, Boyun, Omuz, Diz) · "Durum: Tümü" (Tümü, Onay bekliyor, Aktif, Askıda, Yeniden değerlendiriliyor, Tamamlandı, Sonlandırıldı) · çipler (etiket "Uzman kararı") "İncelenmedi · 6" / "Uygun değil · 3" / "Uygun" / "Tümü" · "Filtreleri temizle" (yalnız varsayılandan farklıyken) |
| 4 | Tablo | § 7.18 | sütunlar Kullanıcı · Bölgeler · Durum · Oluşturuldu · İlerleme (sağa yaslı) · Uzman kararı; varsayılan sıra Oluşturuldu yeniden eskiye (sütun başlığı sıralanabilir) |
| 5 | Sayfalama | § 7.20 | "1–6 / 6 plan" (tek sayfa: yalnız yazı) |

- **Açılış:** "İncelenmedi" çipi seçili (Fehmi, 10 Ara 2026). "Filtreleri temizle" de bu varsayılana döner (bütün
  planlar için "Tümü" çipi).
- Durum sütunu plan durumu rozeti (§ 2.3). İlerleme tabloda yalnız yüzde "%51" (sütunlar %130 yazıda da sığsın diye; ekran
  okuyucu "41 / 80 egzersiz, %51" okur, kart listesinde ve XP-2'de "41 / 80 · %51"); plan başlamadıysa § 7.18 değeri
  olmayan hücre "Başlamadı". Kullanıcı kodu satır atlamaz ("K-0042" bölünmez).
- Uzman kararı sütunu **son kararı** gösterir (birden çok uzman karar verdiyse en yenisi): "Uygun" / "Uygun değil"
  rozeti; karar yoksa değersiz hücre "İncelenmedi".
- 44 em altında kart listesi: kod bağlantısı, "Bel, Boyun · 22 Mart 2027 · 41 / 80 · %51", altında iki rozet (durum ve
  karar; karar yoksa "İncelenmedi" sözü).
- **Dokununca:** kullanıcı kodu → o planın incelemesi (XP-2) · çip, liste, arama → tablo süzülür, sayfa 1 · sütun başlığı
  → sıralama.
- **Erişilebilirlik:** `<caption>` gizli "Planlar, oluşturulma tarihine göre yeniden eskiye"; süzülünce "6 plan"
  `aria-live` ile okunur.

### 20.2 Çerçeveler

**XP-1a · İncelenmemiş planlar** (uzman, açılış) — "İncelenmedi · 6" seçili; tablo § 1.1'deki ilk altı satır (K-0057 …
K-0042); "Filtreleri temizle" yok; sayfalama "1–6 / 6 plan".

**XP-1b · Uygun değil** — "Uygun değil · 3" seçili; tablo K-0048, K-0045, K-0039 (karar sütununda "Uygun değil"
rozeti); "Filtreleri temizle" görünür; "1–3 / 3 plan".

**XP-1c · Sonuç yok** — Arama "K-0100", "İncelenmedi" seçili. Boş blok `search_off`: "Bu filtrelere uyan plan yok." ·
"Kodu ya da filtreleri değiştirip tekrar deneyin." · "Filtreleri temizle" (çerçeveli).

**XP-1d · Hiç plan yok** (ilk kurulum) — Açıklama satırı ve filtre çubuğu yok. Boş blok `assignment`: "Henüz plan
yok." · "Kullanıcılar plan oluşturdukça burada görünür." Eylem yok.

**XP-1e · Hepsi incelendi** — "İncelenmedi · 0" seçili; açıklama "37 plan · hepsi incelendi". Boş blok `task_alt`:
"İncelenmemiş plan yok." · "Bütün planlara karar verildi." · "Bütün planları göster" (çerçeveli; "Tümü" çipini seçer).

**XP-1f · Yükleniyor** — Başlık ve filtre çubuğu hazır; tablo yerinde başlık satırı ve 6 satır iskelet.

**XP-1g · Bağlantı hatası** — Başlık ve filtre çubuğu durur; tablo yerinde GE-1b kutusu.

Yönetici aynı sayfayı aynı varsayılanla görür (ayrı çerçeve yok); farkı XP-2'de.

## 21. XP-2 · Plan inceleme

**Görev:** Bir planı kullanıcıyı tanımadan okuyup (anket değerleri, plan, işaretler ve notlar) "Uygun" ya da "Uygun
değil" demek; kararını sonra değiştirebilmek (an: uzman paneli, masaüstü, dikkatli okuma). Kurallar: K-19 (anonim; uzman
başına bir karar, değiştirilebilir; karar planı değiştirmez), KAPSAM § 6 (not ≤ 500). Ayrıntı kalıbı (bu belge § 15).

### 21.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | Planlar seçili |
| 2 | Geri bağlantısı | § 7.3 | "Planlar" → XP-1 (filtreler adresten geri gelir) |
| 3 | Ayrıntı başlığı | § 7.27 | kod "K-0042" (`h1`) + plan durumu rozeti; açıklama "Bel, Boyun · 22 Mart – 18 Nisan 2027"; başlıkta eylem yok |
| 4 | Durum kutusu (varsa) | § 7.7 | askıdaki ya da onay bekleyen planda (aşağıda) |
| 5 | Sol sütun | § 7.29 + § 7.25 panel hâli | `h2` "Plan ve ilerleme"; hafta değiştirici (özet satırıyla); seçili haftanın gün kartları: satırlar bağlantı değil, notlu satırın altında "Not:" |
| 6 | Sağ sütun: "Uzman kararı" | § 7.34 | ilk kart |
| 7 | Sağ sütun: "Plan" | § 7.26 salt okunur | Durum · Tarihler · İlerleme "41 / 80 (%51)" · Son işaret "7 Nisan 2027" |
| 8 | Sağ sütun: "Kullanılan anket" | § 7.26 salt okunur | açıklama satırı "22 Mart 2027'de kaydedildi"; Yaş · Boy · Kilo · Aktivite düzeyi · Ağrı bölgeleri · Kronik rahatsızlıklar · Belirtiler · Yakın zamanda ameliyat · Travma geçmişi (yoksa "Yok") |

- 56 em altında tek sütun: başlık, durum kutusu, plan, sonra üç kart (§ 7.27, § 7.34).
- Varsayılan hafta: aktif ve askıdaki planda bu hafta, onay bekleyende 1. hafta, bitmiş planda son hafta (§ 7.29).
- Plan, kullanılan anket ve işaretler kullanıcının o planı oluşturduğu andaki hâliyle gösterilir; anket sonradan
  güncellendiyse "Kullanılan anket" yine planın anketidir.
- **Durum kutuları:**
  - Askıda (`danger`, `pause_circle`): **"Plan askıda."** "6 Nisan'da Boyun yana esnetme için ağrı 8 bildirildi (eşik
    7). Kullanıcı anketini güncelleyip yeniden değerlendirme isteyebilir."
  - Onay bekliyor (bilgi, `info`): **"Kullanıcı planı henüz onaylamadı."** "Onaylarsa 1. gün onay günü olur. Planı
    şimdiden inceleyebilirsiniz."
  - Aktif, tamamlanmış ve sonlandırılmış planda kutu yok (rozet yeter).
- **Uzman kararı kartı (§ 7.34) metinleri:** soru "Bu plan bu kullanıcı için uygun mu?"; seçenekler "Uygun" / "Uygun
  değil"; not etiketi "Not (isteğe bağlı)", yardım "Kullanıcı bu notu görmez.", sayaç "0 / 500"; "Karar planı
  değiştirmez."; düğme "Kararı kaydet"; kayıttan sonra "Dr. Fzt. Elif Kara · 7 Nisan 2027, 09:40", "Kararı değiştir";
  değiştirirken "Vazgeç" / "Kaydet". Başka uzmanların kararları kartın altında "Diğer uzmanların kararları" (§ 1.1'de
  K-0048: Deniz Uçar "Uygun", 30 Mart 2027).
- **Hata metinleri:** karar seçilmedi "Uygun ya da Uygun değil seçin." · not 500'den uzun "Not en çok 500 karakter
  olabilir." · bağlantı / sunucu: kartın içinde GE-1b / GE-1c kutusu, seçim ve not durur.
- **Dokununca:** "Kararı kaydet" → doğrular; hata yoksa kaydedilir (bildirim "Karar kaydedildi.", XP-2b) · "Kararı
  değiştir" → XP-2c · "Vazgeç" → önceki karar (XP-2b) · hafta seçici → o haftanın gün kartları · "Planlar" → XP-1.
- **Olmayan plan** (silinmiş hesap, K-22): GE-2a bloğu panel kabuğunda, düğme "Planlara dön".
- **Erişilebilirlik:** odak açılışta `h1`'de; gün kartlarındaki not satırı "Kullanıcının notu: …" diye okunur (gizli
  metin).

### 21.2 Çerçeveler

**XP-2a · İncelenmedi** (uzman, K-0042) — Rozet "Aktif"; açıklama "Bel, Boyun · 22 Mart – 18 Nisan 2027". Hafta "3.
hafta", özet "5 – 11 Nisan · 20 egzersizden 8'i yapıldı"; gün kartları PL-5a'daki 3. hafta (bugün 7 Nisan kartı "Bugün"
rozetli), satırlarda ok yok; Salı · 6 Nisan kartında Köprü kurma satırının altında **Not:** "Son setlerde belimde hafif
çekilme oldu." Karar kartı boş (seçim yok, not boş). Plan: Aktif · 22 Mart – 18 Nisan 2027 · 41 / 80 (%51) · 7 Nisan 2027.
Kullanılan anket: 52 · 165 cm · 72 kg · Az hareketli · Bel, Boyun · Yok · Yok · Hayır · Hayır.

**XP-2b · Karar kaydedildi** — XP-2a; bildirim "Karar kaydedildi."; kartta "Uygun" rozeti, "Dr. Fzt. Elif Kara · 7 Nisan
2027, 09:40", Not "Dozlar kademeli artıyor; bel ve boyun dengeli.", "Kararı değiştir".

**XP-2c · Kararı değiştir** — XP-2b'de "Kararı değiştir": segment "Uygun" seçili, not dolu ("46 / 500"); "Vazgeç",
"Kaydet".

**XP-2d · Askıda** (uzman, K-0055) — Rozet "Askıda"; açıklama "Boyun · 1 – 28 Nisan 2027"; askı kutusu. Hafta "1. hafta",
özet "1 – 7 Nisan · 15 egzersizden 13'ü yapıldı"; gün kartları Perşembe · 1 Nisan … Çarşamba · 7 Nisan (§ 1.1;
Pazar 4 Nisan ve Çarşamba 7 Nisan dinlenme); Salı · 6 Nisan kartında Boyun yana esnetme "Yapıldı · Ağrı 8, Zorluk 5" ve
**Not:** "Sağa eğilince boynumda keskin bir ağrı oldu.", Boyun döndürme "Yapılmadı". Karar kartı boş. Plan: Askıda · 1 –
28 Nisan 2027 · 13 / 60 (%22) · 6 Nisan 2027. Anket: 34 · 178 cm · 81 kg · Orta · Boyun · Yok · Yok · Hayır · Hayır.

**XP-2e · Onay bekleyen plan** (uzman, K-0057) — Rozet "Onay bekliyor"; açıklama "Omuz, Diz · onaylanınca başlar";
bilgi kutusu. Hafta "1. hafta", özet "Henüz başlamadı"; gün kartları "1. gün" … "7. gün" (5. ve 7. gün dinlenme),
satırlar gelecek görünümünde (§ 1.1 dört egzersiz). Plan: Onay bekliyor · Tarihler "Onaylanınca belli olur" · İlerleme
"Başlamadı". Anket: 61 · 160 cm · 68 kg · Az hareketli · Omuz, Diz · Kemik erimesi (osteoporoz) · Yok · Hayır · Hayır.

**XP-2f · Yönetici görünümü** (Kerem Aydın, K-0042, Elif Kara'nın kararından sonra) — Yönetici menüsü (Planlar seçili).
Kart başlığı "Uzman kararı"; soru ve segment yerine "Karar vermeyi yalnız uzman yapabilir."; altında "Uzman kararları":
"Uygun" · "Dr. Fzt. Elif Kara · 7 Nisan 2027, 09:40" ve notu.

**XP-2g · Karar seçilmeden kaydet** — XP-2a'da "Kararı kaydet": segment 2 px `danger` kenar, altında "Uygun ya da Uygun
değil seçin."; odak segmentin ilk seçeneğinde.

**XP-2h · Yükleniyor** — Geri bağlantısı hazır; başlık iki çizgi; solda hafta seçici ve üç gün kartı, sağda üç kart
şeklinde iskelet.

## 22. XP-5 · Klinik kurallar

**Görev:** Planı güvenli tutan kuralları (kırmızı bayraklar, eşik, yoğunluk sınırları) türlerine göre görmek, onay
bekleyenleri bulmak ve bir kuralı açmak; anketteki listeleri okumak (an: uzman paneli). Kurallar: K-16, K-18 (onay yalnız
uzmanda, son onaylı sürüm geçerli, onaylısı yoksa taslak; silme yok; listeler salt okunur), K-4, K-8, K-13. Liste kalıbı
(bu belge § 14), tür başına bir tablo.

### 22.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | Klinik kurallar seçili |
| 2 | Başlık | § 7.27 başlığı | "Klinik kurallar"; açıklama "8 kural · 2'si onay bekliyor"; ana düğme "Yeni kural" (`add`) |
| 3 | Filtre çubuğu | § 7.19 | arama "Kural ara" · çipler (etiket "Onay durumu") "Tümü" / "Onay bekleyen · 2" / "Onaylı" · "Filtreleri temizle" |
| 4 | Tür başına bölüm | `h2` + § 7.18 | sırayla "Kırmızı bayraklar" (6), "Eşik" (1), "Yoğunluk sınırları" (1); başlığın yanında sayı; her bölümde tablo: Kural · Durum · Sürüm (sağa yaslı) · Kullanılan sürüm (sağa yaslı) · Güncellendi; bölüm içinde açıklamaya göre A → Z |
| 5 | "Listeler" | `h2` + § 7.4 kart | açıklama "Kullanıcının ankette seçtiği listeler. Panelden değiştirilmez; bir değişiklik için proje ekibine yazın."; iki kart yan yana (44 em altında alt alta): "Kronik rahatsızlıklar" ve "Belirtiler (kırmızı bayrak)", her birinde onay rozeti, "4 seçenek" / "6 seçenek" ve madde listesi |

- Durum sütunu: "Onaylı" ya da "Uzman onayı bekliyor" rozeti. Kullanılan sürüm sütunu planlarda şu an uygulanan
  sürümdür (K-18): onaylı son sürüm; hiç onaylı yoksa "1 (taslak)".
- Sayfalama yok (kural sayısı az); süzülünce boş kalan bölüm gizlenir. Üç tablo aynı sütun genişliklerini kullanır
  (Kural %34, Durum %24, Sürüm %10, Kullanılan sürüm %16, Güncellendi %16), sütunlar alt alta hizalı durur.
- 44 em altında her tablo kart listesine döner: kural bağlantısı, "Sürüm 2 · kullanılan 1", altında rozet.
- **Dokununca:** kural → o kuralın ayrıntısı (XP-8) · "Yeni kural" → XP-6b · çip ve arama → süzülür.
- Silme düğmesi yok (K-18). Aramada sonuç yoksa XP-3c kalıbı ("Bu filtrelere uyan kural yok."). Boş kural listesi
  çerçevesi yok: kurallar tohum veriyle gelir; kuralı okunamayan sistemde plan oluşmaz (K-4).

### 22.2 Çerçeveler

**XP-5a · Liste** (uzman) — "Tümü" seçili; üç bölüm § 1.1'deki sekiz kuralla; Listeler bölümü.

**XP-5b · Onay bekleyenler** — "Onay bekleyen · 2" seçili; "Kırmızı bayraklar" bölümü gizli; Eşik ve Yoğunluk sınırları
birer satır; "Filtreleri temizle" görünür; Listeler bölümü durur.

**XP-5c · Yükleniyor** — Başlık ve filtre çubuğu hazır; üç tablo yerinde iskelet.

**XP-5d · Bağlantı hatası** — Başlık ve filtre çubuğu durur; bölümlerin yerinde GE-1b kutusu.

## 23. XP-8 · Klinik kural ayrıntısı

**Görev:** Uzmanın bir kuralı değiştirmeden okuması, onay bekleyen sürümün geçerli sürümden farkını görüp onaylaması;
düzenlemeye geçmek (an: uzman paneli). Kurallar: K-18 (onay yalnız uzman, sayfa salt okunur, onay penceresi yok; onaylı
kuralda "Onayı kaldır" yok), K-16 (sürüm). Ayrıntı kalıbı (bu belge § 15). Sayfa KAPSAM § 9.3'e İP-14'te eklendi
(Fehmi, 10 Ara 2026).

### 23.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | Klinik kurallar seçili |
| 2 | Geri bağlantısı | § 7.3 | "Klinik kurallar" → XP-5 |
| 3 | Ayrıntı başlığı | § 7.27 | açıklama (`h1`) + onay rozeti; açıklama satırı "Eşik · Sürüm 2"; eylemler (aşağıda) |
| 4 | Durum kutusu (varsa) | § 7.7 | onay bekleyen sürümde `warning` kutusu |
| 5 | Sol sütun | § 7.32 panelde + § 7.26 salt okunur | onay bekleyen değişiklik (varsa) · "Değerler" kartı (türe göre) · ne işe yaradığını söyleyen bir cümle (`bodyLarge`, satır en çok 680) |
| 6 | Sağ sütun: "Onay ve sürüm" | § 7.26 salt okunur | Onay durumu · Geçerli sürüm (onay bekliyorsa) · Onaylayan · Onay tarihi · Sürüm · Düzenleyen |

- **Değerler kartı türe göre:** Eşik → "Ağrı eşiği 7" · "Zorluk eşiği 8"; Kırmızı bayrak → "Belirti: Geceleri geçmeyen
  ağrı"; Yoğunluk sınırı → "Koşul: Kronik rahatsızlık · Kemik erimesi (osteoporoz)" · "En çok set 2" · "En çok tekrar: Sınır
  yok" · "En çok süre: Sınır yok".
- **Cümleler:** Eşik "Kullanıcı bir egzersizi işaretlerken ağrıyı ya da zorluğu bu değerde ya da üstünde bildirirse
  plan askıya alınır." · Kırmızı bayrak "Bu belirtiyi seçen kullanıcıya plan verilmez; bir uzmana başvurması söylenir."
  · Yoğunluk sınırı "Koşula uyan kullanıcının planında doz bu sınırları aşamaz; egzersizin kendi sınırı daha sıkıysa o
  geçerlidir."
- **Eylemler:** uzman, onay bekleyen sürüm → "Onayla" (ana, `verified`) · "Düzenle" (çerçeveli, `edit`); uzman, onaylı →
  "Düzenle"; yönetici → yalnız "Düzenle", kutuda ek cümle "Onaylamayı yalnız uzman yapabilir." Pencere yok: onay
  geri alınamayan ya da kullanıcıyı hemen kötü etkileyen bir eylem değildir (Fehmi, 10 Ara 2026).
- **Durum kutuları:**
  - Onay bekleyen sürüm, onaylı eski sürüm var (`warning`, `pending`): **"Bu sürüm uzman onayı bekliyor."**
    "Onaylanana kadar 1. sürüm geçerli: ağrı 7, zorluk 9."
  - Hiç onaylanmamış kural (`warning`, `pending`): **"Bu kural henüz onaylanmadı."** "Onaylı sürümü olmadığı için bu
    taslak şimdiden kullanılıyor: kemik erimesi seçen kullanıcıların planında set sayısı en çok 2."
- **Dokununca:** "Onayla" → onaylanır, XP-8b (bildirim "Kural onaylandı."; odak `h1`'e) · "Düzenle" → XP-6a (eşik
  örneği) · "Klinik kurallar" → XP-5a.
- **Olmayan kural:** GE-2a bloğu panel kabuğunda, düğme "Klinik kurallara dön".

### 23.2 Çerçeveler

**XP-8a · Onay bekleyen eşik** (uzman) — Başlık "Planı durduran ağrı ve zorluk eşiği", rozet "Uzman onayı bekliyor",
açıklama "Eşik · Sürüm 2"; eylemler "Onayla", "Düzenle"; kutu "Bu sürüm uzman onayı bekliyor." Solda § 7.32 kartı "Onay
bekleyen değişiklik": "Zorluk eşiği" 9 → 8, altında "Diğer değerler aynı."; "Değerler" kartı (bu sürüm): Ağrı eşiği 7 ·
Zorluk eşiği 8; eşik cümlesi. Onay ve sürüm: Onay durumu "Uzman onayı bekliyor" · Geçerli sürüm "1 · Dr. Fzt. Elif Kara
· 1 Mart 2027" · Sürüm 2 · Düzenleyen "Fzt. Deniz Uçar · 6 Nisan 2027".

**XP-8b · Onaylandıktan sonra** — Bildirim "Kural onaylandı."; rozet "Onaylı"; kutu ve fark kartı yok; eylem "Düzenle".
Değerler: Ağrı eşiği 7 · Zorluk eşiği 8. Onay ve sürüm: Onaylı · Dr. Fzt. Elif Kara · 7 Nisan 2027 · Sürüm 2 · Fzt. Deniz
Uçar · 6 Nisan 2027.

**XP-8c · Kırmızı bayrak** (uzman, onaylı) — Başlık "Geceleri geçmeyen ağrı", rozet "Onaylı", açıklama "Kırmızı bayrak ·
Sürüm 1"; eylem "Düzenle". Değerler: Belirti "Geceleri geçmeyen ağrı"; kırmızı bayrak cümlesi. Onay ve sürüm: Onaylı · Dr.
Fzt. Elif Kara · 1 Mart 2027 · Sürüm 1 · Düzenleyen "Dr. Fzt. Elif Kara · 1 Mart 2027".

**XP-8d · Taslak yoğunluk sınırı** (uzman) — Başlık "Kemik erimesi olanlarda set sayısı en çok 2", rozet "Uzman onayı
bekliyor", açıklama "Yoğunluk sınırı · Sürüm 1"; eylemler "Onayla", "Düzenle"; kutu "Bu kural henüz onaylanmadı."
Değerler: Koşul, En çok set 2, En çok tekrar ve En çok süre "Sınır yok"; yoğunluk cümlesi. Onay ve sürüm: Onay durumu "Uzman
onayı bekliyor" · Geçerli sürüm "1 (taslak)" · Sürüm 1 · Düzenleyen "Kerem Aydın · 29 Mart 2027".

**XP-8e · Yönetici görünümü** (Kerem Aydın, eşik) — Yönetici menüsü (Klinik kurallar seçili); XP-8a gibi, tek eylem
"Düzenle"; kutunun sonunda "Onaylamayı yalnız uzman yapabilir."

**XP-8f · Yükleniyor** — Geri bağlantısı hazır; başlık iki çizgi; solda iki kart, sağda bir kart şeklinde iskelet.

## 24. XP-6 · Klinik kural formu

**Görev:** Bir kuralı düzenlemek ya da yeni yoğunluk sınırı eklemek; kaydetmenin onayı ve planları nasıl etkilediğini
önceden söylemek (an: uzman paneli). Kurallar: K-18 (tür kayıttan sonra değişmez; tek eşik kuralı, belirti başına bir
kırmızı bayrak, yeni kural yoğunluk sınırı; onaylısı yoksa taslak hemen kullanılır), K-16 (her kayıt sürümü 1 artırır,
onay bekler; sürüm çakışması), KAPSAM § 6 (açıklama ≤ 500, eşik 0-10, en az bir sınır). Form kalıbı (bu belge § 16).
Koşul ve sınır JSON olarak yazılmaz: alanlar türe göre değişir (Fehmi, 10 Ara 2026).

### 24.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | Klinik kurallar seçili |
| 2 | Geri bağlantısı | § 7.3 | düzenlemede kuralın açıklaması → XP-8; eklemede "Klinik kurallar" → XP-5a |
| 3 | Başlık | § 7.3 | "Kuralı düzenle" + açıklama "Eşik · Sürüm 2" / "Yeni kural" |
| 4 | Durum kutusu | § 7.7 | aşağıda |
| 5 | Hata özeti (hatada) | § 7.8 | "N alanı düzeltin:" + bağlantılar |
| 6 | Bölüm "Kural" | § 7.28 | **Tür:** eklemede üç seçim kartı (§ 7.9) "Kırmızı bayrak" — "Bu belirtiyi seçen kullanıcıya plan verilmez." · "Eşik" — "Ağrı ya da zorluk bu değere ulaşınca plan durur." · "Yoğunluk sınırı" — "Bir rahatsızlıkta, bölgede ya da aktivite düzeyinde daha sıkı doz sınırı."; düzenlemede salt okunur satır "Tür: Eşik" + yardım "Tür kayıttan sonra değişmez." · **Açıklama** (çok satırlı, sayaç "0 / 500"; yardım "Listede ve sayfa başlığında görünür; kısa yazın.") |
| 7 | Türe göre bölüm | § 7.28 | Eşik → "Eşik değerleri": "Ağrı eşiği", "Zorluk eşiği" (kısa sayı kutuları, 0-10), yardım "Kullanıcı bu değeri ya da üstünü bildirirse plan askıya alınır." · Kırmızı bayrak → "Belirti": açılır liste (belirti listesinden) · Yoğunluk sınırı → "Koşul": "Neye uygulanır?" açılır liste (Kronik rahatsızlık, Ağrı bölgesi, Aktivite düzeyi) + ikinci açılır liste, etiketi seçime göre "Rahatsızlık" / "Bölge" / "Aktivite düzeyi"; "Sınırlar": yardım "En az birini yazın; boş bıraktığınız sınırda egzersizin kendi sınırı geçerli kalır.", "En çok set", "En çok tekrar", "En çok süre" (birim "sn"; kısa etiket, dar kutuda tek satır kalsın diye) |
| 8 | Eylemler | § 7.28 | "Vazgeç" (metin) · "Kaydet" (ana) |

- **Yeni kuralda pasif kartlar (§ 7.9):** "Eşik" nedeni "Eşik kuralı zaten var; değiştirmek için onu düzenleyin." ·
  "Kırmızı bayrak" nedeni "Listedeki her belirtinin kuralı var. Yeni belirti önce belirti listesine eklenmeli." Tür
  seçilene kadar türe göre bölüm görünmez; yerinde yardım "Türü seçince kuralın alanları açılır."
- **Durum kutusu metinleri:**
  - Düzenleme (`warning`, `info`): **"Kaydedince 3. sürüm oluşur ve uzman onayı bekler."** "Onaylanana kadar 1. sürüm
    geçerli kalır (ağrı 7, zorluk 9)." Hiç onaylanmamış kuralda ikinci cümle "Onaylı sürümü olmadığı için kaydettiğiniz
    hâli hemen kullanılır."
  - Yeni kural (bilgi, `info`): **"Kaydedince kural uzman onayı bekler."** "Onaylı sürümü olmadığı için kaydettiğiniz
    anda taslak olarak planlarda kullanılır."
- "Neye uygulanır?" değişince ikinci açılır liste o listenin seçeneklerini alır ve seçimi boşalır (Ağrı bölgesi: Bel, Boyun,
  Omuz, Diz; Aktivite düzeyi: Az hareketli, Orta, Çok hareketli; Kronik rahatsızlık: § 1.1 listesi).
- **Dokununca:** "Kaydet" → doğrular; hata yoksa XP-4e kalıbıyla kaydedilir, sonra kuralın ayrıntısı (XP-8) onay
  bekleyen sürümle: düzenlemede bildirim "Kaydedildi. Yeni sürüm uzman onayı bekliyor.", yenide "Kural eklendi. Uzman
  onayı bekliyor." · "Vazgeç", geri bağlantısı, menü → form değiştiyse XP-4d penceresi, değişmediyse doğrudan geri ·
  sürüm çakışmasında XP-4f kutusu ("Bu kural siz düzenlerken değişti.").
- **Hata metinleri** (alanın altında ve özette aynı):

| Alan | Durum | Metin |
|------|-------|-------|
| Tür | seçilmedi | "Kuralın türünü seçin." |
| Açıklama | boş / 500'den uzun | "Kuralı kısaca açıklayın." / "Açıklama en çok 500 karakter olabilir." |
| Ağrı eşiği, Zorluk eşiği | boş / aralık dışı ya da tam sayı değil | "Eşiği yazın." / "0 ile 10 arasında bir tam sayı yazın." |
| Belirti | seçilmedi | "Bir belirti seçin." |
| Koşul | liste seçilmedi | "Kuralın neye uygulanacağını seçin." |
| Sınırlar | hiçbiri yazılmadı | "En az bir sınır yazın." |
| Bir sınır | tam sayı değil ya da 0 | "0'dan büyük bir tam sayı yazın." |
| — | bağlantı / sunucu | özetin yerinde GE-1b / GE-1c metni; yazılanlar durur |

- **Erişilebilirlik:** tür kartları `RadioGroup` "Kuralın türü" (pasif kart atlanır, nedeni okunur); eşik ve sınır
  kutuları `<fieldset>` içinde.

### 24.2 Çerçeveler

**XP-6a · Eşiği düzenle** (XP-8a'da "Düzenle") — Geri "Planı durduran ağrı ve zorluk eşiği"; başlık "Kuralı düzenle",
açıklama "Eşik · Sürüm 2"; düzenleme kutusu; Tür "Eşik" (salt okunur); Açıklama "Planı durduran ağrı ve zorluk eşiği"
("35 / 500"); Ağrı eşiği 7, Zorluk eşiği 8.

**XP-6b · Yeni kural** — Geri "Klinik kurallar"; başlık "Yeni kural"; bilgi kutusu; üç tür kartı: Kırmızı bayrak ve Eşik
pasif, nedenleriyle; Yoğunluk sınırı seçilebilir, seçili değil; Açıklama boş ("0 / 500"); türe göre bölümün yerinde
yardım cümlesi.

**XP-6c · Yeni yoğunluk sınırı** — XP-6b'de "Yoğunluk sınırı" seçili; Açıklama "Diz ağrısında süreli egzersizler en çok
30 sn" ("45 / 500"); Neye uygulanır? "Ağrı bölgesi", Bölge "Diz"; Sınırlar: Set ve Tekrar boş, Süre en çok 30 sn.

**XP-6d · Hata özeti** (yeni yoğunluk sınırı, "Kaydet"e basılmış; odak özette) — Özet "3 alanı düzeltin:" · "Açıklama" ·
"Koşul" · "Sınırlar". Açıklama boş → "Kuralı kısaca açıklayın."; Neye uygulanır? "Kronik rahatsızlık", Rahatsızlık "Seçin" → "Kuralın
neye uygulanacağını seçin."; üç sınır boş → "En az bir sınır yazın."

## 25. AU-3 · Şifremi unuttum

**Görev:** Şifresini unutan kişinin (kullanıcı, uzman, yönetici) e-postasına sıfırlama kodu istemesi (an: giriş sayfasında
takılınca, çoğu telefonda). Kurallar: K-23 (hesap var mı yok mu söylenmez), K-27 (çok deneme), K-25 (kayıt).

### 25.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Üst çubuk | § 7.1 giriş yapılmamış | "FizyoPlan" · sağda "Giriş yap" (çerçeveli) → AU-2a |
| 2 | Şerit | § 7.2 | K-28 metni |
| 3 | Form kartı | § 7.4, en çok 480 | |
| 3.1 | Başlık | `h1` | "Şifrenizi mi unuttunuz?" |
| 3.2 | Açıklama | `bodyMedium` `textSecondary` | "Hesabınızın e-posta adresini yazın. Size 6 haneli bir sıfırlama kodu göndereceğiz." |
| 3.3 | Uyarı kutusu (duruma göre) | § 7.7 | çok deneme |
| 3.4 | E-posta | § 7.8 | "E-posta" (`type=email`, `autocomplete=email`); giriş sayfasında yazılmışsa dolu gelir |
| 3.5 | Ana düğme | § 7.5, tam genişlik | "Kod gönder" (bekleme: "Gönderiliyor…") |
| 3.6 | Alt satır | | bağlantı "Giriş sayfasına dön" → AU-2a |

- **Dokununca:** "Kod gönder" → e-posta biçimi doğruysa AU-4a (hesap olsun olmasın aynı sayfa, K-23).
- **Hata metinleri:** boş → "E-posta adresinizi yazın." · biçim → "E-posta adresini ad@ornek.com biçiminde yazın." (kısa
  form: hata özeti yok, odak alana gider) · çok deneme (`ERR_RATE_LIMITED`) → `warning` kutusu **"Çok fazla deneme
  yaptınız."** "Güvenliğiniz için kod göndermeyi kısa bir süre durdurduk. Birkaç dakika sonra tekrar deneyin." ·
  bağlantı / sunucu → GE-1b / GE-1c kutusu, yazılan durur.
- **Erişilebilirlik:** sayfa açılınca odak `h1`'de; e-posta dolu gelmişse "Kod gönder"e bir Tab.

### 25.2 Çerçeveler

**AU-3a · Boş form** (8 Nisan Perşembe, 20:15) — Yukarıdaki düzen, e-posta boş.

**AU-3b · E-posta hatası** — E-posta "ayse.yilmaz@ornek" → alan hatası "E-posta adresini ad@ornek.com biçiminde yazın.",
kırmızı kenar; odak alanda.

**AU-3c · Çok deneme** — Çok deneme kutusu başlığın altında; e-posta `ayse.yilmaz@ornek.com` durur; "Kod gönder" açık kalır
(basılırsa aynı kutu).

## 26. AU-4 · Şifre sıfırla

**Görev:** E-postadaki kodla yeni şifre belirleyip giriş yapmak. Kurallar: K-23 (6 haneli kod, 15 dk, tek kullanım, en çok
5 yanlış deneme; 60 sn sonra yeni kod, yeni kod eskisini geçersiz kılar; sıfırlanınca eski oturumlar kapanır ve kişi
girer), K-1 (şifre kuralı), K-27.

### 26.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1-2 | Üst çubuk, şerit | § 7.1, § 7.2 | AU-3 gibi |
| 3 | Form kartı | § 7.4, en çok 480 | |
| 3.1 | Başlık | `h1` | "Yeni şifre belirleyin" |
| 3.2 | Bilgi kutusu | § 7.7 bilgi | **"Kodu e-postanıza gönderdik."** "ayse.yilmaz@ornek.com adresine bağlı bir hesap varsa 6 haneli kod gönderdik. Kod 15 dakika geçerlidir; gelen kutunuzda yoksa istenmeyen e-postalara bakın." |
| 3.3 | Hata özeti (yalnız hatada) | § 7.8 | |
| 3.4 | Kod | § 7.8 kod alanı | "Kod" · yardım "E-postanızdaki 6 haneli kod." |
| 3.5 | Yeni kod | § 7.5 bekleme süreli eylem | ilk 60 sn: "Kod gelmediyse 0:42 sonra yeniden isteyebilirsiniz." · sonra metin düğme "Kodu yeniden gönder" |
| 3.6 | Yeni şifre | § 7.8 şifre | "Yeni şifre" (`autocomplete=new-password`) · yardım "En az 8 karakter; harf ve rakam içersin." · "Göster" |
| 3.7 | Tekrar | § 7.8 şifre | "Yeni şifre (tekrar)" · "Göster" |
| 3.8 | Ana düğme | § 7.5, tam genişlik | "Şifreyi değiştir" (bekleme: "Değiştiriliyor…") |
| 3.9 | Alt satır | | bağlantı "E-postayı değiştir" → AU-3a (e-posta dolu) |

- **Dokununca:** "Şifreyi değiştir" (doğru) → oturum açılır: kullanıcı AU-4d (Bugün, bildirim "Şifreniz değiştirildi."),
  uzman XP-1a, yönetici AD-1 (İP-32), aynı bildirimle. Bir uzman geçici şifresini sıfırlarsa yeni şifre sayfası (AU-5)
  gelmez: şifreyi zaten kendisi belirledi. · "Kodu yeniden gönder" → yeni kod gider, bildirim "Yeni kod gönderildi.",
  sayaç baştan başlar, yazılan kod silinir (eski kod artık geçmez).
- **Hata metinleri:**

| Alan | Durum | Metin |
|------|-------|-------|
| Kod | boş | "E-postanızdaki 6 haneli kodu yazın." |
| Kod | 6 rakam değil | "Kod 6 rakamdan oluşur." |
| Kod | yanlış (5 denemeden az) | "Kod yanlış. E-postadaki kodla karşılaştırıp tekrar yazın." |
| Yeni şifre | kurala uymuyor / 72 bayttan uzun | AU-1'deki metinler |
| Tekrar | boş / farklı | "Yeni şifreyi tekrar yazın." / "İki şifre aynı değil." |
| — | süre doldu, kod kullanıldı ya da 5. yanlış deneme | özetin yerinde `warning` kutusu (AU-4c) |
| — | çok deneme, bağlantı | AU-3 gibi |

- Şifre alanları hatada silinmez (yazdığınız durur); yalnız kod geçersiz olunca kod alanı boşalır.
- **Erişilebilirlik:** bilgi kutusu sayfa açılırken vardır (`role="alert"` yok); odak `h1`'de, bir Tab ile kodda. Sayaç
  satırı okunmaz; süre bitince "Yeni kod isteyebilirsiniz." okunur (§ 7.5).

### 26.2 Çerçeveler

**AU-4a · Kod gönderildi** (8 Nisan, 20:16) — Bilgi kutusu, alanlar boş, sayaç satırı "Kod gelmediyse 0:42 sonra yeniden
isteyebilirsiniz."

**AU-4b · Hata özeti** — Sayaç bitti: yerinde "Kodu yeniden gönder". Kod "482951" → "Kod yanlış. E-postadaki kodla
karşılaştırıp tekrar yazın."; tekrar alanı farklı → "İki şifre aynı değil." Özet "2 alanı düzeltin:" · "Kod" · "Yeni şifre
(tekrar)". Yeni şifre kurala uyuyor.

**AU-4c · Kod artık geçerli değil** — Özetin yerinde `warning` kutusu (`role="alert"`): **"Bu kod artık geçerli değil."**
"Kodun süresi dolmuş, kullanılmış ya da çok kez yanlış yazılmış olabilir. Yeni bir kod isteyin." + çerçeveli düğme "Yeni kod
gönder" (bildirim "Yeni kod gönderildi.", AU-4a gibi sayaç başlar). Kod alanı boş, şifreler durur.

**AU-4d · Şifre değiştirildi** — Bugün sayfası (TD-1a, 8 Nisan değil, ana anın görünümüyle) + bildirim "Şifreniz
değiştirildi." Başka cihazlardaki oturumlar kapanmıştır (bildirimde söylenmez; K-23).

## 27. AU-5 · Yeni şifre (uzmanın ilk girişi)

**Görev:** Yöneticinin açtığı uzman hesabında, geçici şifreyle ilk girişten sonra kendi şifresini belirlemek; o olmadan
panel açılmaz. Kurallar: K-24 (yeni şifre geçici şifreden farklı), K-1 (şifre kuralı), KAPSAM § 3 (seed ile açılan
yönetici hesabı da aynı sayfayı görür).

### 27.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Üst çubuk | § 7.1 giriş yapılmamış | "FizyoPlan" (bağlantı değil: başka sayfaya gidilmez) · sağda "Çıkış yap" (çerçeveli, `logout`) → AU-2a |
| 2 | Form kartı | § 7.4, en çok 480 | şerit yok (K-28 kullanıcı sayfaları içindir) |
| 2.1 | Başlık | `h1` | "Kendi şifrenizi belirleyin" |
| 2.2 | Bilgi kutusu | § 7.7 bilgi | **"Hoş geldiniz, Fzt. Deniz Uçar."** "Hesabınız geçici bir şifreyle açıldı. Panele geçmeden önce yalnız sizin bildiğiniz yeni bir şifre belirleyin." |
| 2.3 | Hata özeti (yalnız hatada) | § 7.8 | |
| 2.4 | Yeni şifre | § 7.8 şifre | "Yeni şifre" · yardım "En az 8 karakter; harf ve rakam içersin. Geçici şifreden farklı olsun." |
| 2.5 | Tekrar | § 7.8 şifre | "Yeni şifre (tekrar)" |
| 2.6 | Ana düğme | § 7.5, tam genişlik | "Şifreyi kaydet" (bekleme: "Kaydediliyor…") |

- Mevcut (geçici) şifre sorulmaz: kişi onunla az önce girdi.
- Adres çubuğundan panelin başka bir sayfası açılırsa bu sayfaya dönülür (sunucu da başka isteği reddeder, K-24).
- **Dokununca:** "Şifreyi kaydet" (doğru) → uzman XP-1a, yönetici AD-1 (İP-32), bildirim "Şifreniz kaydedildi." ·
  "Çıkış yap" → AU-2a; sonraki girişte bu sayfa yine gelir.
- **Hata metinleri:** AU-4'teki şifre ve tekrar metinleri; geçici şifreyle aynı → "Yeni şifre geçici şifreden farklı
  olmalı."

### 27.2 Çerçeveler

**AU-5a · Form** (15 Mart 2027 Pazartesi, 11:20; Deniz Uçar'ın hesabını Kerem Aydın açtı) — Alanlar boş; odak `h1`'de.

**AU-5b · Hata özeti** — Yeni şifre geçici şifreyle aynı → "Yeni şifre geçici şifreden farklı olmalı."; tekrar farklı → "İki
şifre aynı değil." Özet "2 alanı düzeltin:" · "Yeni şifre" · "Yeni şifre (tekrar)".

## 28. ST-1 · Profil

**Görev:** Kullanıcının kendi bilgilerini görmesi, adını düzeltmesi, anketini güncellemeye gitmesi, ayarlara ve verilerine
ulaşması ve çıkış yapması (an: ara sıra, çoğu telefonda). Kurallar: K-2 (çıkış bütün cihazlarda oturumu kapatır), K-21
(SUS), K-22 (silme ST-3'te), KAPSAM § 6 (ad, soyad).

### 28.1 Düzen (yukarıdan aşağı, tek sütun, en çok 680)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | § 7.1 | menüde "Profil" seçili; profil dairesi de buraya gelir |
| 2 | Sayfa başlığı | § 7.3 | "Profil" |
| 3 | Kişisel bilgiler | § 7.4 kart + § 7.26 özet listesi | başlık `h2` "Kişisel bilgiler"; satırlar "Ad soyad" "Ayşe Yılmaz" + "Düzenle" (`edit`, erişilebilir adı "Adınızı düzenleyin") · "E-posta" · "Doğum tarihi" "14 Mayıs 1974 (52 yaş)" · "Üyelik" "22 Mart 2027"; altında `caption` "E-posta ve doğum tarihi değiştirilemez." |
| 4 | Sağlık anketi | § 7.4 kart + § 7.26 salt okunur | başlık "Sağlık anketi", açıklama "Son güncelleme: 22 Mart 2027"; satırlar "Boy ve kilo" "165 cm · 72 kg" · "Aktivite düzeyi" "Az hareketli" · "Ağrı bölgeleri" "Bel, Boyun" · "Kronik rahatsızlık" "Yok" · "Belirtiler" "Yok" · "Ameliyat / travma" "Hayır / Hayır"; çerçeveli "Anketi güncelle" → SV-1g |
| 5 | Kullanılabilirlik anketi (yalnız K-21 teklif edildiyse) | § 7.4 kart | başlık "Kullanılabilirlik anketi"; cevaplanmadıysa "FizyoPlan'ı geliştirmemize yardım edin: 10 kısa soru, yaklaşık 2 dakika." + çerçeveli "Ankete başla" (`rate_review`) → SU-1a; cevaplandıysa `success` simge `check_circle` + "7 Nisan 2027'de cevapladınız. Teşekkür ederiz." (düğme yok) |
| 6 | Hesap | § 7.4 kart | başlık "Hesap"; iki bağlantı satırı (§ 7.25 tıklanır satır gibi, `chevron_right`): "Ayarlar" (`settings`, "Tema ve yazı boyutu") → ST-2a · "Verilerim ve hesap silme" (`delete`, "Saklanan bütün verileriniz") → ST-3a |
| 7 | Çıkış | § 7.5 çerçeveli | "Çıkış yap" (`logout`); altında `caption` "Bütün cihazlardaki oturumlarınız kapanır." |

- **Anket yoksa** (kayıttan hemen sonra) 4. kart: "Henüz sağlık anketi doldurmadınız." + ana "Anketi doldur" → SV-1a.
- **Dokununca:** "Düzenle" → ST-1b · "Anketi güncelle" → SV-1g (plan askıdaysa kaydedince PL-6b, değilse Profil'e döner,
  bildirim "Anketiniz kaydedildi.") · "Ankete başla" → SU-1a · "Ayarlar" → ST-2a · "Verilerim ve hesap silme" → ST-3a ·
  "Çıkış yap" → onay sorulmaz, AU-2a (bildirim "Çıkış yaptınız.").
- **Adı düzenle (ST-1b):** "Ad soyad" satırının yerinde iki alan "Ad" ve "Soyad" (§ 7.8, alt alta, dolu), eylemler "Vazgeç"
  (metin) ve "Kaydet" (ana), sağa yaslı (§ 7.34 değiştirme eylemleri gibi). Kısa form: hata özeti yok, odak ilk hatalı
  alana. Hatalar AU-1'deki ad / soyad metinleri. Kaydedince bildirim "Adınız kaydedildi."; profil dairesinin baş harfleri
  hemen değişir; odak "Düzenle"ye döner. "Vazgeç" değişiklik varsa da sormadan eski adı geri koyar (iki alan; kayıp az).
- **Erişilebilirlik:** kart başlıkları `h2`; ad düzenlenirken `<form aria-label="Adınızı düzenleyin">`.

### 28.2 Çerçeveler

**ST-1a · Normal** (7 Nisan) — Yukarıdaki düzen; SUS kartı cevaplanmamış hâliyle.

**ST-1b · Adı düzenle** — Ad "Ayşe", Soyad "Yılmaz" alanlarda; "Vazgeç" · "Kaydet".

**ST-1c · Ad hatası** — Ad boş → "Adınızı yazın." (kırmızı kenar), Soyad "Yılmaz"; odak Ad alanında.

**ST-1d · Yükleniyor** — Kabuk ve şerit hazır; başlık ve üç kart şeklinde iskelet.

## 29. ST-2 · Ayarlar

**Görev:** Tema ve yazı boyutunu kişinin gözüne göre seçmek (an: ilk kullanımda ya da akşam, karanlıkta). Kurallar: KAPSAM
§ 2 (üç tema + sistem, yazı boyutu üç kademe), § 9.2 ST-2 (hemen uygulanır, bu tarayıcıda saklanır; panelde de var),
tasarım dili § 3.2, § 8.2.

### 29.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | § 7.1 (kullanıcı) ya da § 7.17 (panel) | kullanıcıda menüde "Profil" seçili; panelde "Ayarlar" seçili |
| 2 | Geri bağlantısı (yalnız kullanıcı) | § 7.3 | "Profil" → ST-1a |
| 3 | Sayfa başlığı | § 7.3 | "Ayarlar" · açıklama "Seçimleriniz hemen uygulanır ve bu tarayıcıda saklanır." |
| 4 | Tema | § 7.4 kart, § 7.9 seçim kartları | başlık `h2` "Tema"; dört kart (44 em ve üstünde iki sütun): **"Cihaz ayarı"** "Cihazınızın açık ya da koyu ayarını izler." · **"Açık"** "Beyaz zemin, koyu yazı." · **"Koyu"** "Koyu zemin, açık yazı; karanlıkta göz yormaz." · **"Yüksek kontrast"** "Siyah yazı, beyaz zemin, kalın kenarlar; en okunaklı hâli." |
| 5 | Yazı boyutu | § 7.4 kart, § 7.9 tam genişlik segment | başlık `h2` "Yazı boyutu"; segment "Normal" · "Büyük" · "Çok büyük"; altında `surfaceVariant` örnek kutusu: "Örnek: Köprü kurma · 3 × 12 tekrar" (seçilen boyutta) |
| 6 | Not | `caption` `textSecondary` | "Başka bir cihazda ya da tarayıcıda yeniden seçmeniz gerekir." |

- Varsayılan: "Cihaz ayarı" ve "Normal" (İP-06 kodu). Seçim anında bütün sayfaya uygulanır; kaydet düğmesi ve bildirim yok.
  Tarayıcı saklamaya izin vermezse seçim sayfa kapanana kadar geçerlidir (uyarı yok).
- "Yüksek kontrast" seçiliyken koyu sistem ayarı yok sayılır; "Cihaz ayarı" seçiliyken sistem değişince tema da değişir.
- **Erişilebilirlik:** iki `RadioGroup` ("Tema", "Yazı boyutu"); ok tuşları seçer ve hemen uygular; odak yerinde kalır.

### 29.2 Çerçeveler

**ST-2a · Kullanıcı** — "Cihaz ayarı" ve "Normal" seçili. (Seçilen tema ve boyutun görünümü bu sayfanın üst çubuğundaki
tema ve yazı düğmeleriyle denenir.)

**ST-2b · Panelden** — Uzman paneli (Dr. Fzt. Elif Kara), kenar menüde "Ayarlar" seçili; geri bağlantısı yok; içerik aynı.

## 30. ST-3 · Verilerim ve hesap silme

**Görev:** Kullanıcının FizyoPlan'da kendisiyle ilgili saklanan her şeyi görmesi (İG-09, KVKK) ve isterse hesabını şifresiyle
kalıcı olarak silmesi. Kurallar: K-22 (her şey birden silinir, giriş kayıtlarında "silinmiş kullanıcı", yedekler sonraki
dönemde, oturum kapanır; uzman ve yönetici bu yolla silinmez), KAPSAM § 8, § 9.2 ST-3 (sayfada bölümler, dosya yok,
şifre pencerede).

### 30.1 Düzen (tek sütun, en çok 680)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk, geri bağlantısı | § 7.1, § 7.3 | menüde "Profil" seçili; "Profil" → ST-1a |
| 2 | Sayfa başlığı | § 7.3 | "Verilerim ve hesap silme" · "FizyoPlan'da sizinle ilgili saklanan her şey burada." |
| 3 | Hesap | kart + § 7.26 salt okunur | "Ad soyad" "Ayşe Yılmaz" · "E-posta" · "Doğum tarihi" "14 Mayıs 1974" · "Üyelik" "22 Mart 2027" · "Açık rıza" "Verildi · 22 Mart 2027, 10:02" · "Son giriş" "7 Nisan 2027, 09:28" |
| 4 | Sağlık anketleri (1) | kart + § 7.26 salt okunur | her anket bir alt başlık (`h3`, tarih "22 Mart 2027"), altında bütün cevaplar: Yaş 52 · Boy 165 cm · Kilo 72 kg · Aktivite düzeyi Az hareketli · Ağrı bölgeleri Bel, Boyun · Kronik rahatsızlık Yok · Belirtiler Yok · Yakın zamanda ameliyat Hayır · Travma Hayır; yeniden eskiye |
| 5 | Planlar (1) | kart | her plan bir satır: "22 Mart – 18 Nisan 2027" + rozet "Aktif" + "41 / 80 egzersiz (%51)" + metin bağlantı "Planı gör" → PL-5a (geçmiş planda PL-5f) |
| 6 | İşaretler ve notlar (41) | § 7.25 gün kartı, panel hâli | yalnız işaretlenmiş egzersizler, gün gün yeniden eskiye: başlık "Çarşamba · 7 Nisan" + "1 işaret"; satır "Yapıldı · Ağrı 2, Zorluk 3", notu varsa altında "Not:" + not. İlk 3 gün açık; altında metin düğme "Daha eski günleri göster (10 gün)" |
| 7 | Kullanılabilirlik anketi | kart | "Henüz cevaplanmadı." ya da "7 Nisan 2027'de cevaplandı" + 10 cevap (`<dl>`, "Soru 1" "4" …); puan gösterilmez (K-21) |
| 8 | Hesabı sil | kart | başlık `h2` "Hesabı sil"; metin "Hesabınızı silerseniz bilgileriniz, anketleriniz, planlarınız, işaretleriniz ve notlarınız hemen ve kalıcı olarak silinir. Giriş kayıtlarında adınızın yerine "silinmiş kullanıcı" yazar. Yedeklerden bir sonraki yedekleme döneminde silinir." + tehlikeli düğme "Hesabımı sil" (`delete`) → ST-3b |

- Bölüm başlıkları `h2` `titleLarge` + sayı; bölümler arası 32. Uzun liste kesilmez, yalnız işaretler katlanır.
- **Silme penceresi (§ 7.15):** başlık "Hesabınız kalıcı olarak silinsin mi?"; metin "Bu işlem geri alınamaz. Hesabınız, sağlık
  anketleriniz, planlarınız, işaretleriniz, notlarınız ve kullanılabilirlik anketi cevabınız silinir."; alan "Şifreniz"
  (§ 7.8 şifre, `autocomplete=current-password`), yardım "Onaylamak için şifrenizi yazın."; eylemler "Vazgeç" (çerçeveli,
  önce odaklanır) ve "Hesabımı kalıcı olarak sil" (tehlikeli). Şifre boş → "Şifrenizi yazın." · yanlış → "Şifre yanlış.
  Tekrar deneyin." (pencere açık kalır, yazılan silinir) · çok deneme → pencerede `warning` kutusu (AU-2c metni) ·
  bağlantı → pencerede GE-1b kutusu.
- **Silinince:** oturum kapanır, LA-1c (tanıtım sayfası İP-37'de kodlanana kadar AU-2e).
- **Dokununca:** "Planı gör" → PL-5a · "Daha eski günleri göster" → aynı sayfada 10 gün daha açılır (düğme kalkar, odak ilk
  açılan güne) · "Hesabımı sil" → ST-3b.
- **Erişilebilirlik:** bölümler `<section aria-labelledby>`; gün kartları `<ol>`; silme penceresinde odak önce "Vazgeç"te.

### 30.2 Çerçeveler

**ST-3a · Verilerim** (7 Nisan) — Yukarıdaki düzen. İşaretler: 7 Nisan (1 işaret: Kedi-deve esnetmesi Yapıldı · Ağrı 2,
Zorluk 3) · 6 Nisan (3 işaret: Kedi-deve 2 / 3, Köprü kurma 3 / 4 ve notu "Son setlerde belimde hafif çekilme oldu.",
Boyun yana esnetme 2 / 3) · 5 Nisan (4 işaret: Kedi-deve 2 / 3, Köprü 3 / 4, Çene 2 / 3, Boyun yana 2 / 4) · "Daha eski
günleri göster (10 gün)". SUS "Henüz cevaplanmadı."

**ST-3b · Silme penceresi** — ST-3a'nın üstünde; şifre boş; odak "Vazgeç"te.

**ST-3c · Şifre yanlış** — Pencerede alan hatası "Şifre yanlış. Tekrar deneyin." (alan boşalır, kırmızı kenar); odak alanda.

**ST-3d · Siliniyor** — Tehlikeli düğmede gösterge + "Siliniyor…"; "Vazgeç" pasif; pencere kapanmaz.

## 31. SU-1 · Kullanılabilirlik anketi (SUS)

**Görev:** Plan bir hafta sürmüş ya da bitmiş kullanıcıdan, araştırmanın kullanılabilirlik ölçüsü için 10 cevap almak; zorlamadan
(an: Bugün'deki kart ya da Profil'den, 2 dakika). Kurallar: K-21 (teklif ve "Sonra", bir kez cevap, puan kullanıcıya
gösterilmez), KAPSAM § 7 (maddeler SUS-TR'den kelimesi kelimesine).

### 31.1 Düzen (en çok 680, SV-1 gibi)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | § 7.1 | menüde hiçbiri seçili değil |
| 2 | Sayfa başlığı | § 7.3 | "Kullanılabilirlik anketi" · "FizyoPlan'ı kullanma deneyiminizi 10 soruyla değerlendirin. Yaklaşık 2 dakika sürer." |
| 3 | Açıklama | `bodyMedium` `textSecondary` | "Her cümleye ne kadar katıldığınızı 1'den 5'e kadar seçin. Bu ankette "sistem" FizyoPlan demektir. Cevaplarınızı yönetici adınız olmadan, toplu olarak görür. Gönderdikten sonra değiştirilemez." |
| 4 | Hata özeti (yalnız hatada) | § 7.8 | "N soruyu cevaplayın:" + "Soru 4" … |
| 5 | 10 madde | § 7.35 madde kartı | aşağıdaki maddeler, numarasıyla |
| 6 | Eylemler | § 7.28 eylemler gibi | "Sonra" (metin) ve "Gönder" (ana); 44 em ve üstünde sağa yaslı, altında alt alta, ana üstte |

**Maddeler** (SUS-TR, Demirkol ve Şeneler 2018, Tablo A2; yazıldığı gibi, "bir çok" dahil):
1. "Bu sistemi sıklıkla kullanmak isteyeceğimi düşünüyorum."
2. "Bu sistemi gereksiz bir şekilde karmaşık buldum."
3. "Bu sistemin kullanımının kolay olduğunu düşündüm."
4. "Bu sistemi kullanabilmek için daha teknik bir kişinin desteğine ihtiyaç duyacağımı düşünüyorum."
5. "Bu sistemdeki çeşitli fonksiyonları iyi entegre edilmiş buldum."
6. "Bu sistemde çok fazla tutarsızlık olduğunu düşündüm."
7. "Birçok insanın bu sistemi kullanmayı çok çabuk öğreneceğini sanıyorum."
8. "Bu sistemin kullanımını çok elverişsiz buldum."
9. "Bu sistemi kullanırken kendimden çok emin hissettim."
10. "Bu sistemde bir şeyler yapabilmek için öncelikle bir çok şey öğrenmem gerekti."

Uçlar: "1 Hiç katılmıyorum" · "5 Tamamen katılıyorum". Puan (Denklem 5) sunucuda hesaplanır, sayfada yoktur.

- **Teklif (K-21):** planı 7 gündür aktif olan ya da planı bitmiş, henüz cevaplamamış kullanıcıya Bugün'de kart (TD-1n,
  TD-1i): `h2` "Kullanılabilirlik anketi" · "FizyoPlan'ı geliştirmemize yardım edin: 10 kısa soru, yaklaşık 2 dakika." ·
  çerçeveli "Ankete başla" (`rate_review`) → SU-1a · metin "Sonra" → kart yarına kadar gizlenir, bildirim "Yarın yeniden
  soracağız." Kart sol sütunun en altında durur (bugünün egzersizlerini aşağı itmez); tamamlanmış planda başarı kutusunun
  altında. Cevaplanana kadar Profil'de de (bu belge § 28.1).
- **Dokununca:** "Gönder" (10 cevap) → SU-1c → açıldığı sayfaya dönülür (Bugün TD-1o ya da Profil), bildirim
  "Teşekkürler, cevaplarınız kaydedildi."; Bugün kartı ve Profil'deki düğme kalkar · "Gönder" (eksik) → SU-1b · "Sonra" →
  açıldığı sayfaya döner, sormadan (seçilenler tutulmaz), bildirim "Yarın yeniden soracağız."
- **Erişilebilirlik:** maddeler `<ol>`; her madde § 7.35; odak açılışta `h1`'de.
- Teklif edilmemiş kullanıcı adresi elle açarsa SU-1d kalıbında bilgi kutusu: **"Bu anket henüz açılmadı."** "Planınızın 7.
  gününden sonra ya da planınız bitince cevaplayabilirsiniz." + "Bugün'e dön".

### 31.2 Çerçeveler

**SU-1a · Boş** (7 Nisan, TD-1n'den) — On madde, hiçbiri seçili değil.

**SU-1b · Hata özeti** — Örnek cevaplar seçili (1: 4, 2: 2, 3: 4, 5: 4, 6: 2, 7: 5, 8: 2, 10: 2); 4 ve 9 boş: kartları kırmızı
kenar + "Bir seçenek seçin."; özet "2 soruyu cevaplayın:" · "Soru 4" · "Soru 9"; odak özette.

**SU-1c · Gönderiliyor** — On cevap seçili (4: 1, 9: 4 eklendi; puanı 80, gösterilmez); "Gönder"de gösterge + "Gönderiliyor…".

**SU-1d · Zaten cevaplandı** — Adres yeniden açıldı: başlık ve açıklama durur, maddeler yok; bilgi kutusu (`check_circle`
`success`) **"Bu anketi 7 Nisan 2027'de cevapladınız."** "Teşekkür ederiz. Anket bir kez cevaplanabilir." + çerçeveli "Bugün'e
dön" → TD-1a.

## 32. LA-1 · Tanıtım

**Görev:** FizyoPlan'ı ilk kez gören birine ne yaptığını, nasıl çalıştığını ve neden güvenli olduğunu anlatıp kayda
götürmek (an: arama ya da paylaşılan bağlantıyla gelinir; telefon ve masaüstü). Kurallar: K-28 ("tanı koymaz"), K-4
(risk değerlendirmesi), K-7 ve K-8 (yalnız onaylı egzersiz, klinik filtre), K-13 (askı), KAPSAM § 8 (yapay zekâya
kimlik gitmez), § 2 (ücretsiz, reklam yok, 18 yaş). Bileşen: § 7.36.

### 32.1 Düzen (yukarıdan aşağı)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Üst çubuk | § 7.1 giriş yapılmamış | yazı-logo "FizyoPlan" (bu sayfa) · sağda "Giriş yap" (çerçeveli) → AU-2a |
| 2 | Şerit | § 7.2 | K-28 metni |
| 3 | Açılış | § 7.36 | `h1` "Ağrınıza göre, güvenli egzersiz planı" · açıklama "Bel, boyun, omuz ya da diz ağrınız için sağlık anketinizi doldurun. FizyoPlan önce riskinizi değerlendirir, sonra uzman onaylı egzersizlerden size 4 haftalık bir plan hazırlar." · bilgi satırı "Ücretsiz · Reklam yok · 18 yaş ve üstü" · "Kayıt ol" (ana) → AU-1a · "Giriş yap" (çerçeveli) → AU-2a |
| 4 | Önizleme | § 7.36 | süs kartı: "Bugün" · "3. hafta, 3. gün" · "Köprü kurma" "3 × 12 tekrar" · ilerleme çubuğu "Bu hafta" "%40" (Ayşe'nin ana anı, bu belge § 1.1) |
| 5 | Adımlar | § 7.36 | `h2` "Nasıl çalışır?"; üç kart (aşağıda) |
| 6 | Maddeler | § 7.36 | `h2` "Güvenliğiniz için"; dört madde (aşağıda) |
| 7 | Uyarı | § 7.7 bilgi | **"FizyoPlan tanı koymaz, muayenenin yerini almaz."** "Ağrınız şiddetliyse, yeni başladıysa ya da bir düşme veya kazadan sonra olduysa önce bir sağlık kuruluşuna başvurun." |
| 8 | Kapanış | § 7.36 | `h2` "Planınızı oluşturmaya başlayın" · "Kayıt ücretsizdir; hesabınızı ve bütün verilerinizi istediğiniz zaman silebilirsiniz." · "Kayıt ol" (ana) → AU-1a |
| 9 | Alt bilgi | § 7.36 | "FizyoPlan, TÜBİTAK 2209-A Üniversite Öğrencileri Araştırma Projeleri kapsamında hazırlanan bir öğrenci projesidir." · bağlantılar "Aydınlatma metni" · "Açık rıza metni" · "Gizlilik politikası" → AU-6 ilgili bölüm |

**Adımlar** (numaralı kartlar):
1. "Anketi doldurun" — "Boyunuz, kilonuz, hareket düzeyiniz, ağrı bölgeleriniz ve sağlık durumunuz. Birkaç dakika sürer."
2. "Planınızı alın" — "Riskli bir durum yoksa uzman onaylı egzersizlerden 4 haftalık bir plan hazırlanır. Planı görüp
   onaylarsanız başlar."
3. "Her gün uygulayın" — "Kısa videolara bakarak egzersizleri yapın; ağrınızı ve zorluğu işaretleyin. İlerlemenizi
   haftalık görürsünüz."

**Maddeler** (simge, başlık, metin):
- `verified` "Uzman onaylı egzersizler" — "Plana yalnız fizyoterapistin onayladığı egzersizler girer; her öneri klinik
  kurallarla kontrol edilir."
- `health_and_safety` "Önce risk değerlendirmesi" — "Cevaplarınızda riskli bir durum varsa plan yerine bir uzmana
  başvurmanızı söyleriz."
- `pause_circle` "Ağrı artarsa plan durur" — "Bildirdiğiniz ağrı ya da zorluk sınırı geçerse plan kendiliğinden durur ve
  yeniden değerlendirilir."
- `lock` "Verileriniz bizde" — "Sağlık bilgileriniz yalnız bizim sunucumuzda saklanır. Yapay zekâ hizmetine adınız,
  e-postanız ve doğum tarihiniz gönderilmez."

- **Giriş yapmış biri gelirse** sayfa gösterilmez: kullanıcı TD-1, uzman XP-1a, yönetici AD-1a açılır (KAPSAM § 9.1).
- Sayfa yalnız metindir: sunucudan veri okumaz, yükleniyor ve hata durumu yoktur. Gerçek logo İP-37'de gelir.
- Alt bilgi cümlesi taslaktır; üniversite adı İP-37'de danışmanla eklenir (Fehmi, 10 Aralık 2026: kişi adı yok).
- **Dokununca:** "Kayıt ol" → AU-1a · "Giriş yap" → AU-2a · alt bilgi bağlantıları → AU-6a (aydınlatma, açık rıza) ·
  AU-6b (gizlilik).
- **Erişilebilirlik:** önizleme ekran okuyucudan gizli (`aria-hidden`, `inert`); bölümler `aria-labelledby`; adımlar `<ol>`.

### 32.2 Çerçeveler

**LA-1a · Tanıtım** (giriş yapılmamış) — Yukarıdaki düzen, sayfanın başı.

**LA-1b · Sayfanın sonu** — Aynı sayfa sona kaydırılmış: uyarı kutusu, kapanış kartı ve alt bilgi.

**LA-1c · Hesap silindikten sonra** (silme kolu, ST-3d'den) — LA-1a; açılış bölümünün üstünde `success` kutusu
(`check_circle`): **"Hesabınız silindi."** "Bütün verileriniz silindi. FizyoPlan'ı kullandığınız için teşekkür ederiz."
(AU-2e'nin metni; LA-1 kodlanana kadar, İP-37, AU-2e kullanılır.) Kutu kapatılamaz; sayfa yenilenince gider.

## 33. AU-6 · Yasal metinler

**Görev:** Kişinin verilerinin nasıl işlendiğini kayıttan önce ya da sonra okuyabilmesi (an: tanıtım sayfasından ya da
kayıt sırasında merak edince; uzun okuma). Kurallar: KAPSAM § 8 (KVKK: aydınlatma, açık rıza, ne sunucudan çıkar, ne
toplanmaz, silme), K-22, K-25, K-6. Bileşen: § 7.37. Metinler taslaktır; son hâli İP-37'de danışmanla (KAPSAM § 11).

### 33.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | § 7.37 | giriş yapılmamışsa üst çubuk (sağda "Giriş yap") ve şerit; kullanıcıysa kullanıcı kabuğu (menüde seçili yok); uzman ve yöneticide sağda "Panele dön" |
| 2 | Başlık | § 7.3 | "Yasal metinler"; açıklama "FizyoPlan'ın kişisel verilerinizi nasıl işlediği." |
| 3 | Taslak notu | § 7.7 uyarı | **"Bu metinler taslaktır."** "Son hâlleri yayından önce danışmanımızla birlikte yazılacak; boş bırakılan yerler o zaman dolacak." |
| 4 | "Bu sayfada" | § 7.37 | "Aydınlatma metni" `#aydinlatma` · "Açık rıza metni" `#acik-riza` · "Gizlilik politikası" `#gizlilik` |
| 5 | Metinler | § 7.37 | üç bölüm, her birinin altında "Son güncelleme: 1 Mart 2027 · Taslak" |

**Aydınlatma metni** (`h2`; KVKK m. 10):
- `h3` "Veri sorumlusu" — "(Yayından önce yazılacak.)"
- `h3` "Hangi verileri işliyoruz?" — madde listesi: "Kimlik ve iletişim: ad, soyad, doğum tarihi, e-posta." · "Sağlık
  bilgileri: boy, kilo, aktivite düzeyi, ağrı bölgeleri, kronik rahatsızlıklar, belirtiler, ameliyat ve travma cevapları;
  egzersizlerden sonra bildirdiğiniz ağrı, zorluk ve notlar." · "Kullanım kayıtları: giriş ve çıkış zamanı, IP adresi."
- `h3` "Neden işliyoruz?" — "Size egzersiz planı hazırlamak, planınızı izlemek, hesabınızın güvenliğini sağlamak ve
  kimliğiniz gizlenerek projenin bilimsel değerlendirmesini yapmak için."
- `h3` "Hukuki sebep" — "Sağlık bilgileriniz açık rızanıza dayanarak (KVKK m. 6), diğer veriler hizmeti sunmak için
  gerekli olduğundan (KVKK m. 5) işlenir."
- `h3` "Kimlere aktarılıyor?" — "Plan hazırlanırken yapay zekâ hizmet sağlayıcısına yalnız yaşınız, boyunuz, kilonuz,
  aktivite düzeyiniz, ağrı bölgeleriniz ve kronik rahatsızlıklarınız gönderilir; kimliğiniz gönderilmez. Uzmanlar planları
  adınızı görmeden, bir kullanıcı koduyla inceler."
- `h3` "Haklarınız" — "KVKK'nın 11. maddesine göre verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini ya da
  silinmesini isteme ve diğer haklara sahipsiniz. Bütün verilerinizi Profil › Verilerim sayfasında görebilir, hesabınızı
  orada silebilirsiniz."

**Açık rıza metni** (`h2`):
- "Aydınlatma metnini okudum. Sağlık bilgilerimin (anket cevaplarım, bildirdiğim ağrı ve zorluk değerleri, notlarım) bana
  egzersiz planı hazırlanması ve planımın izlenmesi için işlenmesine, plan hazırlanırken kimliğim gönderilmeden yapay
  zekâ hizmet sağlayıcısına aktarılmasına açık rıza veriyorum."
- "Rızanızı hesabınızı silerek istediğiniz zaman geri alabilirsiniz; bu durumda bütün verileriniz silinir."

**Gizlilik politikası** (`h2`):
- `h3` "Verileriniz nerede saklanır?" — "Yalnız bizim sunucumuzda, şifreli bağlantıyla (HTTPS). Şifreniz açık metin
  olarak saklanmaz."
- `h3` "Yapay zekâ hizmeti" — "Hizmet sağlayıcı: (seçildikten sonra yazılacak). Gönderilenler: yaş, boy, kilo, aktivite
  düzeyi, ağrı bölgeleri, kronik rahatsızlıklar. Gönderilmeyenler: ad, soyad, e-posta, doğum tarihi. Sağlayıcının
  verileri ne kadar sakladığı: (seçildikten sonra yazılacak)."
- `h3` "Toplamadıklarımız" — madde listesi: "Telefon numarası, kimlik numarası, adres." · "Kamera görüntüsü ve konum." ·
  "Reklam ya da başka şirketlerin takip araçları."
- `h3` "Ne kadar saklanır?" — "Hesabınız durduğu sürece. Hesabınızı silerseniz verileriniz hemen silinir; yedeklerden bir
  sonraki yedekleme döngüsünde çıkar. Giriş kayıtları 1 yıl saklanır; silinen hesabın kayıtlarında adınız yerine
  "silinmiş kullanıcı" yazar."
- `h3` "E-postalar" — "Yalnız hoş geldiniz e-postası ve şifre sıfırlama kodu gönderilir; e-postalarda sağlık bilgisi
  yoktur."
- `h3` "İletişim" — "(Yayından önce yazılacak.)"

- Bir bağlantıyla bölüme gelinince (`#gizlilik`) sayfa o başlıkta açılır, odak başlıktadır ve "Bu sayfada"da o bölüm
  seçilidir. Adres bölüm adı taşımıyorsa seçili yok.
- AU-1c penceresi kendi kısa metnini korur (İP-37'de son metne bağlanır); bu sayfa ayrıntılı hâlidir.
- Sayfa yalnız metindir: yükleniyor ve hata durumu yok.
- **Dokununca:** "Bu sayfada" bağlantıları → o bölüme atlar · "Giriş yap" → AU-2a · yazı-logo → LA-1a (giriş yapmış
  kullanıcıda TD-1a) · "Profil › Verilerim" metni bağlantı değildir (giriş yapmamış biri de okur).

### 33.2 Çerçeveler

**AU-6a · Yasal metinler** (giriş yapılmamış) — Başlık, taslak notu, "Bu sayfada" (seçili yok), aydınlatma metni.

**AU-6b · Gizlilik politikasına atlanmış** (tanıtımın alt bilgisinden) — Sayfa "Gizlilik politikası" başlığında açık;
"Bu sayfada"da "Gizlilik politikası" seçili.

**AU-6c · Giriş yapmış kullanıcı** — Kullanıcı kabuğu (menüde seçili yok, profil dairesi "AY"), şerit; içerik AU-6a ile
aynı.

## 34. AD-1 · Genel bakış

**Görev:** Yöneticinin sisteme tek bakışta bakıp gerekiyorsa ilgili listeye geçmesi (an: yönetici paneli, girişten
sonra açılan ilk sayfa). Kurallar: KAPSAM § 9.4, K-16 (onay bekleyen egzersiz). Bileşen: § 7.38 sayı kutusu. Yalnız
yönetici (uzman açarsa GE-2b bloğu, bu belge § 13).

### 34.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | yönetici menüsü, "Genel bakış" seçili |
| 2 | Başlık | § 7.27 başlığı | "Genel bakış"; açıklama "Bugün, 7 Nisan 2027 Çarşamba"; eylem yok |
| 3 | Sayı kutuları | § 7.38 | dört kutu (aşağıda), 1280'de bir satırda |

| Kutu | Değer | Açıklama | Bağlantı |
|------|-------|----------|----------|
| "Kullanıcılar" | 44 | "Kullanıcı hesabı; 3 uzman ve 1 yönetici ayrıca sayılır." | "Kullanıcıları gör" → AD-2a |
| "Aktif planlar" | 18 | "1 plan askıda, 2 plan onay bekliyor." | "Planları gör" → Planlar, "Durum: Aktif" süzgeciyle (XP-1 kalıbı) |
| "Bugün oluşturulan planlar" | 1 | "Son plan 09:12'de oluşturuldu." | "Planları gör" → XP-1a |
| "Onaylı egzersizler" | 125 | "3 egzersiz uzman onayı bekliyor." | "Onay bekleyenleri gör" → XP-3b |

- "Kullanıcılar" yalnız `user` rolünü sayar. "Bugün" `Europe/Istanbul` gününe göre (K-10). Sayılar sayfa açılınca okunur;
  kendiliğinden yenilenmez (gerçek zaman yok).
- Açıklama satırı bağlamı söyler; sıfırsa: "Aktif planlar" "Askıda ya da onay bekleyen plan yok.", "Bugün oluşturulan
  planlar" "Bugün plan oluşturulmadı.", "Onaylı egzersizler" "Onay bekleyen egzersiz yok."
- **Dokununca:** kutulardaki bağlantılar yukarıdaki gibi · menü öğeleri bu belge § 13.
- **Erişilebilirlik:** kutu adları `h2`; sayfa açılınca odak `h1`'de.

### 34.2 Çerçeveler

**AD-1a · Genel bakış** (Kerem Aydın, 7 Nisan 09:50) — Yukarıdaki dört kutu.

**AD-1b · İlk kurulum** — Kutular: "Kullanıcılar" 0 "Henüz kullanıcı yok; kayıtlar tanıtım sayfasından gelir." ·
"Aktif planlar" 0 "Henüz plan yok." · "Bugün oluşturulan planlar" 0 "Bugün plan oluşturulmadı." · "Onaylı egzersizler"
0 "Henüz onaylı egzersiz yok; uzmanlar ekleyip onayladıkça artar." Değer 0 olan kutuda bağlantı yok; yalnız egzersiz
kutusunda "Egzersizlere git" → XP-3d.

**AD-1c · Yükleniyor** — Başlık hazır; dört kutu şeklinde iskelet.

**AD-1d · Bağlantı hatası** — Başlık durur; kutuların yerinde GE-1b kutusu.

## 35. AD-2 · Kullanıcılar

**Görev:** Yöneticinin hesapları görmesi, bir uzman hesabını bulup açması ve yeni uzman hesabı oluşturmaya geçmesi (an:
yönetici paneli). Kurallar: KAPSAM § 8 (yönetici ad, e-posta, rol, kayıt tarihi ve son girişi görür; sağlık bilgisi asla),
K-24. Liste kalıbı (bu belge § 14) ile çizilir; ayrıntı sayfası yalnız uzmanlarda var (§ 7.18 bağlantısız ad).

### 35.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | "Kullanıcılar" seçili |
| 2 | Başlık | § 7.27 başlığı | "Kullanıcılar"; açıklama "48 hesap · 44 kullanıcı, 3 uzman, 1 yönetici"; sağda ana düğme "Yeni uzman hesabı" (`person_add`) → AD-3a |
| 3 | Filtre çubuğu | § 7.19 | arama "Ad ya da e-posta ara" · "Hesap: Tümü" (Tümü, Açık, Pasif) · çipler (etiket "Rol") "Tümü" / "Kullanıcı · 44" / "Uzman · 3" / "Yönetici · 1" · "Filtreleri temizle" (yalnız filtre varken) |
| 4 | Tablo | § 7.18 | sütunlar Ad soyad (altında e-posta, `caption`) · Rol · Kayıt · Son giriş · Hesap; varsayılan sıra Kayıt yeniden eskiye; Ad soyad, Kayıt ve Son giriş sıralanabilir |
| 5 | Sayfalama | § 7.20 | "1–20 / 48 hesap" · 1 2 3 |

- **Ad soyad:** uzmanlarda unvanla ("Fzt. Deniz Uçar") ve bağlantı (→ AD-3); kullanıcı ve yöneticide düz yazı (ayrıntı
  sayfası yok, § 7.18). Rol "Kullanıcı" / "Uzman" / "Yönetici" düz yazı. Tarih "22 Mart 2027", son giriş "7 Nisan 2027,
  09:28"; hiç girmediyse değersiz hücre "Henüz girmedi". Hesap: açıksa değersiz hücre "Açık", kapalıysa "Pasif" rozeti
  (§ 2.3), uzman ilk girişini yapmadıysa "İlk giriş bekleniyor" rozeti.
- Arama ad, soyad ve e-postada; yazarken 0,3 sn sonra süzülür.
- 44 em altında kart listesi: ad (bağlantı ya da düz), "Kullanıcı · ayse.yilmaz@ornek.com", "Kayıt 22 Mart 2027 · Son giriş
  7 Nisan 2027, 09:28", altında rozet varsa.
- **Örnek ilk sayfa** (en yeni kayıt önce; hepsi kullanıcı, hesabı açık; e-posta `ad.soyad@ornek.com`):

| Ad soyad | Kayıt | Son giriş |
|----------|-------|-----------|
| Mehmet Arslan | 7 Nisan 2027 | 7 Nisan 2027, 09:10 |
| Zeynep Çelik | 6 Nisan 2027 | 6 Nisan 2027, 21:40 |
| Hasan Öztürk | 5 Nisan 2027 | 7 Nisan 2027, 08:41 |
| Esra Şahin | 4 Nisan 2027 | 4 Nisan 2027, 19:02 |
| Murat Kaya | 3 Nisan 2027 | 6 Nisan 2027, 20:30 |
| Fatma Demir | 2 Nisan 2027 | 2 Nisan 2027, 18:45 |
| Ali Yıldız | 1 Nisan 2027 | 6 Nisan 2027, 07:55 |
| Gül Aksoy | 31 Mart 2027 | 5 Nisan 2027, 12:10 |
| Emre Polat | 30 Mart 2027 | 1 Nisan 2027, 22:05 |
| Merve Aydemir | 29 Mart 2027 | 7 Nisan 2027, 07:30 |
| Hakan Erdoğan | 28 Mart 2027 | 6 Nisan 2027, 18:20 |
| Seda Kurt | 27 Mart 2027 | 27 Mart 2027, 15:00 |
| Burcu Özkan | 26 Mart 2027 | 3 Nisan 2027, 20:15 |
| Okan Yalçın | 25 Mart 2027 | 5 Nisan 2027, 09:40 |
| Derya Güneş | 24 Mart 2027 | 24 Mart 2027, 11:30 |
| Cem Aslan | 23 Mart 2027 | 4 Nisan 2027, 19:50 |
| Ayşe Yılmaz | 22 Mart 2027 | 7 Nisan 2027, 09:28 |
| Nur Ateş | 20 Mart 2027 | 2 Nisan 2027, 08:00 |
| Kemal Doğan | 18 Mart 2027 | 6 Nisan 2027, 17:45 |
| Pınar Avcı | 17 Mart 2027 | 17 Mart 2027, 20:10 |

- **Uzmanlar ve yönetici:** Fzt. Deniz Uçar (`deniz.ucar@ornek.com`, kayıt 15 Mart 2027, son giriş 6 Nisan 2027, 18:05,
  açık) · Fzt. Burak Tekin (`burak.tekin@ornek.com`, 1 Mart 2027, 31 Mart 2027, 16:20, **pasif**: Kerem Aydın 2 Nisan
  2027, 10:15'te kapattı) · Dr. Fzt. Elif Kara (`elif.kara@ornek.com`, 1 Şubat 2027, 7 Nisan 2027, 09:05, açık) · Kerem
  Aydın (yönetici, `kerem.aydin@ornek.com`, 20 Ocak 2027, 7 Nisan 2027, 09:20).
- **Dokununca:** uzman adı → AD-3 (Deniz Uçar AD-3d, Burak Tekin AD-3f, Elif Kara aynı kalıp) · "Yeni uzman hesabı" →
  AD-3a · çip, liste, arama → süzülür, sayfa 1 · sütun başlığı → sıralama.
- **Erişilebilirlik:** `<caption>` gizli "Hesaplar, kayıt tarihine göre yeniden eskiye"; süzülünce "3 hesap" okunur.

### 35.2 Çerçeveler

**AD-2a · Hesaplar** — Filtre yok ("Tümü"); yukarıdaki 20 satır; sayfalama "1–20 / 48 hesap".

**AD-2b · Uzmanlar** — "Uzman · 3" seçili; açıklama satırı aynı; tablo Deniz Uçar, Burak Tekin (Pasif rozeti), Elif Kara;
"1–3 / 3 hesap"; "Filtreleri temizle" görünür.

**AD-2c · Sonuç yok** — Arama "ozan". Boş blok `search_off`: "Bu filtrelere uyan hesap yok." · "Aramayı ya da
filtreleri değiştirip tekrar deneyin." · "Filtreleri temizle" (çerçeveli).

**AD-2d · Yükleniyor** — Başlık ve filtre çubuğu hazır; tablo yerinde 6 satır iskelet.

**AD-2e · Bağlantı hatası** — Başlık ve filtre çubuğu durur; tablo yerinde GE-1b kutusu.

Hiç hesap yok durumu olmaz (yönetici kendisi bir hesaptır).

## 36. AD-3 · Uzman hesabı

**Görev:** Yöneticinin yeni bir uzman hesabı açması, bir uzmanın hesap bilgilerini görmesi, hesabı kapatması ya da yeniden
açması (an: yönetici paneli, seyrek). Kurallar: K-24 (geçici şifre e-postayla, ilk girişte yeni şifre, kapatınca oturum
hemen biter, uzman silinmez, "Şifremi unuttum" yolu, ad ve e-posta sonradan değişmez), K-25 (hesap değişiklikleri giriş
kayıtlarına yazılır), KAPSAM § 5 (e-posta), § 6 (unvan, ad, e-posta). Form kalıbı (bu belge § 16) ve ayrıntı kalıbı
(bu belge § 15, sağ sütunsuz, en çok 680) ile çizilir.

### 36.1 Form (yeni hesap)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | "Kullanıcılar" seçili |
| 2 | Geri bağlantısı | § 7.3 | "Kullanıcılar" → AD-2 |
| 3 | Başlık | § 7.28 | "Yeni uzman hesabı" |
| 4 | Bilgi kutusu | § 7.7 bilgi | **"Uzmana geçici şifre e-postayla gider."** "Uzman ilk girişte kendi şifresini belirler. Uzman hesabı silinmez; gerekirse kapatılır." |
| 5 | Hata özeti (yalnız hatada) | § 7.8 | "N alanı düzeltin:" |
| 6 | Bölüm "Uzman bilgileri" | § 7.28 | "Unvan" (isteğe bağlı) yardım "Örnek: Fzt., Dr. Fzt." · "Ad" · "Soyad" · "E-posta" yardım "Geçici şifre bu adrese gönderilir. Sonradan değiştirilemez." |
| 7 | Eylemler | § 7.28 | "Vazgeç" (metin) · "Hesabı oluştur" (ana) |

- Hata metinleri: Ad boş "Adı yazın." · Soyad boş "Soyadı yazın." · Ad / Soyad 50'den uzun "Ad en çok 50 karakter
  olabilir." / "Soyad en çok 50 karakter olabilir." · Unvan 30'dan uzun "Unvan en çok 30 karakter olabilir." · E-posta boş
  "E-posta adresini yazın." · geçersiz "E-posta adresini ad@ornek.com biçiminde yazın." · kayıtlı (`ERR_EMAIL_EXISTS`)
  "Bu e-postayla bir hesap var. Başka bir e-posta yazın." · bağlantı / sunucu: özetin yerinde GE-1b / GE-1c metni,
  yazılanlar durur.
- Değişiklik varken çıkış § 7.28 penceresi (XP-4d kalıbı). Gönderilirken düğme "Oluşturuluyor…" (§ 7.0).
- Kaydedince uzmanın ayrıntı sayfası (AD-3c) ve bildirim "Uzman hesabı oluşturuldu. Geçici şifre e-postayla gönderildi."

### 36.2 Ayrıntı

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | "Kullanıcılar" seçili |
| 2 | Geri bağlantısı | § 7.3 | "Kullanıcılar" → AD-2 |
| 3 | Ayrıntı başlığı | § 7.27 | unvanla ad (`h1`) + durum rozeti (açık hesapta rozet yok); açıklama "Uzman · <e-posta>"; eylem (aşağıda) |
| 4 | Durum kutusu (varsa) | § 7.7 | ilk giriş bekleniyorsa bilgi, kapalıysa bilgi (aşağıda) |
| 5 | "Hesap bilgileri" kartı | § 7.26 salt okunur | Unvan · Ad soyad · E-posta · Rol "Uzman" · Hesabı açan "Kerem Aydın · 15 Mart 2027" · Son giriş · Şifre |
| 6 | Bağlantı | § 7.5 metin | "Giriş kayıtlarını gör" (`history`) → AD-4, bu hesapla ve "Son 1 yıl" süzülmüş |

- **Eylemler:** hesap açıksa "Hesabı kapat" (çerçeveli) → onay penceresi; kapalıysa "Hesabı yeniden aç" (ana) → pencere
  yok, hemen açılır, bildirim "Hesap yeniden açıldı."; durum kutusu ve rozet kalkar.
- **"Şifre" satırı:** ilk giriş bekleniyorsa "Geçici şifre; ilk girişte değişecek", sonra "Uzmanın kendi şifresi".
- **Son giriş:** hiç girmediyse "Henüz giriş yapmadı".
- **İlk giriş bekleniyor kutusu** (bilgi): **"Geçici şifre <e-posta> adresine gönderildi."** "E-posta gelmediyse yeni bir
  geçici şifre gönderebilirsiniz; eski geçici şifre o zaman çalışmaz. Uzman, giriş sayfasındaki "Şifremi unuttum"
  bağlantısıyla da kendi şifresini belirleyebilir." Kutunun eylemi (§ 7.7, çerçeveli düğme): **"Geçici şifreyi yeniden
  gönder"** (İP-52; Fehmi, 11 Aralık 2026). Pencere yok (yeniden gönderilebilir). Gönderilirken düğme "Gönderiliyor…"
  (§ 7.0 yükleniyor).
  - Gönderildi → bildirim "Yeni geçici şifre <e-posta> adresine gönderildi." (AD-3h); kutu kalır, odak düğmede.
  - E-posta gidemedi (`ERR_EMAIL_NOT_SENT`) → kutunun üstünde hata kutusu (§ 7.7, `role="alert"`): **"E-posta
    gönderilemedi."** "Eski geçici şifre hâlâ geçerli. Biraz sonra yeniden deneyin." (AD-3i). Düğme yeniden basılabilir;
    sonraki basışta hata kutusu kalkar.
  - Uzman bu arada kendi şifresini belirlemiş ya da hesap kapanmış (`ERR_INVALID_STATE`) → sayfa hesabı yeniden okur;
    ilk giriş kutusu kalkar. Şifre belirlenmişse yerine bilgi kutusu: **"Uzman kendi şifresini belirlemiş; yeni geçici
    şifre gerekmiyor."** Kapanmışsa kapalı hesap kutusu (AD-3f kalıbı). Odak `h1`'e gider.
  - Başka bir hata → GE-1 genel hata kutusu, kutunun üstünde.
  - Hesap açılırken e-posta gidemediyse sayfa sarı uyarı kutusuyla açılır; aynı düğme o kutuda durur (kutuda tek eylem).
    Gönderilince sarı kutu ilk giriş kutusuna döner, odak yeni düğmeye gider (İP-52; Fehmi onayladı, 11 Aralık 2026).
- **Kapalı hesap kutusu** (bilgi): **"Bu hesap kapalı."** "<Ad> <tarih>'de kapattı. Uzman giriş yapamaz; onayları ve
  kararları adıyla duruyor." "Hesap bilgileri"ne "Hesabı kapatan" satırı eklenir.
- **"Hesabı kapat" penceresi** (§ 7.15): başlık "<Ad>'ın hesabını kapatmak istiyor musunuz?" (Türkçe ek adın son sesine
  göre: "Deniz Uçar'ın"). Metin "Uzman hemen çıkış yapar ve giriş yapamaz. Verdiği onaylar ve plan kararları adıyla kalır.
  Hesabı istediğiniz zaman yeniden açabilirsiniz." Eylemler "Vazgeç" (metin, önce odaklanır) · "Hesabı kapat" (ana).
  Sonra bildirim "Hesap kapatıldı."; sayfa kapalı hesap hâline döner (AD-3f kalıbı).
- Yönetici hesabının ve kullanıcıların ayrıntı sayfası yoktur; olmayan bir uzman adresi GE-2a bloğu, düğmesi
  "Kullanıcılara dön".
- Bu sürümde ad ve e-posta düzenlenmez (KAPSAM K-24; Fehmi, 10 Aralık 2026); yanlış e-posta: hesap kapatılır, yenisi
  açılır.
- **Erişilebilirlik:** kart başlığı `h2`; kapatıp açınca basılan düğme kaybolduğu için odak `h1`'e gider.

### 36.3 Çerçeveler

**AD-3a · Yeni uzman hesabı** — Boş form; bilgi kutusu.

**AD-3b · Hata özeti** — "Hesabı oluştur"a basılmış. Unvan "Fzt.", Ad "Selin", Soyad boş → "Soyadı yazın.", E-posta
`deniz.ucar@ornek.com` → "Bu e-postayla bir hesap var. Başka bir e-posta yazın." Özet "2 alanı düzeltin:" · "Soyad" ·
"E-posta".

**AD-3c · Hesap oluşturuldu** — Fzt. Selin Koç (`selin.koc@ornek.com`; Kerem Aydın 7 Nisan 2027, 09:52'de açtı). Rozet
"İlk giriş bekleniyor"; açıklama "Uzman · selin.koc@ornek.com"; ilk giriş kutusu; eylem "Hesabı kapat". Hesap
bilgileri: Unvan "Fzt." · Ad soyad "Selin Koç" · E-posta · Rol "Uzman" · Hesabı açan "Kerem Aydın · 7 Nisan 2027, 09:52"
· Son giriş "Henüz giriş yapmadı" · Şifre "Geçici şifre; ilk girişte değişecek". Bildirim "Uzman hesabı oluşturuldu.
Geçici şifre e-postayla gönderildi."

**AD-3d · Açık hesap** — Fzt. Deniz Uçar; rozet ve kutu yok; eylem "Hesabı kapat". Hesap bilgileri: Unvan "Fzt." ·
"Deniz Uçar" · `deniz.ucar@ornek.com` · Uzman · Hesabı açan "Kerem Aydın · 15 Mart 2027, 10:05" · Son giriş "6 Nisan
2027, 18:05" · Şifre "Uzmanın kendi şifresi".

**AD-3e · "Hesabı kapat" penceresi** — AD-3d'nin üstünde; başlık "Deniz Uçar'ın hesabını kapatmak istiyor musunuz?"

**AD-3f · Kapalı hesap** — Fzt. Burak Tekin; rozet "Pasif"; kapalı hesap kutusu "Kerem Aydın 2 Nisan 2027'de kapattı.
…"; eylem "Hesabı yeniden aç" (ana). Hesap bilgileri: Unvan "Fzt." · "Burak Tekin" · `burak.tekin@ornek.com` · Uzman ·
Hesabı açan "Kerem Aydın · 1 Mart 2027, 14:00" · Hesabı kapatan "Kerem Aydın · 2 Nisan 2027, 10:15" · Son giriş "31 Mart
2027, 16:20" · Şifre "Uzmanın kendi şifresi".

**AD-3g · Yükleniyor** — Geri bağlantısı hazır; başlık iki çizgi ve bir kart şeklinde iskelet.

**AD-3h · Geçici şifre yeniden gönderildi** — AD-3c'nin sayfası (Fzt. Selin Koç); ilk giriş kutusu ve düğmesi duruyor;
bildirim "Yeni geçici şifre selin.koc@ornek.com adresine gönderildi."

**AD-3i · E-posta gönderilemedi** — AD-3c'nin sayfası; ilk giriş kutusunun üstünde hata kutusu **"E-posta
gönderilemedi."** "Eski geçici şifre hâlâ geçerli. Biraz sonra yeniden deneyin."; bildirim yok.

## 37. AD-4 · Giriş kayıtları

**Görev:** Yöneticinin şüpheli bir girişi, bir hesabın geçmişini ya da bir uzman hesabı değişikliğini bulması (an:
yönetici paneli, seyrek; bir sorun olunca). Kurallar: K-25 (giriş, çıkış, şifre sıfırlama, uzman hesabı değişiklikleri;
zaman, kullanıcı, sonuç, IP; sağlık bilgisi yok; 1 yıl; yalnız yönetici), K-22 ("silinmiş kullanıcı"), K-27 (çok deneme),
`LoginLog` (bilinmeyen e-postada kullanıcı yok, yazılan e-posta saklanmaz). Liste kalıbı (bu belge § 14) ve § 7.39.

### 37.1 Düzen

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | "Giriş kayıtları" seçili |
| 2 | Başlık | § 7.27 başlığı | "Giriş kayıtları"; açıklama "Son 7 gün · 312 kayıt · Kayıtlar 1 yıl saklanır."; eylem yok |
| 3 | Filtre çubuğu | § 7.19, § 7.39 | arama "Ad ya da e-posta ara" · "Tarih: Son 7 gün" · "Olay: Tümü" · çipler (etiket "Sonuç") "Tümü" / "Başarılı" / "Başarısız · 23" · "Filtreleri temizle" (yalnız varsayılandan farklıyken; varsayılan Son 7 gün, Tümü) |
| 4 | Tablo | § 7.18 | sütunlar Zaman · Kullanıcı · Olay · Sonuç · IP adresi; sıra yalnız Zaman, yeniden eskiye (başlık düğmesi tersine çevirir) |
| 5 | Sayfalama | § 7.20 | "1–20 / 312 kayıt" · 1 2 3 … 16 |

- **Olaylar** ("Olay" listesi de bu sırada): "Giriş" · "Çıkış" · "Şifre sıfırlama kodu istendi" · "Şifre sıfırlandı" ·
  "Yeni şifre belirlendi (ilk giriş)" · "Uzman hesabı açıldı" · "Uzman hesabı kapatıldı" · "Uzman hesabı yeniden açıldı".
  Uzman hesabı olaylarında kullanıcı o uzmandır; işlemi yapan yönetici olayın yanında: "Uzman hesabı açıldı (Kerem Aydın)".
- **Sonuç:** "Başarılı" ya da "Başarısız" rozeti (§ 2.3); başarısızsa altında nedeni (§ 7.18): "Şifre yanlış" · "Hesap yok"
  (bilinmeyen e-posta) · "Hesap kapalı" · "Çok deneme" · "Kod yanlış" · "Kodun süresi doldu".
- **Kullanıcı:** ad (uzmanda unvanla) düz yazı, altında rolü `caption` ("Uzman", "Yönetici"; kullanıcıda yok). Bilinmeyen
  e-postada değersiz hücre "Bilinmeyen hesap"; silinen hesapta "Silinmiş kullanıcı" (K-22). Arama yalnız bilinen hesaplarda
  çalışır (yazılan e-posta saklanmaz).
- Zaman "7 Nisan 2027, 09:52" (`Europe/Istanbul`); IP eşit genişlikte rakam, satır atlamaz.
- 44 em altında kart listesi: zaman (düz, 600), "Ayşe Yılmaz · Giriş · 78.180.44.21", altında rozet ve neden.
- **Dokununca:** liste, çip, arama, tarih → süzülür, sayfa 1 · "Zaman" başlığı → sıra ters · sayfa numarası.
- **Erişilebilirlik:** `<caption>` gizli "Giriş kayıtları, yeniden eskiye"; süzülünce "2 kayıt" okunur.

**Örnek ilk sayfa** (7 Nisan 2027, 09:55; Son 7 gün):

| Zaman | Kullanıcı | Olay | Sonuç | IP adresi |
|-------|-----------|------|-------|-----------|
| 7 Nisan 2027, 09:52 | Fzt. Selin Koç (Uzman) | Uzman hesabı açıldı (Kerem Aydın) | Başarılı | 85.105.12.40 |
| 7 Nisan 2027, 09:28 | Ayşe Yılmaz | Giriş | Başarılı | 78.180.44.21 |
| 7 Nisan 2027, 09:20 | Kerem Aydın (Yönetici) | Giriş | Başarılı | 85.105.12.40 |
| 7 Nisan 2027, 09:14 | Bilinmeyen hesap | Giriş | Başarısız · Hesap yok | 176.88.3.9 |
| 7 Nisan 2027, 09:10 | Mehmet Arslan | Giriş | Başarılı | 88.230.17.5 |
| 7 Nisan 2027, 09:05 | Dr. Fzt. Elif Kara (Uzman) | Giriş | Başarılı | 193.140.28.7 |
| 7 Nisan 2027, 08:41 | Hasan Öztürk | Şifre sıfırlandı | Başarılı | 31.142.90.18 |
| 7 Nisan 2027, 08:37 | Hasan Öztürk | Şifre sıfırlama kodu istendi | Başarılı | 31.142.90.18 |
| 7 Nisan 2027, 08:15 | Hasan Öztürk | Giriş | Başarısız · Şifre yanlış | 31.142.90.18 |
| 7 Nisan 2027, 07:30 | Merve Aydemir | Giriş | Başarılı | 95.70.130.2 |
| 6 Nisan 2027, 22:10 | Zeynep Çelik | Çıkış | Başarılı | 78.165.9.33 |
| 6 Nisan 2027, 21:40 | Zeynep Çelik | Giriş | Başarılı | 78.165.9.33 |
| 6 Nisan 2027, 20:30 | Murat Kaya | Giriş | Başarılı | 46.1.220.71 |
| 6 Nisan 2027, 18:20 | Hakan Erdoğan | Giriş | Başarılı | 159.146.5.60 |
| 6 Nisan 2027, 18:05 | Fzt. Deniz Uçar (Uzman) | Giriş | Başarılı | 193.140.28.9 |
| 6 Nisan 2027, 18:03 | Fzt. Deniz Uçar (Uzman) | Giriş | Başarısız · Şifre yanlış | 193.140.28.9 |
| 6 Nisan 2027, 17:45 | Kemal Doğan | Giriş | Başarılı | 81.214.66.3 |
| 6 Nisan 2027, 16:02 | Bilinmeyen hesap | Giriş | Başarısız · Çok deneme | 176.88.3.9 |
| 6 Nisan 2027, 16:01 | Bilinmeyen hesap | Giriş | Başarısız · Hesap yok | 176.88.3.9 |
| 6 Nisan 2027, 07:55 | Ali Yıldız | Giriş | Başarılı | 88.241.10.4 |

### 37.2 Çerçeveler

**AD-4a · Son 7 gün** — Yukarıdaki düzen ve 20 satır.

**AD-4b · Bugünün başarısız girişleri** — "Tarih: Bugün", "Başarısız · 2" seçili; açıklama "Bugün · 2 kayıt"; tablo 09:14
(Hesap yok) ve 08:15 (Hasan Öztürk, Şifre yanlış); "1–2 / 2 kayıt"; "Filtreleri temizle" görünür.

**AD-4c · Bir uzmanın kayıtları** (AD-3d "Giriş kayıtlarını gör") — Arama `deniz.ucar@ornek.com`, "Tarih: Son 1 yıl";
açıklama "Son 1 yıl · 9 kayıt"; satırlar: 6 Nisan 18:05 Giriş Başarılı · 6 Nisan 18:03 Giriş Başarısız (Şifre yanlış) ·
2 Nisan 09:12 Giriş Başarılı · 30 Mart 17:30 Çıkış Başarılı · 30 Mart 14:40 Giriş Başarılı · 22 Mart 10:01 Giriş Başarılı
· 15 Mart 11:22 Yeni şifre belirlendi (ilk giriş) Başarılı · 15 Mart 11:20 Giriş Başarılı · 15 Mart 10:05 Uzman hesabı
açıldı (Kerem Aydın) Başarılı (IP 85.105.12.40; diğerleri 193.140.28.9); "1–9 / 9 kayıt".

**AD-4d · Sonuç yok** — Arama "ozan". Boş blok `search_off`: "Bu filtrelere uyan kayıt yok." · "Aramayı, tarihi ya da
filtreleri değiştirip tekrar deneyin." · "Filtreleri temizle" (çerçeveli).

**AD-4e · Tarih aralığı hatası** — "Tarih: Tarih aralığı…", Başlangıç 07.04.2027, Bitiş 01.04.2027 → "Bitiş tarihi
başlangıçtan önce olamaz." (iki alan kırmızı kenar); tablo son geçerli sonucu (AD-4a) göstermeye devam eder.

**AD-4f · Yükleniyor** — Başlık ve filtre çubuğu hazır; tablo yerinde 6 satır iskelet.

**AD-4g · Bağlantı hatası** — Başlık ve filtre çubuğu durur; tablo yerinde GE-1b kutusu.

## 38. AD-5 · İstatistik

**Görev:** Projenin başarı ölçülerini ve kullanılabilirlik testinin sonucunu (SUS) rapora geçirilecek biçimde görmek (an:
yönetici paneli; test sırasında ve sonunda). Kurallar: K-20 (U ve D, bir ondalık yüzde), K-21 (SUS: n, x̄, s, t, sd, p; iki
yönlü; n ≥ 2 iken gösterilir, hedef n ≥ 15), KAPSAM § 4.2 (plan durumları). Bileşenler: § 7.38 sayı kutusu, § 7.40 çubuk
grafik.

### 38.1 Düzen (yukarıdan aşağı)

| # | Bölge | Bileşen | İçerik |
|---|-------|---------|--------|
| 1 | Kabuk | bu belge § 13 | "İstatistik" seçili |
| 2 | Başlık | § 7.27 başlığı | "İstatistik"; açıklama "Bütün planlar ve cevaplar · 7 Nisan 2027, 09:50"; eylem yok |
| 3 | Başarı ölçüleri | `h2` `titleLarge` + § 7.38 | iki kutu (aşağıda) |
| 4 | Kullanılabilirlik (SUS) | `h2` + § 7.7 + § 7.38 + § 7.40 | hedef notu, beş kutu, sonuç kutusu, dağılım grafiği |
| 5 | Planlar | `h2` + § 7.40 | "Planlar duruma göre" |

**Başarı ölçüleri** (kutu adı · değer · açıklama):
- "U · Uygun bulunan planlar" · "%90,3" · "İncelenen 31 planın 28'i uygun (her planın son uzman kararı)."
- "D · Yapılan egzersizler" · "%81,0" · "Günü gelmiş 1.486 egzersizin 1.204'ü yapıldı (kilitli egzersizler sayılmaz)."

**Kullanılabilirlik (SUS):**
- Hedef notu (§ 7.7 bilgi; n < 15 iken): **"9 cevap var; hedef en az 15."** "Sonuç şimdilik ön bilgidir."
- Kutular: "Cevap sayısı (n)" 9 "Kullanılabilirlik anketini cevaplayanlar." · "Ortalama (x̄)" 77,8 "0-100 arası SUS
  puanı." · "Standart sapma (s)" 7,3 "Örneklem standart sapması." · "t değeri" 4,00 "Ölçüt 68'e göre; serbestlik derecesi
  8." · "p değeri" 0,004 "İki yönlü; anlamlılık düzeyi 0,05."
- Sonuç kutusu (§ 7.7 bilgi): **"Ortalama, ölçüt değer 68'den anlamlı olarak yüksek."** "Tek örneklem t-testi, iki
  yönlü: t(8) = 4,00; p = 0,004 < 0,05."
  Diğer sonuçlar: p ≥ 0,05 → **"Ortalama ile 68 arasında anlamlı bir fark yok."** "… p = 0,21 ≥ 0,05." · ortalama 68'in
  altında ve p < 0,05 → **"Ortalama, ölçüt değer 68'den anlamlı olarak düşük."**
- Çubuk grafik "SUS puanlarının dağılımı", açıklama "9 cevap, 10 puanlık aralıklar.": "90–100" 1 · "80–89,9" 3 · "70–79,9" 4
  · "60–69,9" 1 · "50–59,9" 0 · "0–49,9" 0. Tablo hâli: sütunlar Puan aralığı · Cevap.

**Planlar:** çubuk grafik "Planlar duruma göre", açıklama "Bugüne kadar oluşturulan 37 plan.": Onay bekliyor 2 · Aktif 18
· Askıda 1 · Yeniden değerlendiriliyor 0 · Tamamlandı 9 · Sonlandırıldı 7. Tablo hâli: sütunlar Durum · Plan.

- **Sayı biçimi:** yüzde bir ondalık "%90,3"; ortalama ve standart sapma bir ondalık; t iki ondalık; p üç ondalık, 0,001'den
  küçükse "p < 0,001". Ondalık virgül, binlik nokta.
- **Nasıl hesaplanır:** U = uygun bulunan / incelenen plan (her planın son kararı) · D = yapılan / günü gelmiş egzersiz,
  aktif olmuş planlarda, kilitliler hariç (K-20) · SUS puanı Denklem 5, t Denklem 6 (K-21). Kişiye ait puan ya da cevap
  gösterilmez; yalnız toplamlar.
- Sayfa açılınca hesaplanır; dışa aktarma yok (KAPSAM § 9.4).
- **Dokununca:** "Tablo olarak göster" / "Grafik olarak göster" → o grafiğin hâli değişir (adreste durmaz).
- **Erişilebilirlik:** bölüm başlıkları `h2`, kutu adları `h3`; grafik satırları metin olarak okunur (§ 7.40).

### 38.2 Çerçeveler

**AD-5a · İstatistik** (7 Nisan 09:50) — Yukarıdaki düzen; iki grafik çubuk hâlinde.

**AD-5b · Dağılım tablo olarak** — AD-5a; "SUS puanlarının dağılımı" tablo hâlinde (6 satır), düğme "Grafik olarak
göster".

**AD-5c · Tek SUS cevabı** — Başarı ölçüleri ve planlar aynı. SUS bölümünde yalnız "Cevap sayısı (n)" 1 "Hedef en az 15."
kutusu ve bilgi kutusu **"İstatistik için en az 2 cevap gerekir."** "Şimdilik 1 cevap var." Ortalama, t, p ve dağılım
grafiği yok.

**AD-5d · Hiç veri yok** (ilk kurulum) — U kutusu "Henüz yok" "Henüz incelenen plan yok." · D kutusu "Henüz yok" "Henüz
aktif olmuş plan yok." · SUS: "Cevap sayısı (n)" 0 ve AD-5c'deki kutu ("Şimdilik cevap yok.") · Planlar: grafiğin yerinde
boş blok `monitoring` "Henüz plan yok." "Kullanıcılar plan oluşturdukça burada görünür."

**AD-5e · Yükleniyor** — Başlık hazır; iki kutu, beş kutu ve iki kart şeklinde iskelet.

**AD-5f · Bağlantı hatası** — Başlık durur; içeriğin yerinde GE-1b kutusu.

## 39. Geçişler

| Nereden | Ne | Nereye |
|---------|----|--------|
| AU-1 | "Hesap oluştur" (doğru) | AU-1d → TD-1b |
| AU-1 | "Aydınlatma metnini okuyun" | AU-1c |
| AU-1 ↔ AU-2 | "Giriş yap" / "Kayıt ol" | AU-2a / AU-1a |
| AU-2 | "Giriş yap" (doğru, kullanıcı) | TD-1 (ya da oturumu düşen sayfa) |
| AU-2 | "Giriş yap" (doğru, uzman / yönetici) | XP-1a / AD-1a; ilk girişte AU-5a |
| AU-2 | "Şifremi unuttum" | AU-3a |
| AU-3 | "Kod gönder" (doğru) / "Giriş sayfasına dön" | AU-4a / AU-2a |
| AU-4 | "Şifreyi değiştir" (doğru) | AU-4d (kullanıcı) · XP-1a (uzman) · AD-1a (yönetici) |
| AU-4 | "Şifreyi değiştir" (hatalı) / geçersiz kod | AU-4b / AU-4c → "Yeni kod gönder" → AU-4a |
| AU-4 | "E-postayı değiştir" | AU-3a |
| AU-5 | "Şifreyi kaydet" (doğru / hatalı) · "Çıkış yap" | XP-1a (yönetici AD-1a) / AU-5b · AU-2a |
| TD-1b | "Anketi doldur" | SV-1a |
| SV-1 | "İleri" … "Kaydet" | SV-1a → … → SV-1g → TD-1c (plan askıdaysa PL-6b) |
| TD-1c, TD-1i, PL-5e, PL-5g, PR-1d | "Plan oluştur" / "Yeni plan oluştur" | PL-1a |
| PL-1 | sonuç | PL-4a · PL-2a · PL-3a-d |
| PL-2a, PL-3a, PL-6e | "Anketi güncelle" | SV-1g |
| PL-3c | "Tekrar dene" | PL-1a |
| TD-1d, PL-5c | "Planı incele" | PL-4a |
| PL-4a | "Planı onayla" / "Reddet" | TD-1j / PL-4b → TD-1c |
| TD-1a | "Başla" / "Şimdi işaretle" | EX-1a / EX-1e |
| TD-1, kabuk | "Planımın tamamı", menü Planım / İlerleme | PL-5a / PR-1a |
| EX-1 | "Tamamladım" | EX-2a |
| EX-2 | "Kaydet" | TD-1f (eşik altı) · TD-1e (eşik aşıldı) |
| EX-1 | "Bugün" / "Planım" geri bağlantısı | TD-1 / PL-5 |
| TD-1e, PL-5b | "Ne yapmalıyım?" | PL-6a |
| PL-5a | bugünün ve geçmiş günlerin satırı | EX-1a · EX-1b · EX-1d · EX-1e (o egzersiz, o gün) |
| PL-5d | kilitli satır (bugün) | EX-1h |
| PL-5e | geçmiş plan satırı | PL-5f |
| PL-5f | "Planım" geri bağlantısı | PL-5e |
| PL-6a | "Anketi güncelle" | SV-1g → "Kaydet" → PL-6b |
| PL-6b, PL-6f | "Yeniden değerlendir" | PL-6c → PL-6d · PL-6e · PL-6f |
| PL-6d | "Bugün'e dön" / "Planımı gör" | TD-1 / PL-5 |
| PR-1a ↔ PR-1b | "Tablo olarak göster" / "Grafik olarak göster" | PR-1b / PR-1a |
| Kabuk | menü Profil, profil dairesi | ST-1a |
| ST-1 | "Düzenle" → "Kaydet" / "Vazgeç" | ST-1b → ST-1a (bildirim) / ST-1a · boş ad ST-1c |
| ST-1 | "Anketi güncelle" · "Ankete başla" | SV-1g · SU-1a |
| ST-1 | "Ayarlar" · "Verilerim ve hesap silme" | ST-2a · ST-3a |
| ST-1, panel | "Çıkış yap" | AU-2a (bildirim "Çıkış yaptınız.") |
| ST-2a, ST-3a | "Profil" geri bağlantısı | ST-1a |
| ST-3a | "Planı gör" · "Hesabımı sil" | PL-5a · ST-3b |
| ST-3b | "Hesabımı kalıcı olarak sil" | ST-3d → LA-1c (İP-37'ye kadar AU-2e) · şifre yanlış ST-3c · "Vazgeç" ST-3a |
| TD-1n, TD-1i | "Ankete başla" / "Sonra" | SU-1a / kart gizlenir |
| SU-1 | "Gönder" (10 cevap / eksik) · "Sonra" | SU-1c → TD-1o (ya da ST-1a) / SU-1b · açıldığı sayfa |
| SU-1d | "Bugün'e dön" | TD-1a |
| Panel menüsü | "Ayarlar" | ST-2b |
| Herhangi bir sayfa | oturum doldu | AU-2d |
| Panel menüsü | Planlar / Egzersizler / Klinik kurallar | XP-1a / XP-3a / XP-5a |
| XP-1 | kullanıcı kodu | XP-2a (K-0042) · XP-2d (K-0055) · XP-2e (K-0057) |
| XP-1a | "Uygun değil" çipi | XP-1b |
| XP-1b, XP-1c | "Filtreleri temizle" | XP-1a |
| XP-2 | "Planlar" geri bağlantısı | XP-1a |
| XP-2a | "Kararı kaydet" | XP-2b (seçim var) · XP-2g (seçim yok) |
| XP-2b | "Kararı değiştir" | XP-2c → "Kaydet" / "Vazgeç" → XP-2b |
| XP-3 | egzersiz adı | XP-7a (Köprü kurma) · XP-7b (Duvarda omuz kaydırma) |
| XP-3a | "Onay bekleyen" çipi | XP-3b |
| XP-3, XP-3d | "Yeni egzersiz" | XP-4b |
| XP-7a | "Düzenle" / "Onayı kaldır" | XP-4a / XP-7c → XP-7a (onay kaldırılmış hâli, § 15.1) |
| XP-7b | "Onayla" | XP-7d |
| XP-7 | "Egzersizler" geri bağlantısı | XP-3a |
| XP-4 | "Kaydet" (doğru) | XP-4e → XP-7 onay bekleyen sürüm (XP-7b kalıbı); başkası yeni sürüm kaydettiyse XP-4f |
| XP-4f | "Yine de kaydet" | XP-4e |
| XP-4 (değişiklik var) | "Vazgeç", geri bağlantısı, menü | XP-4d → "Kaydetmeden çık" → XP-7a / XP-3a |
| XP-5 | kural | XP-8a (eşik) · XP-8c (Geceleri geçmeyen ağrı) · XP-8d (yoğunluk sınırı) |
| XP-5a | "Onay bekleyen" çipi | XP-5b |
| XP-5 | "Yeni kural" | XP-6b |
| XP-8 | "Klinik kurallar" geri bağlantısı | XP-5a |
| XP-8a | "Onayla" / "Düzenle" | XP-8b / XP-6a |
| XP-6b | "Yoğunluk sınırı" kartı | XP-6c |
| XP-6a | "Kaydet" (doğru) | XP-4e kalıbı → XP-8 onay bekleyen 3. sürüm (XP-8a kalıbı) |
| XP-6b | "Kaydet" (tür seçilmeden) | hata özeti "Kuralın türünü seçin." (XP-6d kalıbı) |
| XP-6c | "Kaydet" (doğru) | XP-4e kalıbı → XP-8 taslak (XP-8d kalıbı) |
| XP-6 (değişiklik var) | "Vazgeç", geri bağlantısı, menü | XP-4d kalıbı → XP-8a / XP-5a |
| Giriş yapılmamış üst çubuk | yazı-logo | LA-1a |
| LA-1 | "Kayıt ol" / "Giriş yap" | AU-1a / AU-2a |
| LA-1 | alt bilgi "Aydınlatma metni", "Açık rıza metni" / "Gizlilik politikası" | AU-6a (o bölüm) / AU-6b |
| AU-6 | "Bu sayfada" bağlantısı | aynı sayfada o bölüm (AU-6b kalıbı) |
| AU-6 | "Giriş yap" · yazı-logo | AU-2a · LA-1a (kullanıcıda TD-1a) |
| Panel menüsü (yönetici) | Genel bakış / Kullanıcılar / Giriş kayıtları / İstatistik | AD-1a / AD-2a / AD-4a / AD-5a |
| AD-1a | "Kullanıcıları gör" · "Planları gör" (aktif) · "Planları gör" (bugün) · "Onay bekleyenleri gör" | AD-2a · XP-1 "Durum: Aktif" · XP-1a · XP-3b |
| AD-1b | "Egzersizlere git" | XP-3d |
| AD-2a | "Uzman · 3" çipi | AD-2b |
| AD-2b, AD-2c | "Filtreleri temizle" | AD-2a |
| AD-2 | uzman adı | AD-3d (Deniz Uçar) · AD-3f (Burak Tekin) · Elif Kara aynı kalıp |
| AD-2 | "Yeni uzman hesabı" | AD-3a |
| AD-3a | "Hesabı oluştur" (doğru / hatalı) | AD-3c / AD-3b |
| AD-3a (değişiklik var) | "Vazgeç", geri bağlantısı, menü | XP-4d kalıbı → AD-2a |
| AD-3 | "Kullanıcılar" geri bağlantısı | AD-2a |
| AD-3c, AD-3d | "Hesabı kapat" | AD-3e → "Hesabı kapat" → AD-3f kalıbı (bildirim "Hesap kapatıldı.") / "Vazgeç" → AD-3d |
| AD-3f | "Hesabı yeniden aç" | AD-3d kalıbı (bildirim "Hesap yeniden açıldı.") |
| AD-3d | "Giriş kayıtlarını gör" | AD-4c |
| AD-4a | "Başarısız" çipi + "Tarih: Bugün" | AD-4b |
| AD-4b, AD-4c, AD-4d | "Filtreleri temizle" | AD-4a |
| AD-4 | "Tarih aralığı…" (bitiş başlangıçtan önce) | AD-4e |
| AD-5a ↔ AD-5b | dağılım grafiğinde "Tablo olarak göster" / "Grafik olarak göster" | AD-5b / AD-5a |

## 40. Sonraya kalanlar

- Tanıtım sayfası ve yasal metinlerin kodu, son metinler (veri sorumlusu, yapay zekâ sağlayıcısı ve saklama koşulları,
  iletişim, üniversite adı), gerçek logo ve ad; AU-1c penceresinin son metne bağlanması → İP-37. O gelene kadar silmeden
  sonra AU-2e açılır, yazı-logo giriş sayfasına gider.
- Giriş yapmışken şifre değiştirme (KAPSAM § 10) → sonraki sürüm; gelirse AU-5 kalıbı Profil'e eklenir.
- Uzmanın adını ve e-postasını sonradan düzeltme (K-24: bu sürümde yok) → sonraki sürüm; gelirse AD-3 ayrıntısına
  "Düzenle" ve form kalıbı (bu belge § 16).
- İstatistiği dosya olarak indirme (CSV) bu sürümde yok; rapor için sayfadaki değerler kullanılır → istenirse sonraki sürüm.
- B planına geçilirse (KAPSAM § 2: video yerine resim + metin) video alanı, egzersiz formu ve EX-1 yeniden tasarlanır;
  önce KAPSAM § 6'daki "video zorunlu" kuralı değişir → İP-20.
- "Yakın zamanda ameliyat" sorusunun süresi (ör. son 6 ay) uzmanla belirlenir; belirlenince soru metnine ve KAPSAM
  § 6'ya yazılır → İP-19.
- Kronik rahatsızlık ve belirti listeleri taslaktır (KAPSAM § 7); son hâlleri veri olarak → İP-19. Listelerin panelden
  değiştirilmesi bu sürümde yok (K-18); istenirse sonraki sürüm.
- Kodlar: PL-6 ve PL-5 → İP-24b, PR-1 → İP-25b, kilitli kart ve EX-1h → İP-23b; XP-3, XP-7, XP-4 (XP-4f dahil) →
  İP-15b; XP-5, XP-8, XP-6 → İP-16b; XP-1, XP-2 → İP-17b; AU-3, AU-4 → İP-33b; AU-5, AD-1, AD-2, AD-3, AD-4 → İP-34b;
  ST-1, ST-2, ST-3, panel menüsünde Ayarlar → İP-35b; SU-1, TD-1n, TD-1o, TD-1i kartı, AD-5 → İP-36b; LA-1, AU-6 → İP-37.

## Değişiklikler

| Tarih | Değişiklik | Neden | İP |
|-------|------------|-------|----|
| 2026-12-11 | AD-3 Uzman hesabı: ilk giriş kutusunda "Geçici şifreyi yeniden gönder" düğmesi, gönderildi / gönderilemedi / şifre belirlenmiş durumları; yeni çerçeveler AD-3h, AD-3i | "Sona kalanlar" cevabı (Fehmi) | İP-52 |
| 2026-12-11 | XP-4 video adresi: yalnız `/videolar/<ad>.mp4` (kendi sunucumuz), yardım ve hata metinleri | Videolar kendi sunucumuzda (Fehmi) | İP-54 |
