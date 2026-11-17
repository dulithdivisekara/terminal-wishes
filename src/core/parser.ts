import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import type { ParsedWish, WishMeta } from './types.js';

const DEFAULT_META: WishMeta = {
  recipient: 'Best Friend',
  occasion: 'birthday',
  theme: 'celebration',
  animation_type: 'cake',
  typing_speed: 0.03,
  cadence_jitter: true,
  sound_bell: true,
  interactive_blowout: true,
  encrypted: false,
  sender: 'Dulith',
  audio_url: '',
};

export function parseWishContent(raw: string, filePath?: string): ParsedWish {
  let meta: WishMeta = { ...DEFAULT_META };
  let body = raw.replace(/\r\n/g, '\n');

  if (body.startsWith('---\n')) {
    const endIdx = body.indexOf('\n---\n', 4);
    if (endIdx !== -1) {
      const yamlStr = body.slice(4, endIdx);
      const parsedYaml = YAML.parse(yamlStr) ?? {};
      meta = { ...DEFAULT_META, ...parsedYaml };
      body = body.slice(endIdx + 5);
    }
  }

  let banner = '';
  let message = '';
  let footer = '';
  let currentSection: 'banner' | 'message' | 'footer' | null = null;

  const lines = body.split('\n');
  const buf: Record<'banner' | 'message' | 'footer', string[]> = {
    banner: [],
    message: [],
    footer: [],
  };

  for (const line of lines) {
    const trimmed = line.trim().toUpperCase();
    if (trimmed === '# BANNER') {
      currentSection = 'banner';
      continue;
    }
    if (trimmed === '# MESSAGE') {
      currentSection = 'message';
      continue;
    }
    if (trimmed === '# FOOTER') {
      currentSection = 'footer';
      continue;
    }
    if (currentSection) {
      buf[currentSection].push(line);
    }
  }

  banner = buf.banner.join('\n').trim();
  message = buf.message.join('\n').trim();
  footer = buf.footer.join('\n').trim();

  if (!message && !banner && body.trim()) {
    message = body.trim();
  }

  return { filePath, meta, banner, message, footer };
}

export function parseWishFile(filePath: string): ParsedWish {
  const abs = path.resolve(filePath);
  const raw = fs.readFileSync(abs, 'utf8');
  return parseWishContent(raw, abs);
}

export function listWishFiles(wishesDir = 'wishes'): ParsedWish[] {
  if (!fs.existsSync(wishesDir)) return [];
  const entries = fs.readdirSync(wishesDir, { withFileTypes: true });
  const results: ParsedWish[] = [];

  for (const entry of entries) {
    if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.txt'))) {
      const fullPath = path.join(wishesDir, entry.name);
      try {
        results.push(parseWishFile(fullPath));
      } catch {
        // Skip malformed files
      }
    }
  }
  return results.sort((a, b) => (a.filePath ?? '').localeCompare(b.filePath ?? ''));
}
