// ========== Code 128 Encoding ==========
const CODE128_PATTERNS = [
  '11011001100', '11001101100', '11001100110', '10010011000', '10010001100',
  '10001001100', '10011001000', '10011000100', '10001100100', '11001001000',
  '11001000100', '11000100100', '10110011100', '10011011100', '10011001110',
  '10111001100', '10011101100', '10011100110', '11001110010', '11001011100',
  '11001001110', '11011100100', '11001110100', '11101101110', '11101001100',
  '11100101100', '11100100110', '11101100100', '11100110100', '11100110010',
  '11011011000', '11011000110', '11000110110', '10100011000', '10001011000',
  '10001000110', '10110001000', '10001101000', '10001100010', '11010001000',
  '11000101000', '11000100010', '10110111000', '10110001110', '10001101110',
  '10111011000', '10111000110', '10001110110', '11101110110', '11010001110',
  '11000101110', '11011101000', '11011100010', '11011101110', '11101011000',
  '11101000110', '11100010110', '11101101000', '11101100010', '11100011010',
  '11101111010', '11001000010', '11110001010', '10100110000', '10100001100',
  '10010110000', '10010000110', '10000101100', '10000100110', '10110010000',
  '10110000100', '10011010000', '10011000010', '10000110100', '10000110010',
  '11000010010', '11001010000', '11110111010', '11000010100', '10001111010',
  '10100111100', '10010111100', '10010011110', '10111100100', '10011110100',
  '10011110010', '11110100100', '11110010100', '11110010010', '11011011110',
  '11011110110', '11110110110', '10101111000', '10100011110', '10001011110',
  '10111101000', '10111100010', '11110101000', '11110100010', '10111011110',
  '10111101110', '11101011110', '11110101110', '11010000100', '11010010000',
  '11010011100', '1100011101011'
];

const CODE128_START_B = 104;
const CODE128_STOP = 106;
const CODE128_FNC1 = 102;

export function encodeCode128(data, isGS1 = false) {
  let values = [CODE128_START_B];
  if (isGS1) values.push(CODE128_FNC1);
  
  for (let i = 0; i < data.length; i++) {
    const charCode = data.charCodeAt(i);
    if (charCode >= 32 && charCode <= 126) {
      values.push(charCode - 32);
    }
  }
  
  // Calculate check digit
  let checksum = values[0];
  for (let i = 1; i < values.length; i++) {
    checksum += values[i] * i;
  }
  values.push(checksum % 103);
  values.push(CODE128_STOP);
  
  return values.map(v => CODE128_PATTERNS[v]).join('');
}

// ========== EAN-13 Encoding ==========
const EAN_L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const EAN_G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
const EAN_R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
const EAN_PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];

export function encodeEAN13(data) {
  const digits = data.replace(/\D/g, '').padStart(13, '0').slice(0, 13);
  const parity = EAN_PARITY[parseInt(digits[0])];
  
  let encoding = '101'; // Start
  for (let i = 1; i <= 6; i++) {
    const d = parseInt(digits[i]);
    encoding += parity[i-1] === 'L' ? EAN_L[d] : EAN_G[d];
  }
  encoding += '01010'; // Middle
  for (let i = 7; i <= 12; i++) {
    encoding += EAN_R[parseInt(digits[i])];
  }
  encoding += '101'; // End
  
  return encoding;
}

// ========== UPC-A Encoding ==========
export function encodeUPCA(data) {
  const digits = data.replace(/\D/g, '').padStart(12, '0').slice(0, 12);
  return encodeEAN13('0' + digits);
}

// ========== SVG Generator ==========
export function generateBarcodeSVG(encoding, height, showText = true, data = '', fontFamily = 'Arial, sans-serif', moduleWidth = 1) {
  const quietZone = 10;
  const totalWidth = encoding.length * moduleWidth + quietZone * 2;

  let bars = '';
  let x = quietZone;
  for (let i = 0; i < encoding.length; i++) {
    if (encoding[i] === '1') {
      bars += `<rect x="${x}" y="0" width="${moduleWidth}" height="${height - (showText ? 20 : 0)}" fill="black"/>`;
    }
    x += moduleWidth;
  }

  const textElement = showText
    ? `<text x="${totalWidth/2}" y="${height - 4}" text-anchor="middle" font-family="${fontFamily}" font-size="12">${data}</text>`
    : '';

  // Use viewBox for coordinate system, width/height 100% to fill container
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${height}" width="100%" height="100%">
    <rect width="100%" height="100%" fill="white"/>
    ${bars}
    ${textElement}
  </svg>`;
}

/**
 * Calculate barcode dimensions based on encoding and module width
 */
export function calculateBarcodeWidth(encoding, moduleWidth = 1) {
  const quietZone = 10;
  return encoding.length * moduleWidth + quietZone * 2;
}