import { Chalk, type ChalkInstance } from 'chalk';

export function getChalkInstance(env: NodeJS.ProcessEnv = process.env): ChalkInstance {
  const termProg = env.TERM_PROGRAM || '';
  const colorTerm = (env.COLORTERM || '').toLowerCase();
  if (env.NO_COLOR && env.NO_COLOR !== '0' && !env.FORCE_COLOR) {
    return new Chalk({ level: 0 });
  }
  if (termProg === 'Apple_Terminal' && !colorTerm.includes('truecolor') && !colorTerm.includes('24bit')) {
    return new Chalk({ level: 2 });
  }
  return new Chalk({ level: 3 });
}

const chalk = getChalkInstance();

export interface Palette {
  name: string;
  gradient: [number, number, number][];
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  mutedHex: string;
  borderInk: string;
  cardBorderInk: string;
}

export const PALETTES: Record<string, Palette> = {
  celebration: {
    name: 'celebration',
    gradient: [
      [255, 143, 171], // Sakura Pink
      [205, 180, 219], // Soft Lavender
      [142, 202, 230], // Sky Blue
    ],
    primaryHex: '#FF8FAB',
    secondaryHex: '#8ECAE6',
    accentHex: '#FFD166',
    mutedHex: '#9EA7B8',
    borderInk: '#FF8FAB',
    cardBorderInk: '#CDB4DB',
  },
  cyberpunk: {
    name: 'cyberpunk',
    gradient: [
      [0, 245, 212],
      [155, 93, 229],
      [241, 91, 181],
    ],
    primaryHex: '#00F5D4',
    secondaryHex: '#F15BB5',
    accentHex: '#FEE440',
    mutedHex: '#9EA7B8',
    borderInk: '#00F5D4',
    cardBorderInk: '#F15BB5',
  },
  aurora: {
    name: 'aurora',
    gradient: [
      [114, 239, 221],
      [128, 255, 219],
      [184, 192, 255],
    ],
    primaryHex: '#72EFDD',
    secondaryHex: '#B8C0FF',
    accentHex: '#FFD6FF',
    mutedHex: '#9EA7B8',
    borderInk: '#72EFDD',
    cardBorderInk: '#B8C0FF',
  },
  matrix: {
    name: 'matrix',
    gradient: [
      [56, 239, 125],
      [17, 153, 142],
      [168, 255, 120],
    ],
    primaryHex: '#38EF7D',
    secondaryHex: '#A8FF78',
    accentHex: '#FFD166',
    mutedHex: '#8CA399',
    borderInk: '#38EF7D',
    cardBorderInk: '#11998E',
  },
  amber: {
    name: 'amber',
    gradient: [
      [255, 183, 3],
      [251, 133, 0],
      [255, 209, 102],
    ],
    primaryHex: '#FFB703',
    secondaryHex: '#FFD166',
    accentHex: '#FFFFFF',
    mutedHex: '#B8A99A',
    borderInk: '#FFB703',
    cardBorderInk: '#FB8500',
  },
};

export function getPalette(theme?: string): Palette {
  return PALETTES[(theme || 'celebration').toLowerCase()] ?? PALETTES.celebration;
}

export function renderGradientLine(text: string, stops: [number, number, number][]): string {
  if (!text) return '';
  const chars = [...text];
  const len = Math.max(1, chars.length - 1);
  return chars
    .map((ch, idx) => {
      if (ch === ' ') return ch;
      const t = idx / len;
      const seg = t * (stops.length - 1);
      const i = Math.min(stops.length - 2, Math.floor(seg));
      const f = seg - i;
      const c1 = stops[i];
      const c2 = stops[i + 1];
      const r = Math.round(c1[0] + (c2[0] - c1[0]) * f);
      const g = Math.round(c1[1] + (c2[1] - c1[1]) * f);
      const b = Math.round(c1[2] + (c2[2] - c1[2]) * f);
      return chalk.rgb(r, g, b).bold(ch);
    })
    .join('');
}

export function renderGradientBlock(block: string, stops: [number, number, number][]): string {
  return block
    .split('\n')
    .map((line) => renderGradientLine(line, stops))
    .join('\n');
}
