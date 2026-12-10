// The four reasons of an API field error (DECISION: generic wording; forms with a designed text for a field
// use that text instead, e.g. AU-1 "Adınızı yazın.")
export const fieldErrorStrings = {
    required: 'Bu alanı doldurun.',
    invalid: 'Bu alandaki değer geçerli değil.',
    too_small: 'Girdiğiniz değer çok kısa ya da çok küçük.',
    too_big: 'Girdiğiniz değer çok uzun ya da çok büyük.',
    unknown: 'Bu alanı kontrol edin.',
} as const;
