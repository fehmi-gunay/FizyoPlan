import type { Message } from './message.ts';

// A block of a legal text: a sub heading, a paragraph or a bullet list
export type LegalBlock =
  | { kind: 'h3'; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ul'; items: readonly string[] };

export interface LegalSection {
  // Anchor and heading id (ekranlar.md § 33.1: #aydinlatma, #acik-riza, #gizlilik)
  id: 'aydinlatma' | 'acik-riza' | 'gizlilik';
  // Link text in "Bu sayfada" and in the LA-1 footer, and the section heading
  title: string;
  blocks: readonly LegalBlock[];
}

const updated = 'Son güncelleme: 1 Mart 2027 · Taslak';

// Texts of the "landing" area: LA-1 (ekranlar.md § 32) and AU-6 (§ 33). All of them are drafts: the final texts,
// the logo and the university name come in İP-37b with the advisor (KAPSAM § 11).
export const landingStrings = {
  landing: {
    // LA-1c: after account deletion (ekranlar.md § 32.2)
    deleted: {
      title: 'Hesabınız silindi.',
      text: "Bütün verileriniz silindi. FizyoPlan'ı kullandığınız için teşekkür ederiz.",
    } satisfies Message,
    hero: {
      title: 'Ağrınıza göre, güvenli egzersiz planı',
      text: 'Bel, boyun, omuz ya da diz ağrınız için sağlık anketinizi doldurun. FizyoPlan önce riskinizi değerlendirir, sonra uzman onaylı egzersizlerden size 4 haftalık bir plan hazırlar.',
      facts: 'Ücretsiz · Reklam yok · 18 yaş ve üstü',
      signUp: 'Kayıt ol',
      signIn: 'Giriş yap',
    },
    // Decorative sample card (hidden from screen readers)
    preview: {
      today: 'Bugün',
      week: '3. hafta, 3. gün',
      exercise: 'Köprü kurma',
      dose: '3 × 12',
      doseUnit: 'tekrar',
      progressLabel: 'Bu hafta',
      progressValue: '%40',
    },
    steps: {
      title: 'Nasıl çalışır?',
      items: [
        {
          title: 'Anketi doldurun',
          text: 'Boyunuz, kilonuz, hareket düzeyiniz, ağrı bölgeleriniz ve sağlık durumunuz. Birkaç dakika sürer.',
        },
        {
          title: 'Planınızı alın',
          text: 'Riskli bir durum yoksa uzman onaylı egzersizlerden 4 haftalık bir plan hazırlanır. Planı görüp onaylarsanız başlar.',
        },
        {
          title: 'Her gün uygulayın',
          text: 'Kısa videolara bakarak egzersizleri yapın; ağrınızı ve zorluğu işaretleyin. İlerlemenizi haftalık görürsünüz.',
        },
      ],
    },
    safety: {
      title: 'Güvenliğiniz için',
      items: [
        {
          icon: 'verified',
          title: 'Uzman onaylı egzersizler',
          text: 'Plana yalnız fizyoterapistin onayladığı egzersizler girer; her öneri klinik kurallarla kontrol edilir.',
        },
        {
          icon: 'health_and_safety',
          title: 'Önce risk değerlendirmesi',
          text: 'Cevaplarınızda riskli bir durum varsa plan yerine bir uzmana başvurmanızı söyleriz.',
        },
        {
          icon: 'pause_circle',
          title: 'Ağrı artarsa plan durur',
          text: 'Bildirdiğiniz ağrı ya da zorluk sınırı geçerse plan kendiliğinden durur ve yeniden değerlendirilir.',
        },
        {
          icon: 'lock',
          title: 'Verileriniz bizde',
          text: 'Sağlık bilgileriniz yalnız bizim sunucumuzda saklanır. Yapay zekâ hizmetine adınız, e-postanız ve doğum tarihiniz gönderilmez.',
        },
      ],
    },
    notice: {
      title: 'FizyoPlan tanı koymaz, muayenenin yerini almaz.',
      text: 'Ağrınız şiddetliyse, yeni başladıysa ya da bir düşme veya kazadan sonra olduysa önce bir sağlık kuruluşuna başvurun.',
    } satisfies Message,
    closing: {
      title: 'Planınızı oluşturmaya başlayın',
      text: 'Kayıt ücretsizdir; hesabınızı ve bütün verilerinizi istediğiniz zaman silebilirsiniz.',
      signUp: 'Kayıt ol',
    },
    footer: {
      // Draft sentence; no university or person names (Fehmi, 2026-12-10); the university comes in İP-37b
      text: 'FizyoPlan, TÜBİTAK 2209-A Üniversite Öğrencileri Araştırma Projeleri kapsamında hazırlanan bir öğrenci projesidir.',
      navLabel: 'Yasal metinler',
    },
  },

  legal: {
    title: 'Yasal metinler',
    description: "FizyoPlan'ın kişisel verilerinizi nasıl işlediği.",
    draft: {
      title: 'Bu metinler taslaktır.',
      text: 'Son hâlleri yayından önce danışmanımızla birlikte yazılacak; boş bırakılan yerler o zaman dolacak.',
    } satisfies Message,
    navLabel: 'Bu sayfada',
    updated,
    sections: [
      {
        id: 'aydinlatma',
        title: 'Aydınlatma metni',
        blocks: [
          { kind: 'h3', text: 'Veri sorumlusu' },
          { kind: 'p', text: '(Yayından önce yazılacak.)' },
          { kind: 'h3', text: 'Hangi verileri işliyoruz?' },
          {
            kind: 'ul',
            items: [
              'Kimlik ve iletişim: ad, soyad, doğum tarihi, e-posta.',
              'Sağlık bilgileri: boy, kilo, aktivite düzeyi, ağrı bölgeleri, kronik rahatsızlıklar, belirtiler, ameliyat ve travma cevapları; egzersizlerden sonra bildirdiğiniz ağrı, zorluk ve notlar.',
              'Kullanım kayıtları: giriş ve çıkış zamanı, IP adresi.',
            ],
          },
          { kind: 'h3', text: 'Neden işliyoruz?' },
          {
            kind: 'p',
            text: 'Size egzersiz planı hazırlamak, planınızı izlemek, hesabınızın güvenliğini sağlamak ve kimliğiniz gizlenerek projenin bilimsel değerlendirmesini yapmak için.',
          },
          { kind: 'h3', text: 'Hukuki sebep' },
          {
            kind: 'p',
            text: 'Sağlık bilgileriniz açık rızanıza dayanarak (KVKK m. 6), diğer veriler hizmeti sunmak için gerekli olduğundan (KVKK m. 5) işlenir.',
          },
          { kind: 'h3', text: 'Kimlere aktarılıyor?' },
          {
            kind: 'p',
            text: 'Plan hazırlanırken yapay zekâ hizmet sağlayıcısına yalnız yaşınız, boyunuz, kilonuz, aktivite düzeyiniz, ağrı bölgeleriniz ve kronik rahatsızlıklarınız gönderilir; kimliğiniz gönderilmez. Uzmanlar planları adınızı görmeden, bir kullanıcı koduyla inceler.',
          },
          { kind: 'h3', text: 'Haklarınız' },
          {
            kind: 'p',
            text: "KVKK'nın 11. maddesine göre verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini ya da silinmesini isteme ve diğer haklara sahipsiniz. Bütün verilerinizi Profil › Verilerim sayfasında görebilir, hesabınızı orada silebilirsiniz.",
          },
        ],
      },
      {
        id: 'acik-riza',
        title: 'Açık rıza metni',
        blocks: [
          {
            kind: 'p',
            text: 'Aydınlatma metnini okudum. Sağlık bilgilerimin (anket cevaplarım, bildirdiğim ağrı ve zorluk değerleri, notlarım) bana egzersiz planı hazırlanması ve planımın izlenmesi için işlenmesine, plan hazırlanırken kimliğim gönderilmeden yapay zekâ hizmet sağlayıcısına aktarılmasına açık rıza veriyorum.',
          },
          {
            kind: 'p',
            text: 'Rızanızı hesabınızı silerek istediğiniz zaman geri alabilirsiniz; bu durumda bütün verileriniz silinir.',
          },
        ],
      },
      {
        id: 'gizlilik',
        title: 'Gizlilik politikası',
        blocks: [
          { kind: 'h3', text: 'Verileriniz nerede saklanır?' },
          {
            kind: 'p',
            text: 'Yalnız bizim sunucumuzda, şifreli bağlantıyla (HTTPS). Şifreniz açık metin olarak saklanmaz.',
          },
          { kind: 'h3', text: 'Yapay zekâ hizmeti' },
          {
            kind: 'p',
            text: 'Hizmet sağlayıcı: (seçildikten sonra yazılacak). Gönderilenler: yaş, boy, kilo, aktivite düzeyi, ağrı bölgeleri, kronik rahatsızlıklar. Gönderilmeyenler: ad, soyad, e-posta, doğum tarihi. Sağlayıcının verileri ne kadar sakladığı: (seçildikten sonra yazılacak).',
          },
          { kind: 'h3', text: 'Toplamadıklarımız' },
          {
            kind: 'ul',
            items: [
              'Telefon numarası, kimlik numarası, adres.',
              'Kamera görüntüsü ve konum.',
              'Reklam ya da başka şirketlerin takip araçları.',
            ],
          },
          { kind: 'h3', text: 'Ne kadar saklanır?' },
          {
            kind: 'p',
            text: 'Hesabınız durduğu sürece. Hesabınızı silerseniz verileriniz hemen silinir; yedeklerden bir sonraki yedekleme döngüsünde çıkar. Giriş kayıtları 1 yıl saklanır; silinen hesabın kayıtlarında adınız yerine "silinmiş kullanıcı" yazar.',
          },
          { kind: 'h3', text: 'E-postalar' },
          {
            kind: 'p',
            text: 'Yalnız hoş geldiniz e-postası ve şifre sıfırlama kodu gönderilir; e-postalarda sağlık bilgisi yoktur.',
          },
          { kind: 'h3', text: 'İletişim' },
          { kind: 'p', text: '(Yayından önce yazılacak.)' },
        ],
      },
    ] satisfies readonly LegalSection[],
  },
} as const;

// ERR_ messages owned by this area (none: both pages are text only)
export const landingErrors = {} satisfies Record<string, Message>;
