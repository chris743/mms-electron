/**
 * Strip parentheses from GS1 Application Identifiers
 * User enters: (01)12345(10)LOT123
 * Barcode needs: 0112345 10LOT123
 */
export function stripGS1Parentheses(data) {
  if (!data) return '';
  return data.replace(/[()]/g, '');
}

/**
 * Convert base64 image to ZPL ^GF graphic field format
 * Uses Canvas API for browser-side image processing
 */
async function imageToZPL(base64Data, targetWidth, targetHeight) {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      // Create canvas at target size
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');

      // Draw image scaled to target size
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      // Get pixel data
      const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
      const pixels = imageData.data;

      // Calculate bytes per row (must be byte-aligned, 8 pixels per byte)
      const bytesPerRow = Math.ceil(targetWidth / 8);
      const totalBytes = bytesPerRow * targetHeight;

      // Convert to 1-bit monochrome and build hex string
      let hexData = '';

      for (let y = 0; y < targetHeight; y++) {
        for (let byteIdx = 0; byteIdx < bytesPerRow; byteIdx++) {
          let byte = 0;
          for (let bit = 0; bit < 8; bit++) {
            const x = byteIdx * 8 + bit;
            if (x < targetWidth) {
              const pixelIdx = (y * targetWidth + x) * 4;
              // Convert to grayscale: (R + G + B) / 3
              const r = pixels[pixelIdx];
              const g = pixels[pixelIdx + 1];
              const b = pixels[pixelIdx + 2];
              const gray = (r + g + b) / 3;

              // Threshold: dark pixels (< 128) = black = 1
              if (gray < 128) {
                byte |= (1 << (7 - bit));
              }
            }
          }
          // Convert byte to 2-character hex string
          hexData += byte.toString(16).padStart(2, '0').toUpperCase();
        }
      }

      resolve({ hexData, bytesPerRow, totalBytes });
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = base64Data;
  });
}

/**
 * Generate ZPL code from label elements (async to support images)
 */
export async function generateZPL(elements, labelWidth, labelHeight) {
  let zpl = `^XA\n`;
  zpl += `^PW${labelWidth}\n`;
  zpl += `^LL${labelHeight}\n`;
  zpl += `^CI28\n`; // UTF-8 encoding

  for (const el of elements.filter(el => el.visible)) {
    const x = Math.round(el.x);
    const y = Math.round(el.y);

    switch (el.type) {
      case 'text':
        zpl += `^FO${x},${y}\n`;
        zpl += `^A0N,${el.fontSize},${el.fontSize}\n`;
        zpl += `^FD${el.text}^FS\n`;
        break;

      case 'barcode-gs1-128':
        zpl += `^FO${x},${y}\n`;
        zpl += `^BY${el.moduleWidth || 3}\n`;
        zpl += `^BCN,${el.height},${el.showText ? 'Y' : 'N'},N,N\n`;
        // >: starts Code B, >8 enables FNC1 for GS1
        // Strip parentheses from user-friendly AI format: (01)GTIN(10)LOT -> 01GTIN10LOT
        zpl += `^FD>;>8${stripGS1Parentheses(el.data)}^FS\n`;
        break;

      case 'barcode-gs1-databar':
        zpl += `^FO${x},${y}\n`;
        // ^BR parameters: orientation, symbology type, magnification, separator height, bar height, segment width
        const databarType = getDatabarTypeCode(el.subtype);
        zpl += `^BRN,${databarType},3,1,${el.height},22\n`;
        zpl += `^FD${el.data}^FS\n`;
        break;

      case 'barcode-upc':
        zpl += `^FO${x},${y}\n`;
        zpl += `^BUN,${el.height},${el.showText ? 'Y' : 'N'},N,N\n`;
        zpl += `^FD${el.data}^FS\n`;
        break;

      case 'barcode-ean':
        zpl += `^FO${x},${y}\n`;
        zpl += `^BEN,${el.height},${el.showText ? 'Y' : 'N'},N\n`;
        zpl += `^FD${el.data}^FS\n`;
        break;

      case 'voicepick':
        // Draw box around voice pick code
        zpl += `^FO${x},${y}\n`;
        zpl += `^GB${el.width + 20},${el.height + 10},2^FS\n`;
        // Draw text inside
        zpl += `^FO${x + 10},${y + 5}\n`;
        zpl += `^A0N,${el.fontSize},${el.fontSize}\n`;
        zpl += `^FD${el.text}^FS\n`;
        break;

      case 'datebox':
        // Draw box
        zpl += `^FO${x},${y}\n`;
        zpl += `^GB${el.width},${el.height},2^FS\n`;
        // Draw text inside
        zpl += `^FO${x + 5},${y + 10}\n`;
        zpl += `^A0N,${el.fontSize},${el.fontSize}\n`;
        zpl += `^FD${el.text}^FS\n`;
        break;

      case 'box':
        zpl += `^FO${x},${y}\n`;
        zpl += `^GB${el.width},${el.height},${el.borderWidth}^FS\n`;
        break;

      case 'line':
        zpl += `^FO${x},${y}\n`;
        zpl += `^GB${el.width},${el.height},${el.height}^FS\n`;
        break;

      case 'image':
        if (el.imageData) {
          const imgZpl = await imageToZPL(el.imageData, el.width || 100, el.height || 100);
          if (imgZpl) {
            zpl += `^FO${x},${y}\n`;
            zpl += `^GFA,${imgZpl.totalBytes},${imgZpl.totalBytes},${imgZpl.bytesPerRow},\n`;
            zpl += `${imgZpl.hexData}^FS\n`;
          }
        }
        break;

      default:
        break;
    }
  }

  zpl += `^XZ`;
  return zpl;
}

/**
 * Get DataBar symbology type code
 */
function getDatabarTypeCode(subtype) {
  const types = {
    'omnidirectional': 1,
    'truncated': 2,
    'stacked': 3,
    'stacked-omnidirectional': 4,
    'limited': 5,
    'expanded': 6,
    'expanded-stacked': 7
  };
  return types[subtype] || 1;
}

/**
 * Parse ZPL code (basic implementation)
 */
export function parseZPL(zpl) {
  const elements = [];
  // Basic parsing - would need more complete implementation for full support
  // This is a placeholder for potential import functionality
  return elements;
}