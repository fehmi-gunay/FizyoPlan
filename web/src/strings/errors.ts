import type { Message } from './message.ts';

// ERR_ messages that belong to no single area (the API sends codes, never text; CLAUDE.md "Decisions").
// Texts from the design are copied; the rest are DECISION and marked. A page package adds the codes of its own
// pages to its area file (`<area>Errors`), not here.

// DECISION: text for a code that is not in any table (the GE-1c server-error text)
export const unknownError: Message = {
  title: 'Bir sorun oluştu.',
  text: 'Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin.',
};

export const commonErrors = {
  // DECISION: generic text; each form shows the field messages and its own summary (K-3)
  ERR_INVALID_INPUT: {
    title: 'Bazı alanlar eksik ya da hatalı.',
    text: 'Alanları kontrol edip tekrar deneyin.',
  },
  // K-2, ekranlar.md § 12.1
  ERR_FORBIDDEN: {
    title: 'Bu sayfayı görme izniniz yok.',
    text: 'Bu sayfa hesabınızın erişebileceği sayfalardan biri değil.',
  },
  // DECISION: screens with their own text (PL-4 "Bu plan artık onay beklemiyor.") override it
  ERR_INVALID_STATE: {
    title: 'Bu işlem şu anda yapılamıyor.',
    text: 'Durum değişmiş olabilir. Sayfayı yenileyip güncel durumu görün.',
  },
  // GE-1c server error
  ERR_DB_CONNECTION: {
    title: 'Bir sorun oluştu.',
    text: 'Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin.',
  },
  ERR_INTERNAL: {
    title: 'Bir sorun oluştu.',
    text: 'Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin.',
  },
  // GE-2 404 text; DECISION: used when the API says a record does not exist
  ERR_NOT_FOUND: {
    title: 'Bu sayfayı bulamadık.',
    text: 'Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.',
  },
  // DECISION: generic text for K-27 limits; sign-in (AU-2: "Çok fazla deneme yaptınız.") and plan requests
  // (PL-3d) have their own text on their screens
  ERR_RATE_LIMITED: {
    title: 'Çok fazla deneme yaptınız.',
    text: 'Güvenliğiniz için işlemi kısa bir süre durdurduk. Biraz bekleyip tekrar deneyin.',
  },
} satisfies Record<string, Message>;
