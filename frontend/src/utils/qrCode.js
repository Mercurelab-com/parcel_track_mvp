/**
 * Zero-dependency ISO/IEC 18004 QR Code (Byte mode, Error Correction Level M,
 * Versions 1–10) generator producing a boolean module matrix for crisp SVG rendering.
 *
 * Supports UTF-8 payloads up to 213 bytes (more than sufficient for ParcelTrack
 * public tracking URLs such as https://domain.app/track?code=PT-BAM-8F31A2).
 */

// GF(256) exponent and logarithm lookup tables (primitive polynomial 0x11D)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const result = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ result[0];
    for (let j = 0; j < ecCount - 1; j++) {
      result[j] = result[j + 1];
    }
    result[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        result[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return result;
}

// ISO/IEC 18004 Table 9 specs for Error Correction Level M (Versions 1..10)
// blocks: array of [numBlocks, dataCodewordsPerBlock, ecCodewordsPerBlock]
const VERSION_SPECS_M = [
  null,
  { version: 1, totalData: 16, blocks: [[1, 16, 10]], align: [] },
  { version: 2, totalData: 28, blocks: [[1, 28, 16]], align: [6, 18] },
  { version: 3, totalData: 44, blocks: [[1, 44, 26]], align: [6, 22] },
  { version: 4, totalData: 64, blocks: [[2, 32, 18]], align: [6, 26] },
  { version: 5, totalData: 86, blocks: [[2, 43, 24]], align: [6, 30] },
  { version: 6, totalData: 108, blocks: [[4, 27, 16]], align: [6, 34] },
  { version: 7, totalData: 124, blocks: [[4, 31, 18]], align: [6, 22, 38] },
  { version: 8, totalData: 154, blocks: [[2, 38, 22], [2, 39, 22]], align: [6, 24, 42] },
  { version: 9, totalData: 182, blocks: [[3, 36, 22], [2, 37, 22]], align: [6, 26, 46] },
  { version: 10, totalData: 216, blocks: [[4, 43, 26], [1, 44, 26]], align: [6, 28, 50] },
];

// BCH(18,6) version info bits for versions 7..10
const VERSION_INFO_BITS = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

function utf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(str));
  }
  const encoded = unescape(encodeURIComponent(str));
  const out = [];
  for (let i = 0; i < encoded.length; i++) {
    out.push(encoded.charCodeAt(i));
  }
  return out;
}

function chooseVersion(byteLength) {
  for (let v = 1; v <= 10; v++) {
    const spec = VERSION_SPECS_M[v];
    const countBits = v < 10 ? 8 : 16;
    const totalBitsNeeded = 4 + countBits + byteLength * 8;
    if (totalBitsNeeded <= spec.totalData * 8) {
      return spec;
    }
  }
  return VERSION_SPECS_M[10];
}

function buildCodewords(bytes, spec) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  const countBits = spec.version < 10 ? 8 : 16;
  const maxBytes = Math.floor((spec.totalData * 8 - 4 - countBits) / 8);
  const clipped = bytes.slice(0, maxBytes);

  // Mode indicator: Byte mode (0100)
  pushBits(0b0100, 4);
  pushBits(clipped.length, countBits);
  for (let i = 0; i < clipped.length; i++) {
    pushBits(clipped[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const capacityBits = spec.totalData * 8;
  const terminatorLen = Math.min(4, capacityBits - bits.length);
  pushBits(0, terminatorLen);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  // Convert bits to data bytes
  const dataCodewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bits[i + b];
    }
    dataCodewords.push(byte);
  }

  // Pad bytes alternating 0xEC and 0x11
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCodewords.length < spec.totalData) {
    dataCodewords.push(padBytes[padIdx % 2]);
    padIdx += 1;
  }

  // Split into RS blocks & compute EC codewords
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (const [count, dataLen, ecLen] of spec.blocks) {
    for (let b = 0; b < count; b++) {
      const slice = dataCodewords.slice(offset, offset + dataLen);
      offset += dataLen;
      dataBlocks.push(slice);
      ecBlocks.push(Array.from(rsComputeEcc(slice, ecLen)));
    }
  }

  // Interleave data codewords, then EC codewords
  const finalCodewords = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) finalCodewords.push(block[i]);
    }
  }
  const maxEcLen = Math.max(...ecBlocks.map((b) => b.length));
  for (let i = 0; i < maxEcLen; i++) {
    for (const block of ecBlocks) {
      if (i < block.length) finalCodewords.push(block[i]);
    }
  }

  return finalCodewords;
}

function getFormatBitsM(mask) {
  // Error correction level M = 00
  const data = mask & 0b111;
  let rem = data << 10;
  for (let bit = 14; bit >= 10; bit--) {
    if ((rem >>> bit) & 1) {
      rem ^= 0x537 << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function createEmptyMatrix(size) {
  return Array.from({ length: size }, () => new Uint8Array(size));
}

function placeFunctionPatterns(spec) {
  const size = spec.version * 4 + 17;
  const modules = createEmptyMatrix(size);
  const isFunc = createEmptyMatrix(size);

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    }
  };

  // Finder patterns + 1-module white separators
  const drawFinder = (topR, topC) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = topC + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (isBorder || isCenter) ? 1 : 0);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const bit = i % 2 === 0 ? 1 : 0;
    setFunc(6, i, bit);
    setFunc(i, 6, bit);
  }

  // Alignment patterns
  const centers = spec.align;
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      const rCenter = centers[i];
      const cCenter = centers[j];
      // Skip alignment patterns that overlap the three finder patterns
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === centers.length - 1) ||
        (i === centers.length - 1 && j === 0)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(rCenter + dr, cCenter + dc, dist !== 1 ? 1 : 0);
        }
      }
    }
  }

  // Reserve format info areas + fixed dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, 0);
      setFunc(i, 8, 0);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, 0);
    setFunc(size - 1 - i, 8, 0);
  }
  setFunc(size - 8, 8, 1); // Fixed dark module

  // Version info blocks (versions >= 7)
  if (spec.version >= 7) {
    const vBits = VERSION_INFO_BITS[spec.version];
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >>> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(b, a, bit);
      setFunc(a, b, bit);
    }
  }

  return { size, modules, isFunc };
}

function drawFormatBits(modules, size, mask) {
  const formatBits = getFormatBitsM(mask);

  // Top-left finder
  const tlCoords = [
    [8, 0],
    [8, 1],
    [8, 2],
    [8, 3],
    [8, 4],
    [8, 5],
    [8, 7],
    [8, 8],
    [7, 8],
    [5, 8],
    [4, 8],
    [3, 8],
    [2, 8],
    [1, 8],
    [0, 8],
  ];
  for (let i = 0; i < 15; i++) {
    const bit = (formatBits >>> (14 - i)) & 1;
    const [r, c] = tlCoords[i];
    modules[r][c] = bit;
  }

  // Bottom-left (bits 14..8) & Top-right (bits 7..0)
  for (let i = 0; i < 7; i++) {
    const bit = (formatBits >>> (14 - i)) & 1;
    modules[size - 1 - i][8] = bit;
  }
  for (let i = 0; i < 8; i++) {
    const bit = (formatBits >>> (7 - i)) & 1;
    modules[8][size - 8 + i] = bit;
  }
}

function maskCondition(mask, r, c) {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function placeDataBits(modules, isFunc, size, codewords) {
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1; // Skip vertical timing column
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx += 1;
        }
        modules[r][c] = bit;
      }
    }
    upward = !upward;
  }
}

function evaluatePenalty(modules, size) {
  let penalty = 0;

  // Rule 1: Runs of 5+ same-colored modules in rows & columns
  for (let r = 0; r < size; r++) {
    let runVal = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === runVal) {
        runLen += 1;
        if (runLen === 5) penalty += 3;
        else if (runLen > 5) penalty += 1;
      } else {
        runVal = modules[r][c];
        runLen = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let runVal = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === runVal) {
        runLen += 1;
        if (runLen === 5) penalty += 3;
        else if (runLen > 5) penalty += 1;
      } else {
        runVal = modules[r][c];
        runLen = 1;
      }
    }
  }

  // Rule 2: 2x2 blocks of identical color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (
        v === modules[r][c + 1] &&
        v === modules[r + 1][c] &&
        v === modules[r + 1][c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  // Rule 4: Dark/light balance
  let darkCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) darkCount += 1;
    }
  }
  const percent = (darkCount * 100) / (size * size);
  const diff = Math.floor(Math.abs(percent - 50) / 5);
  penalty += diff * 10;

  return penalty;
}

/**
 * Generate a scannable QR code matrix for any UTF-8 string.
 * Returns { size, modules } where modules[row][col] is 1 (dark) or 0 (light).
 */
export function generateQrMatrix(text) {
  const payload = String(text || '');
  const bytes = utf8Bytes(payload);
  const spec = chooseVersion(bytes.length);
  const codewords = buildCodewords(bytes, spec);
  const { size, modules: baseModules, isFunc } = placeFunctionPatterns(spec);

  placeDataBits(baseModules, isFunc, size, codewords);

  let bestMask = 0;
  let bestScore = Infinity;
  let bestModules = null;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseModules.map((row) => Uint8Array.from(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskCondition(mask, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    drawFormatBits(candidate, size, mask);
    const score = evaluatePenalty(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestModules = candidate;
    }
  }

  return { size, mask: bestMask, modules: bestModules };
}
