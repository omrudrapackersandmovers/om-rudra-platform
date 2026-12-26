/**
 * Normalizes Indian phone numbers for WhatsApp (wa.me) and tel: links.
 * Avoids double-prefixing "91" when the number already includes country code.
 */
export function normalizeWhatsAppDigits(phone) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export function getWhatsAppUrl(phone, message) {
  const digits = normalizeWhatsAppDigits(phone);
  if (!digits) return "#";
  if (message) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${digits}`;
}

export function getTelHref(phone) {
  const cleaned = String(phone || "").trim();
  if (!cleaned) return "#";
  const digits = cleaned.replace(/[^0-9]/g, "");
  if (digits.length === 10) return `tel:+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `tel:+${digits}`;
  return `tel:${cleaned}`;
}
