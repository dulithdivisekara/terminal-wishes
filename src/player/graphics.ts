import chalk from 'chalk';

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
 * Shaded 24-bit pixel-art Gift Box sprite (with optional lid-lift animation).
 */
export function getGiftBoxFrame(tick: number, opening = false): string[] {
  const palette: Record<string, RGB | null> = {
    '.': null,
    p: [255, 143, 171], // Sakura pink box
    P: [235, 105, 142], // Shaded pink
    h: [255, 194, 209], // Highlight pink
    g: [255, 209, 102], // Gold ribbon
    G: [244, 162, 97],  // Shaded gold ribbon
    w: [255, 245, 214], // Ribbon shine
    s: tick % 2 === 0 ? [142, 202, 230] : [255, 209, 102], // Twinkle star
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
 * Shaded 3-tier pixel-art Birthday Cake with flickering truecolor flames & smoke wisps.
 */
export function getPixelCakeFrame(tick: number, blownOut: boolean): string[] {
  const flameCore: RGB = tick % 2 === 0 ? [255, 248, 190] : [255, 224, 130];
  const flameOuter: RGB = tick % 3 === 0 ? [255, 159, 28] : [255, 112, 166];
  const smokeColor: RGB = tick % 2 === 0 ? [180, 190, 210] : [135, 145, 165];

  const palette: Record<string, RGB | null> = {
    '.': null,
    f: blownOut ? null : flameOuter,
    F: blownOut ? null : flameCore,
    m: blownOut ? smokeColor : null,
    c: [142, 202, 230], // Candle blue
    C: [205, 180, 219], // Candle lavender
    i: [255, 240, 245], // Cream frosting highlight
    I: [255, 175, 204], // Strawberry frosting
    p: [255, 143, 171], // Pink cake sponge
    P: [230, 108, 143], // Shaded sponge
    y: [255, 229, 180], // Vanilla sponge
    s: [142, 202, 230], // Cyan sprinkle
    v: [205, 180, 219], // Lavender sprinkle
    g: [255, 209, 102], // Gold plate & sprinkle
    G: [224, 159, 62],  // Shaded gold plate
  };

  const flickerA = tick % 3 === 0 ? 'f' : '.';
  const flickerB = tick % 3 === 1 ? 'f' : '.';
  const smokeRow1 = blownOut && tick % 2 === 0 ? '.....m....m....m......' : '......m....m....m.....';
  const smokeRow2 = blownOut && tick % 2 === 0 ? '......m....m....m.....' : '.....m....m....m......';

  const lines = [
    blownOut ? smokeRow1 : `.....${flickerA}....${flickerB}....${flickerA}......`,
    blownOut ? smokeRow2 : '.....F....F....F......',
    blownOut ? '......................' : '.....f....f....f......',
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

  launchBurst(cx?: number, cy?: number, count = 34): void {
    const x0 = cx ?? (0.2 + Math.random() * 0.6) * this.canvas.pixelWidth;
    const y0 = cy ?? (0.2 + Math.random() * 0.45) * this.canvas.pixelHeight;
    const baseColor = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
    const altColor = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];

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
