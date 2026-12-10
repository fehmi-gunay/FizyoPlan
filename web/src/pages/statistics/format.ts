// Number and date text of AD-5 (ekranlar.md § 38.1 "Sayı biçimi"): decimal comma, thousands dot, percent in front
// ("%90,3"), mean and s with one decimal, t with two, p with three ("p < 0,001" below 0.001). The API sends plain
// numbers; every rounding for display happens here (only U and D percent are rounded by the server).
const LOCALE = 'tr-TR';
const ZONE = 'Europe/Istanbul';

function numberFormat(minDigits: number, maxDigits: number): Intl.NumberFormat {
  return new Intl.NumberFormat(LOCALE, { minimumFractionDigits: minDigits, maximumFractionDigits: maxDigits, useGrouping: true });
}

const whole = numberFormat(0, 0);
const oneDecimal = numberFormat(1, 1);
const twoDecimals = numberFormat(2, 2);
const threeDecimals = numberFormat(3, 3);
const upToOneDecimal = numberFormat(0, 1);

// "1.204"; `minimumGroupingDigits` of the locale could drop the dot of a four-digit number, so group by hand
export function formatCount(value: number): string {
  return whole.format(value).replace(/^(-?\d)(\d{3})$/, '$1.$2');
}

// "%90,3"
export function formatPercent(value: number): string {
  return `%${oneDecimal.format(value)}`;
}

// Mean and standard deviation: "77,8"
export function formatMean(value: number): string {
  return oneDecimal.format(value);
}

// "4,00"
export function formatT(value: number): string {
  return twoDecimals.format(value);
}

// "0,004"; the caller writes "p < 0,001" for `isTinyP`
export function formatP(value: number): string {
  return threeDecimals.format(value);
}

export function isTinyP(value: number): boolean {
  return value < 0.001;
}

// A range edge: "49,9", "50", "100"
export function formatEdge(value: number): string {
  return upToOneDecimal.format(value);
}

const dateFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, day: 'numeric', month: 'long', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hour12: false });

// "7 Nisan 2027, 09:50" (Europe/Istanbul, K-10)
export function formatGeneratedAt(iso: string): string {
  const date = new Date(iso);
  return `${dateFormat.format(date)}, ${timeFormat.format(date)}`;
}
