// Turkish email texts of the "auth" area (CLAUDE.md "Decisions"). KAPSAM § 5: welcome mail, no health data.
export function welcomeMail(firstName: string): { subject: string; text: string } {
  return {
    subject: "FizyoPlan'a hoş geldiniz",
    text: [
      `Merhaba ${firstName},`,
      '',
      "FizyoPlan'a hoş geldiniz. Sağlık anketinizi doldurarak size özel egzersiz planınızı oluşturabilirsiniz.",
    ].join('\n'),
  };
}
