// ========== CRC16 Table for Voice Pick Code ==========
const crc16Table = (() => {
  const table = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? ((crc >> 1) ^ 0xA001) : (crc >> 1);
    }
    table[i] = crc;
  }
  return table;
})();

function calculateCRC16(str) {
  let crc = 0;
  for (let i = 0; i < str.length; i++) {
    const byte = str.charCodeAt(i) & 0xFF;
    crc = (crc >> 8) ^ crc16Table[(crc ^ byte) & 0xFF];
  }
  return crc;
}

/**
 * Generate Voice Pick Code from GTIN, Lot Number, and optional Pack Date
 * Returns format: "XX-XX"
 */
export function generateVoicePickCode(gtin, lotNumber, packDate = '') {
  // Combine GTIN + Lot + Date (date is optional)
  const combined = `${gtin}${lotNumber}${packDate}`.toUpperCase();
  const crc = calculateCRC16(combined);
  // Format as XX-XX (last 4 digits split into two pairs)
  const code = crc.toString().padStart(4, '0').slice(-4);
  return `${code.slice(0, 2)}-${code.slice(2)}`;
}

/**
 * Calculate GS1 Check Digit for 13-digit base
 */
export function calculateGS1CheckDigit(digits) {
  const nums = digits.replace(/\D/g, '').split('').map(Number);
  if (nums.length !== 13) return '';
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    sum += nums[i] * (i % 2 === 0 ? 1 : 3);
  }
  return ((10 - (sum % 10)) % 10).toString();
}

/**
 * Format a complete GTIN-14 from company prefix, item reference, and indicator
 */
export function formatGTIN14(companyPrefix, itemRef, indicator = '0') {
  const base = `${indicator}${companyPrefix}${itemRef}`.padEnd(13, '0').slice(0, 13);
  return base + calculateGS1CheckDigit(base);
}

/**
 * Validate GTIN-14 check digit
 */
export function validateGTIN14(gtin) {
  if (gtin.length !== 14) return false;
  const base = gtin.slice(0, 13);
  const checkDigit = gtin.slice(13);
  return calculateGS1CheckDigit(base) === checkDigit;
}

/**
 * Format GS1-128 barcode data string
 */
export function formatGS1128Data(gtin, lotNumber, packDate = '') {
  let data = gtin;
  if (packDate) {
    // Convert date to YYMMDD format if needed
    data += `11${packDate}`;
  }
  return data;
}