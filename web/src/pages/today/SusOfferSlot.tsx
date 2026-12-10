import { SusOfferCard } from '../sus/SusOfferCard.tsx';

// The SUS offer card "Kullanılabilirlik anketi" (ekranlar.md § 4.3 TD-1n, K-21), at the bottom of the left column under
// "Bu hafta yapılmayanlar" (and under the plan summary of a completed plan). Drawn when `visible` (the API's
// `susOffer`) is true; the card itself lives in the SUS area (İP-36b).
export function SusOfferSlot({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return <SusOfferCard />;
}
