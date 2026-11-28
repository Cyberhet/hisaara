/** Builds a real wa.me deep link with prefilled text. Never sends anything
 * automatically — the user still taps Share/Send inside WhatsApp themselves. */
export function buildWhatsAppLink(message: string, phone?: string | null): string {
  const digits = phone ? phone.replace(/[^\d]/g, "") : "";
  const path = digits ? digits : "";
  return `https://wa.me/${path}?text=${encodeURIComponent(message)}`;
}
