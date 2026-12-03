/**
 * Menyusun ulang teks pesan WhatsApp secara deterministik berdasarkan kuantitas
 * yang telah ditinjau/diedit oleh General Manager (zero-hallucination).
 */
export function buildSupplierDraftMessage({ supplierName, items = [] }) {
  const validItems = items.filter((item) => Number(item.qty) > 0);

  if (!validItems.length) {
    return '';
  }

  const formattedItems = validItems
    .map((item) => `${item.name} sebanyak ${Number(item.qty)} ${item.unit}`)
    .join(', ');

  return `Halo ${supplierName}, kami dari Hidji Coffee & Matcha (Farmasi UGM) ingin memesan ${formattedItems} untuk pengiriman besok pagi. Mohon konfirmasi ketersediaan stoknya. Terima kasih!`;
}

export function extractPhoneFromWaLink(waLink = '', fallbackPhone = '') {
  const match = String(waLink).match(/wa\.me\/(\d+)/);
  return match ? match[1] : String(fallbackPhone || '').replace(/\D/g, '');
}

export function buildWaLink(phone, message) {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  const encodedText = encodeURIComponent(message || '');
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}
