import { OUTLINE, type BirdColor, type MedalType } from './constants';

export interface SpriteAtlas {
  bgDay: HTMLCanvasElement;
  bgNight: HTMLCanvasElement;
  ground: HTMLCanvasElement;
  birds: Record<BirdColor, [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement]>;
  pipeTop: HTMLCanvasElement;
  pipeBottom: HTMLCanvasElement;
  title: HTMLCanvasElement;
  getReady: HTMLCanvasElement;
  gameOver: HTMLCanvasElement;
  tutorial: HTMLCanvasElement;
  scoreboard: HTMLCanvasElement;
  leaderboard: HTMLCanvasElement;
  medals: Record<MedalType, HTMLCanvasElement>;
  sparkles: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  newBadge: HTMLCanvasElement;
  btnPlay: HTMLCanvasElement;
  btnScore: HTMLCanvasElement;
  btnOk: HTMLCanvasElement;
  btnPause: HTMLCanvasElement;
  btnResume: HTMLCanvasElement;
  btnSoundOn: HTMLCanvasElement;
  btnSoundOff: HTMLCanvasElement;
  digitsBig: HTMLCanvasElement[];
  digitsMed: HTMLCanvasElement[];
  digitsSmall: HTMLCanvasElement[];
  emptyDash: HTMLCanvasElement;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  palette: Record<string, string>,
  ox = 0,
  oy = 0,
) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = palette[ch];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}

/** Integer-pixel filled circle (no anti-aliasing) */
function fillPixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  ctx.fillStyle = color;
  const r2 = r * r;
  const ir = Math.ceil(r);
  for (let dy = -ir; dy <= ir; dy++) {
    for (let dx = -ir; dx <= ir; dx++) {
      if (dx * dx + dy * dy <= r2) {
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}

// ============================================================================
// BIRDS (17x12 native pixel art, 3 flap frames x 3 original colors)
// ============================================================================

const BIRD_FRAME_UP = [
  '......KKKKKK.....',
  '....KKHHHKWWK....',
  '..KKKKHBKWWWWK...',
  '.KWWWWKBKWWWKWK..',
  'KWWWWWKBKWWWKWK..',
  'KGGGGKBBBKWWWWK..',
  '.KKKKBBBBBKKKKKK.',
  '..KBBBBBBKOOOOOOK',
  '..KSSSSSKOKKKKKK.',
  '..KSSSSSSKRRRRRK.',
  '...KKSSSSSKKKKK..',
  '.....KKKKK.......',
];

const BIRD_FRAME_MID = [
  '......KKKKKK.....',
  '....KKHHHKWWK....',
  '...KHHBBKWWWWK...',
  '..KBBBBBKWWWKWK..',
  '.KKKKKBBKWWWKWK..',
  'KWWWWWKBBKWWWWK..',
  'KGGGGGKBBBKKKKKK.',
  '.KKKKKBBBKOOOOOOK',
  '..KSSSSSKOKKKKKK.',
  '..KSSSSSSKRRRRRK.',
  '...KKSSSSSKKKKK..',
  '.....KKKKK.......',
];

const BIRD_FRAME_DOWN = [
  '......KKKKKK.....',
  '....KKHHHKWWK....',
  '...KHHBBKWWWWK...',
  '..KBBBBBKWWWKWK..',
  '.KBBBBBBKWWWKWK..',
  '.KKKKBBBBKWWWWK..',
  'KWWWWKBBBBKKKKKK.',
  'KWWWWWKBBKOOOOOOK',
  'KGGGGKSSKOKKKKKK.',
  '.KKKKSSSSKRRRRRK.',
  '...KKSSSSSKKKKK..',
  '.....KKKKK.......',
];

const BIRD_PALETTES: Record<BirdColor, Record<string, string>> = {
  yellow: {
    K: OUTLINE,
    H: '#FBE86C',
    B: '#F8B733',
    S: '#DF8B24',
    W: '#FFFFFF',
    G: '#F2DC96',
    O: '#FA6631',
    R: '#E84D20',
  },
  blue: {
    K: OUTLINE,
    H: '#A8EEFC',
    B: '#44B8E8',
    S: '#2A7EC2',
    W: '#FFFFFF',
    G: '#C2EAF8',
    O: '#FA6631',
    R: '#E84D20',
  },
  red: {
    K: OUTLINE,
    H: '#FFA282',
    B: '#EC5236',
    S: '#BA311E',
    W: '#FFFFFF',
    G: '#F8CFC2',
    O: '#FA9E2B',
    R: '#E07818',
  },
};

function buildBirdFrame(rows: string[], color: BirdColor): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(17, 12);
  drawGrid(ctx, rows, BIRD_PALETTES[color]);
  return c;
}

// ============================================================================
// BACKGROUNDS (144x256 native: Day & Night)
// ============================================================================

function buildBackground(theme: 'day' | 'night'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(144, 256);
  const isDay = theme === 'day';

  // 1. Sky
  px(ctx, 0, 0, isDay ? '#4EC0CA' : '#008793', 144, 256);

  // Night stars (crisp tiny pixel dots and 3x3 sparkles)
  if (!isDay) {
    const stars: Array<[number, number, 0 | 1 | 2]> = [
      [10, 18, 0], [28, 34, 1], [46, 14, 0], [64, 42, 0], [82, 20, 2],
      [104, 30, 0], [126, 16, 1], [136, 48, 0], [18, 66, 0], [38, 82, 2],
      [58, 68, 0], [76, 92, 0], [96, 62, 1], [116, 78, 0], [132, 96, 0],
      [12, 110, 1], [32, 124, 0], [54, 108, 0], [72, 128, 0], [92, 114, 0],
      [112, 126, 2], [128, 118, 0], [22, 142, 0], [66, 144, 1], [106, 140, 0],
    ];
    for (const [sx, sy, kind] of stars) {
      if (kind === 0) {
        px(ctx, sx, sy, '#9CE8EE');
      } else if (kind === 1) {
        px(ctx, sx, sy, '#FFFFFF');
      } else {
        px(ctx, sx, sy, '#FFFFFF');
        px(ctx, sx - 1, sy, '#7CDCE4');
        px(ctx, sx + 1, sy, '#7CDCE4');
        px(ctx, sx, sy - 1, '#7CDCE4');
        px(ctx, sx, sy + 1, '#7CDCE4');
      }
    }
  }

  // 2. Fluffy horizon clouds (continuous bubbly band sitting behind city)
  const cloudEdge = isDay ? '#FFFFFF' : '#1F8E96';
  const cloudFill = isDay ? '#E4FCD9' : '#14727B';
  const cloudShade = isDay ? '#D0F2C8' : '#0F6169';

  const domes: Array<[number, number, number]> = [
    [6, 174, 11], [20, 168, 13], [36, 173, 10], [49, 166, 14],
    [65, 172, 11], [79, 165, 13], [94, 171, 12], [109, 167, 13],
    [125, 172, 11], [139, 168, 12],
  ];
  // Outer bright highlight ring
  for (const [cx, cy, r] of domes) {
    fillPixelCircle(ctx, cx, cy, r, cloudEdge);
  }
  // Main cloud fill slightly lower
  for (const [cx, cy, r] of domes) {
    fillPixelCircle(ctx, cx, cy + 2, r - 0.5, cloudFill);
  }
  px(ctx, 0, 172, cloudFill, 144, 30);
  // Subtle lower cloud shade band
  px(ctx, 0, 182, cloudShade, 144, 20);

  // 3. Distant city skyline (soft low-contrast silhouette with crisp pixel windows)
  const bBack = isDay ? '#B5E9CF' : '#105A63';
  const bMid = isDay ? '#9CDDC0' : '#0C4C55';
  const bSide = isDay ? '#82CCB0' : '#083D45';
  const bLine = isDay ? '#6FBBA0' : '#063138';
  const winLight = isDay ? '#DBF8E4' : '#F6E05E';
  const winDim = isDay ? '#76C1A6' : '#63D2DC';
  const winOff = isDay ? '#7EC6AC' : '#073840';

  interface Building {
    x: number;
    w: number;
    top: number;
    layer: 0 | 1;
    step?: number;
    antenna?: boolean;
  }

  const buildings: Building[] = [
    // Back layer
    { x: 0, w: 12, top: 173, layer: 0 },
    { x: 14, w: 10, top: 168, layer: 0, step: 2 },
    { x: 30, w: 11, top: 170, layer: 0 },
    { x: 48, w: 13, top: 166, layer: 0, antenna: true },
    { x: 68, w: 10, top: 172, layer: 0 },
    { x: 84, w: 12, top: 167, layer: 0, step: 3 },
    { x: 104, w: 11, top: 171, layer: 0 },
    { x: 122, w: 12, top: 168, layer: 0, antenna: true },
    { x: 136, w: 10, top: 173, layer: 0 },
    // Front layer
    { x: 4, w: 13, top: 177, layer: 1 },
    { x: 20, w: 12, top: 172, layer: 1, step: 2 },
    { x: 35, w: 14, top: 175, layer: 1 },
    { x: 53, w: 12, top: 171, layer: 1 },
    { x: 66, w: 15, top: 176, layer: 1, step: 2 },
    { x: 84, w: 11, top: 173, layer: 1 },
    { x: 97, w: 14, top: 170, layer: 1, antenna: true },
    { x: 113, w: 12, top: 175, layer: 1 },
    { x: 127, w: 14, top: 172, layer: 1, step: 2 },
  ];

  // Deterministic pseudo-random for crisp night window lights
  let seed = isDay ? 17 : 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const b of buildings) {
    const fill = b.layer === 0 ? bBack : bMid;
    const h = 200 - b.top;
    // Antenna
    if (b.antenna) {
      px(ctx, b.x + Math.floor(b.w / 2), b.top - 5, bLine, 1, 5);
    }
    // Stepped penthouse roof
    if (b.step) {
      px(ctx, b.x + 2, b.top - b.step, bLine, b.w - 4, b.step);
      px(ctx, b.x + 3, b.top - b.step + 1, fill, b.w - 6, b.step - 1);
    }
    // Body + subtle outline & right-side shade
    px(ctx, b.x, b.top, bLine, b.w, h);
    px(ctx, b.x + 1, b.top + 1, fill, b.w - 2, h - 1);
    px(ctx, b.x + b.w - 2, b.top + 1, bSide, 1, h - 1);

    // Tiny crisp pixel windows
    if (b.layer === 1) {
      for (let wy = b.top + 3; wy < 194; wy += 3) {
        for (let wx = b.x + 2; wx < b.x + b.w - 3; wx += 3) {
          const r = rand();
          if (isDay) {
            px(ctx, wx, wy, r > 0.35 ? winLight : winDim, 1, 2);
          } else {
            if (r > 0.62) px(ctx, wx, wy, winLight, 1, 1);
            else if (r > 0.5) px(ctx, wx, wy, winDim, 1, 1);
            else px(ctx, wx, wy, winOff, 1, 1);
          }
        }
      }
    } else if (!isDay) {
      for (let wy = b.top + 3; wy < 190; wy += 4) {
        for (let wx = b.x + 2; wx < b.x + b.w - 2; wx += 3) {
          if (rand() > 0.78) px(ctx, wx, wy, '#D9C95A', 1, 1);
        }
      }
    }
  }

  // 4. Green bush canopy band right above ground (y = 186..199)
  const bushOutline = isDay ? '#4D9F45' : '#094B3A';
  const bushHi = isDay ? '#8CE062' : '#1E8C68';
  const bushMid = isDay ? '#63C64E' : '#126F53';
  const bushShade = isDay ? '#4EA844' : '#0C5842';

  const bushes: Array<[number, number, number]> = [
    [4, 195, 7], [15, 193, 9], [27, 196, 7], [38, 192, 9],
    [51, 195, 8], [63, 193, 9], [75, 196, 7], [86, 192, 9],
    [99, 195, 8], [111, 193, 9], [123, 196, 7], [134, 193, 9], [144, 196, 7],
  ];
  for (const [bx, by, r] of bushes) {
    fillPixelCircle(ctx, bx, by, r + 0.6, bushOutline);
  }
  for (const [bx, by, r] of bushes) {
    fillPixelCircle(ctx, bx, by, r - 0.3, bushHi);
  }
  for (const [bx, by, r] of bushes) {
    fillPixelCircle(ctx, bx, by + 2, r - 0.3, bushMid);
  }
  px(ctx, 0, 195, bushMid, 144, 5);
  px(ctx, 0, 198, bushShade, 144, 2);

  // Fill below y=200 with sand as fallback (ground sprite draws over it)
  px(ctx, 0, 200, '#DED895', 144, 56);

  return c;
}

// ============================================================================
// GROUND (168x56 native -> loops seamlessly every 12px)
// ============================================================================

function buildGround(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(168, 56);

  // Top dark border
  px(ctx, 0, 0, OUTLINE, 168, 1);
  // Bright grass rim highlight
  px(ctx, 0, 1, '#D7F574', 168, 1);

  // Iconic diagonal green candy-stripes (rows 2..8, period 12px)
  for (let y = 2; y <= 8; y++) {
    for (let x = 0; x < 168; x++) {
      const phase = (x + (y - 2)) % 12;
      px(ctx, x, y, phase < 6 ? '#9CE659' : '#73BF2E');
    }
  }

  // Dark green bottom edge of grass + crisp dark seam
  px(ctx, 0, 9, '#558022', 168, 1);
  px(ctx, 0, 10, OUTLINE, 168, 1);

  // Warm ochre shadow line right beneath grass
  px(ctx, 0, 11, '#D7A74C', 168, 2);
  px(ctx, 0, 13, '#C7963E', 168, 1);

  // Classic flat warm sandy-tan dirt
  px(ctx, 0, 14, '#DED895', 168, 42);

  return c;
}

// ============================================================================
// PIPES (26x160 native, iconic double-stripe shading & 26x12 lip cap)
// ============================================================================

function buildPipe(isTop: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(26, 160);

  // Column colors for 26px cap (left to right)
  const capCols = [
    OUTLINE, // 0
    '#9CE659', // 1
    '#9CE659', // 2
    '#C8F673', // 3 bright specular
    '#9CE659', // 4
    '#9CE659', // 5
    '#73BF2E', // 6
    '#9CE659', // 7 iconic thin second highlight stripe
    '#73BF2E', // 8
    '#73BF2E', // 9
    '#73BF2E', // 10
    '#73BF2E', // 11
    '#73BF2E', // 12
    '#73BF2E', // 13
    '#73BF2E', // 14
    '#73BF2E', // 15
    '#73BF2E', // 16
    '#558022', // 17 iconic thin shadow stripe
    '#73BF2E', // 18
    '#558022', // 19
    '#558022', // 20
    '#558022', // 21
    '#558022', // 22
    '#4A701D', // 23
    '#4A701D', // 24
    OUTLINE, // 25
  ];

  // Column colors for 24px shaft (drawn at x = 1..24)
  const bodyCols = [
    OUTLINE, // 1
    '#9CE659', // 2
    '#C8F673', // 3
    '#9CE659', // 4
    '#9CE659', // 5
    '#73BF2E', // 6
    '#9CE659', // 7
    '#73BF2E', // 8
    '#73BF2E', // 9
    '#73BF2E', // 10
    '#73BF2E', // 11
    '#73BF2E', // 12
    '#73BF2E', // 13
    '#73BF2E', // 14
    '#73BF2E', // 15
    '#558022', // 16
    '#73BF2E', // 17
    '#558022', // 18
    '#558022', // 19
    '#558022', // 20
    '#558022', // 21
    '#4A701D', // 22
    '#4A701D', // 23
    OUTLINE, // 24
  ];

  // Draw bottom-facing pipe first (cap at top y=0..11, shaft y=12..159), then flip if isTop
  const [tmp, tctx] = makeCanvas(26, 160);

  // Shaft
  for (let i = 0; i < 24; i++) {
    px(tctx, 1 + i, 12, bodyCols[i], 1, 148);
  }
  // Cast shadow row directly beneath cap lip
  px(tctx, 2, 12, '#4A701D', 22, 1);

  // Cap (12px tall)
  for (let i = 0; i < 26; i++) {
    px(tctx, i, 1, capCols[i], 1, 10);
  }
  // Cap top & bottom outlines + crisp bevel rim
  px(tctx, 0, 0, OUTLINE, 26, 1);
  px(tctx, 0, 11, OUTLINE, 26, 1);
  px(tctx, 1, 1, '#C8F673', 15, 1);
  px(tctx, 16, 1, '#9CE659', 5, 1);
  px(tctx, 21, 1, '#73BF2E', 4, 1);
  px(tctx, 1, 10, '#558022', 24, 1);
  px(tctx, 1, 10, '#73BF2E', 6, 1);

  if (!isTop) {
    ctx.drawImage(tmp, 0, 0);
  } else {
    ctx.save();
    ctx.translate(0, 160);
    ctx.scale(1, -1);
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
  }
  return c;
}

// ============================================================================
// PIXEL BITMAP FONTS (tiny UI labels + chunky display banners + score digits)
// ============================================================================

// Tiny 3x5 / 4x5 uppercase font for labels (MEDAL, SCORE, BEST, NEW, TAP, OK, etc.)
const TINY_FONT: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['10001', '11011', '10101', '10001', '10001'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['10001', '10001', '10101', '11011', '10001'],
  Y: ['101', '101', '010', '010', '010'],
  ' ': ['00'],
  '.': ['0', '0', '0', '0', '1'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['01', '11', '01', '01', '01'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '001', '001'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
};

function measureTiny(text: string, gap = 1): number {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const g = TINY_FONT[text[i]];
    if (!g) continue;
    w += g[0].length + (i < text.length - 1 ? gap : 0);
  }
  return w;
}

function drawTiny(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  shadowColor?: string,
  gap = 1,
) {
  let cx = x;
  for (const ch of text) {
    const g = TINY_FONT[ch];
    if (!g) continue;
    for (let ry = 0; ry < g.length; ry++) {
      for (let rx = 0; rx < g[ry].length; rx++) {
        if (g[ry][rx] === '1') {
          if (shadowColor) px(ctx, cx + rx, y + ry + 1, shadowColor);
          px(ctx, cx + rx, y + ry, color);
        }
      }
    }
    cx += g[0].length + gap;
  }
}

// Chunky 7-row (with descenders to 9) Flappy Bird display glyphs for banners
const DISPLAY_FONT: Record<string, string[]> = {
  F: [
    '111111',
    '111111',
    '110000',
    '111110',
    '111110',
    '110000',
    '110000',
    '110000',
    '110000',
  ],
  l: [
    '11',
    '11',
    '11',
    '11',
    '11',
    '11',
    '11',
    '11',
    '11',
  ],
  a: [
    '000000',
    '000000',
    '011110',
    '110011',
    '001111',
    '111011',
    '110011',
    '110111',
    '011111',
  ],
  p: [
    '000000',
    '000000',
    '111110',
    '110011',
    '110011',
    '110011',
    '110011',
    '110011',
    '111110',
    '110000',
    '110000',
  ],
  y: [
    '000000',
    '000000',
    '110011',
    '110011',
    '110011',
    '110011',
    '110011',
    '110011',
    '011111',
    '000011',
    '011110',
  ],
  B: [
    '111110',
    '110011',
    '110011',
    '111110',
    '111110',
    '110011',
    '110011',
    '110011',
    '111110',
  ],
  i: [
    '11',
    '00',
    '11',
    '11',
    '11',
    '11',
    '11',
    '11',
    '11',
  ],
  r: [
    '00000',
    '00000',
    '11011',
    '11111',
    '11100',
    '11000',
    '11000',
    '11000',
    '11000',
  ],
  d: [
    '000011',
    '000011',
    '011111',
    '110011',
    '110011',
    '110011',
    '110011',
    '110011',
    '011111',
  ],
  G: [
    '011110',
    '110011',
    '110000',
    '110000',
    '110111',
    '110011',
    '110011',
    '110011',
    '011110',
  ],
  e: [
    '000000',
    '000000',
    '011110',
    '110011',
    '111111',
    '111111',
    '110000',
    '110011',
    '011110',
  ],
  t: [
    '01100',
    '01100',
    '11111',
    '11111',
    '01100',
    '01100',
    '01100',
    '01101',
    '00111',
  ],
  R: [
    '111110',
    '110011',
    '110011',
    '110011',
    '111110',
    '111100',
    '110110',
    '110011',
    '110011',
  ],
  m: [
    '00000000',
    '00000000',
    '11101110',
    '11111111',
    '11011011',
    '11011011',
    '11011011',
    '11011011',
    '11011011',
  ],
  O: [
    '011110',
    '110011',
    '110011',
    '110011',
    '110011',
    '110011',
    '110011',
    '110011',
    '011110',
  ],
  v: [
    '000000',
    '000000',
    '110011',
    '110011',
    '110011',
    '110011',
    '110011',
    '011110',
    '001100',
  ],
  '!': [
    '11',
    '11',
    '11',
    '11',
    '11',
    '11',
    '00',
    '11',
    '11',
  ],
  ' ': ['000'],
};

interface BannerStyle {
  topFill: string;
  bottomFill: string;
  innerRing: string;
  outerRing: string;
  dropShadow: string;
  gap?: number;
}

/** Builds a crisp double-outlined retro pixel banner (like FlappyBird / Get Ready! / Game Over) */
function buildDisplayBanner(text: string, style: BannerStyle): HTMLCanvasElement {
  const gap = style.gap ?? 1;
  const pad = 4;
  let totalW = 0;
  let maxH = 9;
  for (let i = 0; i < text.length; i++) {
    const g = DISPLAY_FONT[text[i]];
    if (!g) continue;
    totalW += g[0].length + (i < text.length - 1 ? gap : 0);
    if (g.length > maxH) maxH = g.length;
  }

  const w = totalW + pad * 2;
  const h = maxH + pad * 2 + 1;

  // Rasterize mask into a 2D boolean grid
  const mask: boolean[][] = Array.from({ length: h }, () => Array(w).fill(false));
  let cx = pad;
  for (const ch of text) {
    const g = DISPLAY_FONT[ch];
    if (!g) continue;
    for (let ry = 0; ry < g.length; ry++) {
      for (let rx = 0; rx < g[ry].length; rx++) {
        if (g[ry][rx] === '1') {
          mask[pad + ry][cx + rx] = true;
        }
      }
    }
    cx += g[0].length + gap;
  }

  const dilate = (src: boolean[][], diag: boolean): boolean[][] => {
    const dst: boolean[][] = Array.from({ length: h }, () => Array(w).fill(false));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!src[y][x]) continue;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!diag && dx !== 0 && dy !== 0) continue;
            const ny = y + dy;
            const nx = x + dx;
            if (ny >= 0 && ny < h && nx >= 0 && nx < w) dst[ny][nx] = true;
          }
        }
      }
    }
    return dst;
  };

  const ring1 = dilate(mask, true);
  const ring2 = dilate(ring1, false);

  const [c, ctx] = makeCanvas(w, h);

  // 1. Bottom drop shadow of outer ring
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w; x++) {
      if (ring2[y][x]) px(ctx, x, y + 1, style.dropShadow);
    }
  }
  // 2. Outer dark ring
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (ring2[y][x]) px(ctx, x, y, style.outerRing);
    }
  }
  // 3. Inner bright ring
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (ring1[y][x]) px(ctx, x, y, style.innerRing);
    }
  }
  // 4. Core letter fill (2-tone crisp pixel gradient)
  const splitY = pad + 5;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y][x]) {
        px(ctx, x, y, y < splitY ? style.topFill : style.bottomFill);
      }
    }
  }

  return c;
}

// ============================================================================
// SCORE DIGITS (Big 12x18 gameplay digits, Med 7x10 scoreboard digits, Small 5x7)
// ============================================================================

const BIG_DIGIT_MASKS: string[][] = [
  // 0
  [
    '01111110',
    '11111111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11111111',
    '01111110',
  ],
  // 1 (narrower like original)
  [
    '001110',
    '111110',
    '111110',
    '001110',
    '001110',
    '001110',
    '001110',
    '001110',
    '001110',
    '001110',
    '001110',
    '001110',
    '001110',
    '001110',
  ],
  // 2
  [
    '01111110',
    '11111111',
    '11100111',
    '00000111',
    '00000111',
    '00001111',
    '01111110',
    '11111000',
    '11100000',
    '11100000',
    '11100000',
    '11100000',
    '11111111',
    '11111111',
  ],
  // 3
  [
    '11111110',
    '11111111',
    '00000111',
    '00000111',
    '00000111',
    '01111110',
    '01111110',
    '00000111',
    '00000111',
    '00000111',
    '00000111',
    '00000111',
    '11111111',
    '11111110',
  ],
  // 4
  [
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11111111',
    '11111111',
    '00000111',
    '00000111',
    '00000111',
    '00000111',
    '00000111',
    '00000111',
  ],
  // 5
  [
    '11111111',
    '11111111',
    '11100000',
    '11100000',
    '11100000',
    '11111110',
    '11111111',
    '00000111',
    '00000111',
    '00000111',
    '00000111',
    '11100111',
    '11111111',
    '01111110',
  ],
  // 6
  [
    '01111110',
    '11111111',
    '11100000',
    '11100000',
    '11100000',
    '11111110',
    '11111111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11111111',
    '01111110',
  ],
  // 7
  [
    '11111111',
    '11111111',
    '11100111',
    '00000111',
    '00000111',
    '00001110',
    '00001110',
    '00011100',
    '00011100',
    '00011100',
    '00011100',
    '00011100',
    '00011100',
    '00011100',
  ],
  // 8
  [
    '01111110',
    '11111111',
    '11100111',
    '11100111',
    '11100111',
    '01111110',
    '01111110',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11111111',
    '01111110',
  ],
  // 9
  [
    '01111110',
    '11111111',
    '11100111',
    '11100111',
    '11100111',
    '11100111',
    '11111111',
    '01111111',
    '00000111',
    '00000111',
    '00000111',
    '00000111',
    '11111111',
    '01111110',
  ],
];

const MED_DIGIT_MASKS: string[][] = [
  ['01110', '11011', '11011', '11011', '11011', '11011', '01110'], // 0
  ['0011', '0111', '0011', '0011', '0011', '0011', '0011'], // 1
  ['01110', '11011', '00011', '01110', '11000', '11000', '11111'], // 2
  ['11110', '00011', '00011', '01110', '00011', '00011', '11110'], // 3
  ['11011', '11011', '11011', '11111', '00011', '00011', '00011'], // 4
  ['11111', '11000', '11110', '00011', '00011', '11011', '01110'], // 5
  ['01110', '11000', '11110', '11011', '11011', '11011', '01110'], // 6
  ['11111', '11011', '00011', '00110', '00110', '00110', '00110'], // 7
  ['01110', '11011', '11011', '01110', '11011', '11011', '01110'], // 8
  ['01110', '11011', '11011', '01111', '00011', '00011', '01110'], // 9
];

function buildOutlinedDigit(
  rows: string[],
  fill: string,
  outline: string,
  shadowDepth: number,
  thickOutline: boolean,
): HTMLCanvasElement {
  const pad = thickOutline ? 2 : 1;
  const gw = rows[0].length;
  const gh = rows.length;
  const w = gw + pad * 2;
  const h = gh + pad * 2 + shadowDepth;
  const [c, ctx] = makeCanvas(w, h);

  const offsets: Array<[number, number]> = [];
  for (let dy = -pad; dy <= pad; dy++) {
    for (let dx = -pad; dx <= pad; dx++) {
      if (thickOutline && Math.abs(dx) === 2 && Math.abs(dy) === 2) continue;
      offsets.push([dx, dy]);
    }
  }

  // Drop shadow + outline
  ctx.fillStyle = outline;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      if (rows[y][x] !== '1') continue;
      for (const [dx, dy] of offsets) {
        ctx.fillRect(pad + x + dx, pad + y + dy, 1, 1);
        for (let s = 1; s <= shadowDepth; s++) {
          ctx.fillRect(pad + x + dx, pad + y + dy + s, 1, 1);
        }
      }
    }
  }

  // Crisp inner white fill (with subtle 1px light-grey lower bevel on big digits)
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      if (rows[y][x] !== '1') continue;
      const isBottomEdge = thickOutline && (y === gh - 1 || rows[y + 1][x] !== '1');
      ctx.fillStyle = isBottomEdge ? '#E6E6E6' : fill;
      ctx.fillRect(pad + x, pad + y, 1, 1);
    }
  }
  return c;
}

// ============================================================================
// TUTORIAL ("TAP" graphic on Get Ready screen, 57x49 native)
// ============================================================================

function buildTutorial(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(57, 49);

  // 1. Small grey ghost bird at top center (17x12 centered -> x=20, y=0)
  const ghostPalette: Record<string, string> = {
    K: '#543847',
    H: '#FFFFFF',
    B: '#E0E0E0',
    S: '#BDBDBD',
    W: '#FFFFFF',
    G: '#D6D6D6',
    O: '#FFFFFF',
    R: '#D0D0D0',
  };
  drawGrid(ctx, BIRD_FRAME_MID, ghostPalette, 20, 0);

  // 2. Small upward pointing arrow (x=26..30, y=15..22)
  const arrow = [
    '..K..',
    '.KWK.',
    'KWWWK',
    'KWWWK',
    '.KWK.',
    '.KWK.',
    '.KWK.',
    '.KKK.',
  ];
  drawGrid(ctx, arrow, { K: OUTLINE, W: '#FFFFFF' }, 26, 14);

  // 3. Classic pointing hand cursor (x=23..33, y=24..40)
  const hand = [
    '...KK......',
    '..KWWK.....',
    '..KWWK.....',
    '..KWWK.....',
    '..KWWKKK...',
    '..KWWKWWKK.',
    'KKKWWKWWKWK',
    'KWWWWWWWWWK',
    'KWWWWWWWWWK',
    '.KWWWWWWWWK',
    '.KWWWWWWWK.',
    '..KWWWWWWK.',
    '..KWWWWWWK.',
    '..KKKKKKKK.',
  ];
  drawGrid(ctx, hand, { K: OUTLINE, W: '#FFFFFF' }, 23, 24);

  // 4. Left & right red "TAP" arrow tags pointing toward the hand
  const drawTapTag = (x: number, y: number, pointRight: boolean) => {
    // 20x11 tag with pointed tip
    const bodyX = pointRight ? x : x + 4;
    // Outline box
    px(ctx, bodyX, y, OUTLINE, 16, 11);
    // Arrow tip
    if (pointRight) {
      for (let i = 0; i < 4; i++) {
        px(ctx, bodyX + 16 + i, y + 1 + i, OUTLINE, 1, 9 - i * 2);
      }
      px(ctx, bodyX + 1, y + 1, '#FA4E2A', 15, 9);
      for (let i = 0; i < 3; i++) {
        px(ctx, bodyX + 16 + i, y + 2 + i, '#FA4E2A', 1, 7 - i * 2);
      }
      // Subtle top highlight & bottom shade
      px(ctx, bodyX + 1, y + 1, '#FF7D5C', 14, 1);
      px(ctx, bodyX + 1, y + 9, '#C93419', 14, 1);
    } else {
      for (let i = 0; i < 4; i++) {
        px(ctx, bodyX - 1 - i, y + 1 + i, OUTLINE, 1, 9 - i * 2);
      }
      px(ctx, bodyX, y + 1, '#FA4E2A', 15, 9);
      for (let i = 0; i < 3; i++) {
        px(ctx, bodyX - 1 - i, y + 2 + i, '#FA4E2A', 1, 7 - i * 2);
      }
      px(ctx, bodyX + 1, y + 1, '#FF7D5C', 14, 1);
      px(ctx, bodyX + 1, y + 9, '#C93419', 14, 1);
    }
    const tw = measureTiny('TAP');
    drawTiny(ctx, 'TAP', bodyX + Math.floor((16 - tw) / 2), y + 3, '#FFFFFF');
  };

  drawTapTag(0, 27, true);
  drawTapTag(37, 27, false);

  return c;
}

// ============================================================================
// SCOREBOARD PANEL (113x57 native) & LEADERBOARD PANEL (113x96 native)
// ============================================================================

function drawSandPanel(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Drop shadow
  px(ctx, 1, 2, '#3D2833', w - 2, h - 2);
  // Outer dark plum outline (rounded 1px corners)
  px(ctx, 1, 0, OUTLINE, w - 2, h - 1);
  px(ctx, 0, 1, OUTLINE, w, h - 3);
  // Main warm sandy tan fill
  px(ctx, 2, 2, '#DED895', w - 4, h - 5);
  // Inner crisp cream top/left bevel
  px(ctx, 1, 1, '#F3F0C8', w - 2, 1);
  px(ctx, 1, 1, '#F3F0C8', 1, h - 3);
  // Inner warm ochre bottom/right bevel
  px(ctx, 2, h - 3, '#C4B26C', w - 3, 1);
  px(ctx, w - 2, 2, '#C4B26C', 1, h - 4);
  // Decorative 1px dark inner groove
  px(ctx, 3, 3, '#CBB974', w - 6, 1);
  px(ctx, 3, h - 5, '#EAE4AC', w - 6, 1);
  px(ctx, 3, 3, '#CBB974', 1, h - 7);
  px(ctx, w - 4, 3, '#EAE4AC', 1, h - 7);
}

function buildScoreboard(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(113, 58);
  drawSandPanel(ctx, 113, 58);

  // Labels in classic orange with subtle cream highlight shadow
  drawTiny(ctx, 'MEDAL', 13, 8, '#E88224', '#F6F1C8');
  drawTiny(ctx, 'SCORE', 101 - measureTiny('SCORE'), 8, '#E88224', '#F6F1C8');
  drawTiny(ctx, 'BEST', 101 - measureTiny('BEST'), 29, '#E88224', '#F6F1C8');

  // Recessed circular medal socket centered at (24, 31), radius 11 (22x22)
  fillPixelCircle(ctx, 24, 31, 11, '#B4A260');
  fillPixelCircle(ctx, 24, 32, 10, '#CBB974');
  fillPixelCircle(ctx, 24, 31, 9.5, '#C1AF6A');

  return c;
}

function buildLeaderboard(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(113, 98);
  drawSandPanel(ctx, 113, 98);

  const title = 'TOP SCORES';
  drawTiny(ctx, title, Math.floor((113 - measureTiny(title)) / 2), 9, '#E88224', '#F6F1C8');
  px(ctx, 10, 17, '#C4B26C', 93, 1);
  px(ctx, 10, 18, '#F3F0C8', 93, 1);

  // 5 subtle row separators
  for (let i = 0; i < 5; i++) {
    const ry = 23 + i * 13;
    drawTiny(ctx, `${i + 1}.`, 12, ry + 2, '#9A8546', '#F3F0C8');
    if (i < 4) {
      px(ctx, 12, ry + 11, '#CFC07D', 89, 1);
    }
  }

  return c;
}

// ============================================================================
// MEDALS (22x22 native) & SPARKLES (5x5 native)
// ============================================================================

const MEDAL_PALETTES: Record<
  MedalType,
  { rim: string; hi: string; mid: string; shade: string; deep: string }
> = {
  bronze: { rim: '#8C4E1F', hi: '#F6C68E', mid: '#D98C45', shade: '#B66B2B', deep: '#7A3F16' },
  silver: { rim: '#6E7882', hi: '#FFFFFF', mid: '#C8D0D6', shade: '#9AA4AC', deep: '#5A636C' },
  gold: { rim: '#9C6B0D', hi: '#FFF69E', mid: '#F7C938', shade: '#D49A1A', deep: '#825708' },
  platinum: { rim: '#7C90A0', hi: '#FFFFFF', mid: '#E4EFF5', shade: '#B8CBD8', deep: '#647888' },
};

function buildMedal(type: MedalType): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(22, 22);
  const p = MEDAL_PALETTES[type];
  const cx = 10.5;
  const cy = 10.5;

  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 22; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 10.6) continue;
      if (d > 9.4) {
        px(ctx, x, y, OUTLINE);
      } else if (d > 8.2) {
        px(ctx, x, y, dx + dy < -2 ? p.hi : dx + dy > 3 ? p.deep : p.rim);
      } else if (d > 6.8) {
        px(ctx, x, y, dx + dy < 0 ? p.shade : p.hi);
      } else {
        // Inner embossed coin face
        const light = dx * 0.7 + dy * 0.7;
        if (light < -2.6) px(ctx, x, y, p.hi);
        else if (light > 2.4) px(ctx, x, y, p.shade);
        else px(ctx, x, y, p.mid);
      }
    }
  }

  // Subtle embossed inner chevron/bird-wing glint in center
  const star = [
    '..H..',
    '..H..',
    'HHHHH',
    '.HHH.',
    'H...H',
  ];
  drawGrid(ctx, star, { H: p.shade }, 9, 9);
  drawGrid(ctx, star, { H: p.hi }, 8, 8);

  return c;
}

function buildSparkles(): [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement] {
  const frames = [
    ['.....', '.....', '..W..', '.....', '.....'],
    ['.....', '..W..', '.WWW.', '..W..', '.....'],
    ['..W..', '..W..', 'WWWWW', '..W..', '..W..'],
  ];
  return frames.map((rows) => {
    const [c, ctx] = makeCanvas(5, 5);
    drawGrid(ctx, rows, { W: '#FFFFFF' });
    return c;
  }) as [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
}

// ============================================================================
// BADGES & BUTTONS
// ============================================================================

function buildNewBadge(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 7);
  px(ctx, 0, 0, '#FA4E2A', 16, 7);
  px(ctx, 0, 0, '#FF8060', 16, 1);
  px(ctx, 0, 6, '#C23117', 16, 1);
  drawTiny(ctx, 'NEW', 1, 1, '#FFFFFF');
  return c;
}

function drawWhiteButton(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Classic Flappy Bird chunky white 3D pixel button with warm orange-brown bottom lip
  // Outer dark outline
  px(ctx, 1, 0, OUTLINE, w - 2, h);
  px(ctx, 0, 1, OUTLINE, w, h - 2);
  // Bottom 3D lip shadow
  px(ctx, 1, h - 4, '#D98A36', w - 2, 3);
  px(ctx, 1, h - 2, '#B06520', w - 2, 1);
  // Main crisp white face
  px(ctx, 1, 1, '#FFFFFF', w - 2, h - 5);
  // Subtle inner edge bevel
  px(ctx, 1, h - 5, '#E2DFD0', w - 2, 1);
  px(ctx, w - 2, 1, '#ECE9DC', 1, h - 5);
}

function buildPlayButton(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(52, 29);
  drawWhiteButton(ctx, 52, 29);

  // Bright green right-pointing play triangle centered in face
  const tx = 20;
  const ty = 6;
  for (let row = 0; row < 13; row++) {
    const half = 6;
    const dist = Math.abs(row - half);
    const len = (half - dist) * 2 + 1;
    // Slight shadow & highlight
    px(ctx, tx, ty + row, '#558022', len + 1, 1);
    px(ctx, tx, ty + row, row < half ? '#73BF2E' : '#63AB25', len, 1);
    if (row < half && len > 1) {
      px(ctx, tx, ty + row, '#9CE659', 2, 1);
    }
  }
  return c;
}

function buildScoreButton(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(52, 29);
  drawWhiteButton(ctx, 52, 29);

  // Iconic orange 3-bar podium/leaderboard icon
  const bars: Array<[number, number, number]> = [
    [16, 11, 7], // left (2nd)
    [23, 6, 12], // center (1st)
    [30, 13, 5], // right (3rd)
  ];
  for (const [bx, by, bh] of bars) {
    px(ctx, bx, by, OUTLINE, 6, bh + 1);
    px(ctx, bx + 1, by + 1, '#FCA048', 4, bh - 1);
    px(ctx, bx + 1, by + 1, '#FFC778', 1, bh - 1);
    px(ctx, bx + 4, by + 1, '#E06C16', 1, bh - 1);
  }
  return c;
}

function buildOkButton(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(40, 14);
  // Crisp orange-accented OK button matching original Flappy Bird
  px(ctx, 1, 0, OUTLINE, 38, 14);
  px(ctx, 0, 1, OUTLINE, 40, 12);
  px(ctx, 1, 1, '#FFFFFF', 38, 10);
  px(ctx, 1, 11, '#D98A36', 38, 2);
  px(ctx, 2, 2, '#E86A17', 36, 8);
  px(ctx, 2, 2, '#FCA048', 36, 2);
  const tw = measureTiny('OK');
  drawTiny(ctx, 'OK', Math.floor((40 - tw) / 2), 3, '#FFFFFF', '#9E3E08');
  return c;
}

function buildTinyButton(kind: 'pause' | 'resume' | 'soundOn' | 'soundOff'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(13, 14);
  // Crisp mini pixel button matching original Flappy Bird pause button
  px(ctx, 1, 0, OUTLINE, 11, 14);
  px(ctx, 0, 1, OUTLINE, 13, 12);
  px(ctx, 1, 1, '#FFFFFF', 11, 10);
  px(ctx, 1, 11, '#C8C2AA', 11, 2);
  px(ctx, 2, 2, '#F4F1E4', 9, 8);

  if (kind === 'pause') {
    px(ctx, 4, 3, '#E86A17', 2, 6);
    px(ctx, 7, 3, '#E86A17', 2, 6);
  } else if (kind === 'resume') {
    px(ctx, 4, 3, '#73BF2E', 1, 6);
    px(ctx, 5, 4, '#73BF2E', 1, 4);
    px(ctx, 6, 4, '#73BF2E', 1, 4);
    px(ctx, 7, 5, '#73BF2E', 1, 2);
    px(ctx, 8, 5, '#73BF2E', 1, 2);
  } else if (kind === 'soundOn') {
    // Tiny speaker + waves
    px(ctx, 3, 5, OUTLINE, 2, 2);
    px(ctx, 5, 4, OUTLINE, 1, 4);
    px(ctx, 6, 3, OUTLINE, 1, 6);
    px(ctx, 8, 5, '#73BF2E', 1, 2);
    px(ctx, 9, 4, '#73BF2E', 1, 1);
    px(ctx, 9, 7, '#73BF2E', 1, 1);
    px(ctx, 10, 5, '#73BF2E', 1, 2);
  } else {
    // Tiny speaker + red X
    px(ctx, 3, 5, '#8A8478', 2, 2);
    px(ctx, 5, 4, '#8A8478', 1, 4);
    px(ctx, 6, 3, '#8A8478', 1, 6);
    px(ctx, 8, 4, '#E84525', 1, 1);
    px(ctx, 10, 4, '#E84525', 1, 1);
    px(ctx, 9, 5, '#E84525', 1, 2);
    px(ctx, 8, 7, '#E84525', 1, 1);
    px(ctx, 10, 7, '#E84525', 1, 1);
  }
  return c;
}

function buildEmptyDash(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(6, 3);
  px(ctx, 0, 0, OUTLINE, 6, 3);
  px(ctx, 1, 1, '#FFFFFF', 4, 1);
  return c;
}

// ============================================================================
// BUILD FULL ATLAS
// ============================================================================

export function buildSpriteAtlas(): SpriteAtlas {
  const birds: SpriteAtlas['birds'] = {
    yellow: [
      buildBirdFrame(BIRD_FRAME_UP, 'yellow'),
      buildBirdFrame(BIRD_FRAME_MID, 'yellow'),
      buildBirdFrame(BIRD_FRAME_DOWN, 'yellow'),
    ],
    blue: [
      buildBirdFrame(BIRD_FRAME_UP, 'blue'),
      buildBirdFrame(BIRD_FRAME_MID, 'blue'),
      buildBirdFrame(BIRD_FRAME_DOWN, 'blue'),
    ],
    red: [
      buildBirdFrame(BIRD_FRAME_UP, 'red'),
      buildBirdFrame(BIRD_FRAME_MID, 'red'),
      buildBirdFrame(BIRD_FRAME_DOWN, 'red'),
    ],
  };

  return {
    bgDay: buildBackground('day'),
    bgNight: buildBackground('night'),
    ground: buildGround(),
    birds,
    pipeTop: buildPipe(true),
    pipeBottom: buildPipe(false),
    title: buildDisplayBanner('FlappyBird', {
      topFill: '#FFFFFF',
      bottomFill: '#FFF4C8',
      innerRing: '#FCA048',
      outerRing: OUTLINE,
      dropShadow: OUTLINE,
      gap: 1,
    }),
    getReady: buildDisplayBanner('Get Ready!', {
      topFill: '#9CE659',
      bottomFill: '#73BF2E',
      innerRing: '#FFFFFF',
      outerRing: OUTLINE,
      dropShadow: OUTLINE,
      gap: 1,
    }),
    gameOver: buildDisplayBanner('Game Over', {
      topFill: '#FCA048',
      bottomFill: '#E86A17',
      innerRing: '#FFFFFF',
      outerRing: OUTLINE,
      dropShadow: OUTLINE,
      gap: 1,
    }),
    tutorial: buildTutorial(),
    scoreboard: buildScoreboard(),
    leaderboard: buildLeaderboard(),
    medals: {
      bronze: buildMedal('bronze'),
      silver: buildMedal('silver'),
      gold: buildMedal('gold'),
      platinum: buildMedal('platinum'),
    },
    sparkles: buildSparkles(),
    newBadge: buildNewBadge(),
    btnPlay: buildPlayButton(),
    btnScore: buildScoreButton(),
    btnOk: buildOkButton(),
    btnPause: buildTinyButton('pause'),
    btnResume: buildTinyButton('resume'),
    btnSoundOn: buildTinyButton('soundOn'),
    btnSoundOff: buildTinyButton('soundOff'),
    digitsBig: BIG_DIGIT_MASKS.map((m) => buildOutlinedDigit(m, '#FFFFFF', OUTLINE, 2, true)),
    digitsMed: MED_DIGIT_MASKS.map((m) => buildOutlinedDigit(m, '#FFFFFF', OUTLINE, 1, false)),
    digitsSmall: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) =>
      buildOutlinedDigit(TINY_FONT[d], '#FFFFFF', OUTLINE, 1, false),
    ),
    emptyDash: buildEmptyDash(),
  };
}
