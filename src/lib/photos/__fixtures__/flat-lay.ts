import sharp from "sharp";

/**
 * Synthetic flat-lay for live tagging tests: red T-shirt top-left, grey cardigan top-right,
 * blue jeans below. Expected order after sorting: tshirt, cardigan, jeans.
 */
export async function drawFlatLay(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200">
  <rect width="1200" height="1200" fill="#f4f1ec"/>
  <!-- T-shirt -->
  <path d="M170 120 L290 80 Q350 130 410 80 L530 120 L590 260 L500 290 L480 230 L480 520 L220 520 L220 230 L200 290 L110 260 Z"
        fill="#d62828" stroke="#9b1c1c" stroke-width="4"/>
  <!-- Cardigan: long sleeves, button placket -->
  <path d="M700 90 L800 60 L860 140 L920 60 L1020 90 L1110 500 L1040 520 L990 250 L990 560 L730 560 L730 250 L680 520 L610 500 Z"
        fill="#8d8d8d" stroke="#5c5c5c" stroke-width="4"/>
  <line x1="860" y1="140" x2="860" y2="560" stroke="#5c5c5c" stroke-width="5"/>
  <circle cx="875" cy="220" r="9" fill="#eeeeee"/><circle cx="875" cy="320" r="9" fill="#eeeeee"/>
  <circle cx="875" cy="420" r="9" fill="#eeeeee"/><circle cx="875" cy="510" r="9" fill="#eeeeee"/>
  <!-- Jeans -->
  <path d="M420 650 L780 650 L800 1150 L640 1150 L600 800 L560 1150 L400 1150 Z"
        fill="#2b4c7e" stroke="#1b2f50" stroke-width="5"/>
  <rect x="420" y="650" width="360" height="40" fill="#24406a"/>
  <line x1="600" y1="690" x2="600" y2="800" stroke="#f2b134" stroke-width="3"/>
</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer();
}

/** No garments at all: a plain wooden-table-ish gradient. */
export async function drawEmptyTable(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b08968"/><stop offset="1" stop-color="#7f5539"/></linearGradient></defs>
  <rect width="1000" height="800" fill="url(#g)"/></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer();
}
