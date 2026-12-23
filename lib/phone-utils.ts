/**
 * Menormalisasi nomor telepon Indonesia/internasional ke format digit E.164 tanpa tanda '+'
 * untuk tautan WhatsApp (`https://wa.me/<nomor>`).
 * Contoh: "0812-3456-7890" -> "6281234567890", "+62 812 3456" -> "6281234567890".
 */
export function normalisasiNomorWhatsApp(
  phone: string | null | undefined,
): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!digits) return null;

  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    digits = `62${digits}`;
  }

  if (digits.length < 9 || digits.length > 15) {
    return null;
  }

  return digits;
}

export function buildWhatsAppUrl(
  phone: string | null | undefined,
  text?: string | null,
): string | null {
  const normalized = normalisasiNomorWhatsApp(phone);
  if (!normalized) return null;
  const pesan = text?.trim();
  if (!pesan) return `https://wa.me/${normalized}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(pesan)}`;
}
