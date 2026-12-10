// SLOT for the SUS offer card "Kullanılabilirlik anketi" (ekranlar.md § 4.3 TD-1n, K-21). İP-36b fills it: it draws
// the card when `visible` (the API's `susOffer`) is true. İP-12b only keeps the place, at the bottom of the left
// column under "Bu hafta yapılmayanlar" (and under the plan summary of a completed plan).
export function SusOfferSlot({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return null;
}
