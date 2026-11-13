import { getChalkInstance } from './palettes.js';

const chalk = getChalkInstance();

export type RGB = [number, number, number];
export type PixelGrid = (RGB | null)[][];

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * clamped),
    Math.round(a[1] + (b[1] - a[1]) * clamped),
    Math.round(a[2] + (b[2] - a[2]) * clamped),
  ];
}

/**
 * Renders a 2D RGB grid at 2x vertical pixel resolution using UTF-8 half-blocks (▀ / ▄).
 * Null pixels remain transparent to the terminal background.
 */
export function renderPixelGrid(grid: PixelGrid): string[] {
  const rows: string[] = [];
  for (let y = 0; y < grid.length; y += 2) {
    const topRow = grid[y] ?? [];
    const botRow = grid[y + 1] ?? [];
    const width = Math.max(topRow.length, botRow.length);
    let line = '';

    for (let x = 0; x < width; x++) {
      const top = topRow[x] ?? null;
      const bot = botRow[x] ?? null;

      if (top && bot) {
        if (top[0] === bot[0] && top[1] === bot[1] && top[2] === bot[2]) {
          line += chalk.rgb(top[0], top[1], top[2])('█');
        } else {
          line += chalk.rgb(top[0], top[1], top[2]).bgRgb(bot[0], bot[1], bot[2])('▀');
        }
      } else if (top && !bot) {
        line += chalk.rgb(top[0], top[1], top[2])('▀');
      } else if (!top && bot) {
        line += chalk.rgb(bot[0], bot[1], bot[2])('▄');
      } else {
        line += ' ';
      }
    }
    rows.push(line);
  }
  return rows;
}

function parseSprite(lines: string[], palette: Record<string, RGB | null>): PixelGrid {
  return lines.map((row) => [...row].map((ch) => palette[ch] ?? null));
}

/**
 * Wraps text in a terminal OSC 8 clickable hyperlink sequence.
 */
export function osc8Link(label: string, url?: string): string {
  if (!url) return label;
  return `\x1b]8;;${url}\x07${label}\x1b]8;;\x07`;
}

interface SpriteThemeColors {
  primary: RGB;
  primaryDark: RGB;
  highlight: RGB;
  frosting: RGB;
  frostingLight: RGB;
  spongeAlt: RGB;
  candleA: RGB;
  candleB: RGB;
  accent: RGB;
  accentDark: RGB;
  sprinkleA: RGB;
  sprinkleB: RGB;
}

const SPRITE_THEMES: Record<string, SpriteThemeColors> = {
  celebration: {
    primary: [255, 143, 171],
    primaryDark: [230, 105, 140],
    highlight: [255, 194, 209],
    frosting: [255, 175, 204],
    frostingLight: [255, 240, 245],
    spongeAlt: [255, 229, 180],
    candleA: [142, 202, 230],
    candleB: [205, 180, 219],
    accent: [255, 209, 102],
    accentDark: [224, 159, 62],
    sprinkleA: [142, 202, 230],
    sprinkleB: [205, 180, 219],
  },
  aurora: {
    primary: [114, 239, 221],
    primaryDark: [72, 191, 227],
    highlight: [190, 250, 240],
    frosting: [184, 192, 255],
    frostingLight: [238, 240, 255],
    spongeAlt: [222, 247, 244],
    candleA: [255, 214, 255],
    candleB: [184, 192, 255],
    accent: [255, 214, 255],
    accentDark: [189, 147, 249],
    sprinkleA: [255, 214, 255],
    sprinkleB: [128, 255, 219],
  },
  cyberpunk: {
    primary: [0, 245, 212],
    primaryDark: [0, 187, 249],
    highlight: [158, 255, 242],
    frosting: [241, 91, 181],
    frostingLight: [255, 190, 230],
    spongeAlt: [155, 93, 229],
    candleA: [254, 228, 64],
    candleB: [0, 245, 212],
    accent: [254, 228, 64],
    accentDark: [245, 183, 0],
    sprinkleA: [254, 228, 64],
    sprinkleB: [155, 93, 229],
  },
  amber: {
    primary: [251, 133, 0],
    primaryDark: [204, 96, 0],
    highlight: [255, 198, 120],
    frosting: [255, 209, 102],
    frostingLight: [255, 244, 214],
    spongeAlt: [255, 225, 168],
    candleA: [255, 244, 214],
    candleB: [255, 183, 3],
    accent: [255, 183, 3],
    accentDark: [200, 130, 0],
    sprinkleA: [255, 255, 255],
    sprinkleB: [255, 143, 70],
  },
  matrix: {
    primary: [56, 239, 125],
    primaryDark: [17, 153, 142],
    highlight: [168, 255, 120],
    frosting: [168, 255, 120],
    frostingLight: [224, 255, 220],
    spongeAlt: [110, 231, 183],
    candleA: [255, 209, 102],
    candleB: [168, 255, 120],
    accent: [255, 209, 102],
    accentDark: [16, 185, 129],
    sprinkleA: [255, 209, 102],
    sprinkleB: [224, 255, 220],
  },
};

function getSpriteTheme(theme?: string): SpriteThemeColors {
  return SPRITE_THEMES[(theme || 'celebration').toLowerCase()] ?? SPRITE_THEMES.celebration;
}

/**
 * Shaded 24-bit pixel-art Gift Box sprite (adapts dynamically to active theme).
 */
export function getGiftBoxFrame(tick: number, opening = false, theme = 'celebration'): string[] {
  const st = getSpriteTheme(theme);
  const palette: Record<string, RGB | null> = {
    '.': null,
    p: st.primary,
    P: st.primaryDark,
    h: st.highlight,
    g: st.accent,
    G: st.accentDark,
    w: st.frostingLight,
    s: tick % 2 === 0 ? st.candleA : st.accent,
  };

  const lid = opening
    ? [
        '....s....w..w....s....',
        '...gggg..gwwg..gggg...',
        '..hhhhhhhhgGghhhhhhhh.',
        '..ppppppppgGgpppppppp.',
        '......................',
      ]
    : [
        '.......w......w.......',
        '.....gggg....gggg.....',
        '....gwwwwg..gwwwwg....',
        '..hhhhhhhhgGghhhhhhhh.',
        '..ppppppppgGgpppppppp.',
      ];

  const base = [
    '...PPPPPPPgGgPPPPPPP..',
    '...pppppppgGgppppppp..',
    '...pppppppgGgppppppp..',
    '...ggggggggGgggggggg..',
    '...pppppppgGgppppppp..',
    '...pppppppgGgppppppp..',
    '...PPPPPPPgGgPPPPPPP..',
  ];

  const gap = opening ? ['......................'] : [];
  return renderPixelGrid(parseSprite([...lid, ...gap, ...base], palette));
}

/**
 * Shaded 3-tier pixel-art Birthday Cake with theme-reactive frosting, per-candle flicker & smoke.
 */
export function getPixelCakeFrame(
  tick: number,
  blownOut: boolean,
  theme = 'celebration',
  candlesLit: [boolean, boolean, boolean] = [true, true, true]
): string[] {
  const st = getSpriteTheme(theme);
  const flameCore: RGB = tick % 2 === 0 ? [255, 248, 190] : [255, 224, 130];
  const flameOuter: RGB = tick % 3 === 0 ? [255, 159, 28] : st.primary;
  const smokeColor: RGB = tick % 2 === 0 ? [180, 190, 210] : [135, 145, 165];

  const palette: Record<string, RGB | null> = {
    '.': null,
    f: blownOut ? null : flameOuter,
    F: blownOut ? null : flameCore,
    m: smokeColor,
    c: st.candleA,
    C: st.candleB,
    i: st.frostingLight,
    I: st.frosting,
    p: st.primary,
    P: st.primaryDark,
    y: st.spongeAlt,
    s: st.sprinkleA,
    v: st.sprinkleB,
    g: st.accent,
    G: st.accentDark,
  };

  const fA = tick % 3 === 0 ? 'f' : '.';
  const fB = tick % 3 === 1 ? 'f' : '.';
  const smokeShift = tick % 2 === 0;
  const topSym = (lit: boolean, fl: string) =>
    blownOut || !lit ? (smokeShift ? 'm' : '.') : fl;
  const midSym = (lit: boolean) =>
    blownOut || !lit ? (smokeShift ? '.' : 'm') : 'F';
  const botSym = (lit: boolean) => (blownOut || !lit ? '.' : 'f');

  const lines = [
    `.....${topSym(candlesLit[0], fA)}....${topSym(candlesLit[1], fB)}....${topSym(candlesLit[2], fA)}......`,
    `.....${midSym(candlesLit[0])}....${midSym(candlesLit[1])}....${midSym(candlesLit[2])}......`,
    `.....${botSym(candlesLit[0])}....${botSym(candlesLit[1])}....${botSym(candlesLit[2])}......`,
    '.....c....C....c......',
    '.....c....C....c......',
    '...iiiiiiiiiiiiiiii...',
    '...iIsiiiiviisiiiIi...',
    '...IIIIIIIIIIIIIIII...',
    '..pppppppppppppppppp..',
    '..PPPPPPPPPPPPPPPPPP..',
    '.iiiiiiiiiiiiiiiiiiii.',
    '.IiiIisiiIigiiIiviiII.',
    '.IIIIIIIIIIIIIIIIIIII.',
    '.yyyyyyyyyyyyyyyyyyyy.',
    '.pppppppppppppppppppp.',
    '.PPPPPPPPPPPPPPPPPPPP.',
    'gggggggggggggggggggggg',
    '..GGGGGGGGGGGGGGGGGG..',
  ];

  return renderPixelGrid(parseSprite(lines, palette));
}

/**
 * 2x4 sub-pixel Unicode Braille canvas with per-cell RGB color.
 */
export class BrailleCanvas {
  readonly charWidth: number;
  readonly charHeight: number;
  readonly pixelWidth: number;
  readonly pixelHeight: number;
  private dots: Uint8Array;
  private colors: (RGB | null)[];

  constructor(charWidth: number, charHeight: number) {
    this.charWidth = Math.max(4, charWidth);
    this.charHeight = Math.max(2, charHeight);
    this.pixelWidth = this.charWidth * 2;
    this.pixelHeight = this.charHeight * 4;
    this.dots = new Uint8Array(this.charWidth * this.charHeight);
    this.colors = new Array(this.charWidth * this.charHeight).fill(null);
  }

  clear(): void {
    this.dots.fill(0);
    this.colors.fill(null);
  }

  setPixel(px: number, py: number, color: RGB): void {
    const x = Math.round(px);
    const y = Math.round(py);
    if (x < 0 || x >= this.pixelWidth || y < 0 || y >= this.pixelHeight) return;

    const cx = x >> 1;
    const cy = y >> 2;
    const dx = x & 1;
    const dy = y & 3;

    // Braille dot bit mapping
    const bitMap = [
      [0x01, 0x08],
      [0x02, 0x10],
      [0x04, 0x20],
      [0x40, 0x80],
    ];

    const idx = cy * this.charWidth + cx;
    this.dots[idx] |= bitMap[dy][dx];
    this.colors[idx] = color;
  }

  render(): string[] {
    const lines: string[] = [];
    for (let cy = 0; cy < this.charHeight; cy++) {
      let line = '';
      for (let cx = 0; cx < this.charWidth; cx++) {
        const idx = cy * this.charWidth + cx;
        const mask = this.dots[idx];
        const col = this.colors[idx];
        if (mask === 0 || !col) {
          line += ' ';
        } else {
          const ch = String.fromCharCode(0x2800 + mask);
          line += chalk.rgb(col[0], col[1], col[2])(ch);
        }
      }
      lines.push(line);
    }
    return lines;
  }
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: RGB;
  kind: 'spark' | 'confetti';
}

const FIREWORK_PALETTE: RGB[] = [
  [255, 143, 171], // Sakura Pink
  [205, 180, 219], // Lavender
  [142, 202, 230], // Sky Blue
  [255, 209, 102], // Gold
  [114, 239, 221], // Mint
  [255, 175, 204], // Rose
];

export class FireworksEngine {
  private particles: Particle[] = [];
  readonly canvas: BrailleCanvas;

  constructor(charWidth: number, charHeight: number) {
    this.canvas = new BrailleCanvas(charWidth, charHeight);
  }

  launchBurst(cx?: number, cy?: number, count = 34, themeColors?: RGB[]): void {
    const x0 = cx ?? (0.2 + Math.random() * 0.6) * this.canvas.pixelWidth;
    const y0 = cy ?? (0.2 + Math.random() * 0.45) * this.canvas.pixelHeight;
    const sourcePalette = themeColors && themeColors.length > 0 ? themeColors : FIREWORK_PALETTE;
    const baseColor = sourcePalette[Math.floor(Math.random() * sourcePalette.length)];
    const altColor = sourcePalette[Math.floor(Math.random() * sourcePalette.length)];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 0.6 + Math.random() * 1.9;
      this.particles.push({
        x: x0,
        y: y0,
        vx: Math.cos(angle) * speed * 1.4,
        vy: Math.sin(angle) * speed * 0.9,
        life: 0,
        maxLife: 16 + Math.floor(Math.random() * 14),
        color: i % 2 === 0 ? baseColor : altColor,
        kind: i % 3 === 0 ? 'confetti' : 'spark',
      });
    }
  }

  step(): string[] {
    this.canvas.clear();
    const next: Particle[] = [];

    for (const p of this.particles) {
      p.life += 1;
      if (p.life >= p.maxLife) continue;

      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.94;
      p.vy = p.vy * 0.95 + (p.kind === 'confetti' ? 0.06 : 0.08);

      const fade = 1 - p.life / p.maxLife;
      const col = lerpRgb([40, 28, 52], p.color, fade);
      this.canvas.setPixel(p.x, p.y, col);
      next.push(p);
    }

    this.particles = next;
    return this.canvas.render();
  }
}

/**
 * Time-animated smooth RGB gradient shimmer across multi-line block banners.
 */
export function shimmerGradientBlock(block: string, tick: number, stops: RGB[]): string {
  const lines = block.split('\n');
  return lines
    .map((line, rowIdx) => {
      const chars = [...line];
      const denom = Math.max(1, chars.length - 1);
      return chars
        .map((ch, colIdx) => {
          if (ch === ' ') return ch;
          const phase = ((colIdx / denom) + rowIdx * 0.08 + tick * 0.035) % 1;
          const scaled = phase * stops.length;
          const i = Math.floor(scaled) % stops.length;
          const j = (i + 1) % stops.length;
          const frac = scaled - Math.floor(scaled);
          const [r, g, b] = lerpRgb(stops[i], stops[j], frac);
          return chalk.rgb(r, g, b).bold(ch);
        })
        .join('');
    })
    .join('\n');
}

// 6-pixel-tall sleek geometric half-block font (renders as 3 terminal rows)
const SLEEK_FONT: Record<string, string[]> = {
  A: ['.██.', '█..█', '████', '█..█', '█..█', '....'],
  B: ['███.', '█..█', '███.', '█..█', '███.', '....'],
  C: ['.███', '█...', '█...', '█...', '.███', '....'],
  D: ['███.', '█..█', '█..█', '█..█', '███.', '....'],
  E: ['████', '█...', '███.', '█...', '████', '....'],
  F: ['████', '█...', '███.', '█...', '█...', '....'],
  G: ['.███', '█...', '█.██', '█..█', '.███', '....'],
  H: ['█..█', '█..█', '████', '█..█', '█..█', '....'],
  I: ['███', '.█.', '.█.', '.█.', '███', '...'],
  J: ['..██', '...█', '...█', '█..█', '.██.', '....'],
  K: ['█..█', '█.█.', '██..', '█.█.', '█..█', '....'],
  L: ['█...', '█...', '█...', '█...', '████', '....'],
  M: ['█...█', '██.██', '█.█.█', '█...█', '█...█', '.....'],
  N: ['█..█', '██.█', '█.██', '█..█', '█..█', '....'],
  O: ['.██.', '█..█', '█..█', '█..█', '.██.', '....'],
  P: ['███.', '█..█', '███.', '█...', '█...', '....'],
  Q: ['.██.', '█..█', '█..█', '█.██', '.███', '....'],
  R: ['███.', '█..█', '███.', '█.█.', '█..█', '....'],
  S: ['.███', '█...', '.██.', '...█', '███.', '....'],
  T: ['█████', '..█..', '..█..', '..█..', '..█..', '.....'],
  U: ['█..█', '█..█', '█..█', '█..█', '.██.', '....'],
  V: ['█...█', '█...█', '.█.█.', '.█.█.', '..█..', '.....'],
  W: ['█...█', '█...█', '█.█.█', '██.██', '█...█', '.....'],
  X: ['█..█', '.██.', '.██.', '█..█', '█..█', '....'],
  Y: ['█...█', '.█.█.', '..█..', '..█..', '..█..', '.....'],
  Z: ['████', '..█.', '.█..', '█...', '████', '....'],
  '0': ['.██.', '█..█', '█..█', '█..█', '.██.', '....'],
  '1': ['.█.', '██.', '.█.', '.█.', '███', '...'],
  '2': ['███.', '...█', '.██.', '█...', '████', '....'],
  '3': ['███.', '...█', '.██.', '...█', '███.', '....'],
  '4': ['█..█', '█..█', '████', '...█', '...█', '....'],
  '5': ['████', '█...', '███.', '...█', '███.', '....'],
  '6': ['.███', '█...', '███.', '█..█', '.██.', '....'],
  '7': ['████', '...█', '..█.', '.█..', '.█..', '....'],
  '8': ['.██.', '█..█', '.██.', '█..█', '.██.', '....'],
  '9': ['.██.', '█..█', '.███', '...█', '.██.', '....'],
  '!': ['█', '█', '█', '.', '█', '.'],
  '-': ['...', '...', '███', '...', '...', '...'],
  ' ': ['..', '..', '..', '..', '..', '..'],
};

/**
 * Renders text as a compact, 3-row truecolor half-block pixel banner with animated gradient shimmer.
 * Wraps cleanly into multiple centered rows if wider than maxCols.
 */
export function renderSleekPixelBanner(
  text: string,
  tick: number,
  stops: RGB[],
  maxCols = 92
): string[] {
  const words = text.trim().toUpperCase().split(/\s+/);
  const measureWord = (w: string) =>
    [...w].reduce((acc, ch) => acc + ((SLEEK_FONT[ch]?.[0].length ?? 2) + 1), 0);

  const linesOfWords: string[] = [];
  let cur = '';
  let curW = 0;
  for (const word of words) {
    const ww = measureWord(word);
    const spaceW = cur ? 3 : 0;
    if (cur && curW + spaceW + ww > maxCols) {
      linesOfWords.push(cur);
      cur = word;
      curW = ww;
    } else {
      cur = cur ? `${cur} ${word}` : word;
      curW += spaceW + ww;
    }
  }
  if (cur) linesOfWords.push(cur);

  const outputLines: string[] = [];

  for (const rowText of linesOfWords) {
    const pixelRows: string[] = ['', '', '', '', '', ''];
    for (let idx = 0; idx < rowText.length; idx++) {
      const ch = rowText[idx];
      const glyph = SLEEK_FONT[ch] ?? SLEEK_FONT[' '];
      const gap = idx < rowText.length - 1 ? '.' : '';
      for (let r = 0; r < 6; r++) {
        pixelRows[r] += glyph[r] + gap;
      }
    }

    const totalCols = pixelRows[0].length;
    const grid: PixelGrid = pixelRows.map((pRow, py) =>
      [...pRow].map((cell, px) => {
        if (cell !== '█') return null;
        const phase = ((px / Math.max(1, totalCols - 1)) + py * 0.04 + tick * 0.035) % 1;
        const scaled = phase * stops.length;
        const i = Math.floor(scaled) % stops.length;
        const j = (i + 1) % stops.length;
        const frac = scaled - Math.floor(scaled);
        return lerpRgb(stops[i], stops[j], frac);
      })
    );

    outputLines.push(...renderPixelGrid(grid));
  }

  return outputLines;
}

const EQ_BARS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];

/**
 * Renders an animated pastel spectrum equalizer bar driven by real pitch & beat pulse.
 */
export function renderEqualizerBar(
  tick: number,
  width: number,
  active: boolean,
  stops: RGB[],
  pitchNorm = 0.6,
  beatPulse = 0.8
): string {
  const out: string[] = [];
  for (let i = 0; i < width; i++) {
    if (!active) {
      out.push(chalk.rgb(stops[0][0], stops[0][1], stops[0][2]).dim('▁'));
      continue;
    }
    const pos = i / Math.max(1, width - 1);
    const bellShape = 1 - Math.abs(pos - pitchNorm) * 0.85;
    const wave = Math.sin(tick * 0.55 + i * 0.65) * 0.25 + 0.75;
    const energy = Math.max(0.05, Math.min(1, bellShape * beatPulse * wave));
    const barIdx = Math.min(EQ_BARS.length - 1, Math.floor(energy * EQ_BARS.length));
    const col = lerpRgb(stops[0], stops[stops.length - 1], pos);
    out.push(chalk.rgb(col[0], col[1], col[2])(EQ_BARS[barIdx]));
  }
  return out.join('');
}
