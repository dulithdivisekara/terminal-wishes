import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decryptOpenSSL, encryptOpenSSL } from '../src/core/crypto.js';
import { parseWishContent, parseWishFile } from '../src/core/parser.js';
import { renderBlockBanner, renderCompactBanner } from '../src/core/banners.js';
import { WishCompiler } from '../src/core/compiler.js';
import { getPalette, renderGradientLine } from '../src/player/palettes.js';
import {
  BrailleCanvas,
  FireworksEngine,
  getGiftBoxFrame,
  getPixelCakeFrame,
  osc8Link,
  renderEqualizerBar,
  renderPixelGrid,
  renderSleekPixelBanner,
  shimmerGradientBlock,
} from '../src/player/graphics.js';

describe('crypto', () => {
  it('encrypts and decrypts with OpenSSL PBKDF2 format', () => {
    const secret = 'WISH_OK\nHappy Birthday Pinky!';
    const pass = 'DEC01-BESTIE';
    const enc = encryptOpenSSL(secret, pass);
    const ok = decryptOpenSSL(enc, pass);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.plaintext).toBe(secret);
    }

    const bad = decryptOpenSSL(enc, 'wrong-pass');
    expect(bad.ok).toBe(false);
  });

  it('is interoperable with system openssl CLI', () => {
    const secret = 'WISH_OK\nHello from Node crypto!';
    const pass = 'testpass123';
    const enc = encryptOpenSSL(secret, pass);
    const out = execFileSync(
      'openssl',
      ['enc', '-d', '-aes-256-cbc', '-pbkdf2', '-pass', `pass:${pass}`, '-base64', '-A'],
      { input: enc, encoding: 'utf8' }
    );
    expect(out).toBe(secret);
  });
});

describe('parser', () => {
  it('parses frontmatter and sections from pinky_birthday.md', () => {
    const wish = parseWishFile('wishes/pinky_birthday.md');
    expect(wish.meta.recipient).toBe('Pinky');
    expect(wish.meta.occasion).toBe('birthday');
    expect(wish.meta.target_date).toBe('2026-12-01');
    expect(wish.meta.theme).toBe('celebration');
    expect(wish.meta.animation_type).toBe('cake');
    expect(wish.banner).toContain('PINKY');
    expect(wish.meta.sender).toBe('Unahapuluwa');
    expect(wish.meta.recipient_handle).toBe('@dissanayakepinky');
    expect(wish.meta.sender_handle).toBe('@dulithdivisekara');
    expect(wish.meta.github_url).toBe('https://github.com/dulithdivisekara');
    expect(wish.meta.version).toBe('v1.4.0');
    expect(wish.footer).toContain('Unahapuluwa');
  });

  it('falls back gracefully when no section headers are present', () => {
    const wish = parseWishContent('Just a quick birthday note!');
    expect(wish.message).toBe('Just a quick birthday note!');
  });
});

describe('banners', () => {
  it('renders 5-line block banners and compact banners', () => {
    const block = renderBlockBanner('HI');
    expect(block.split('\n').length).toBe(5);

    const compact = renderCompactBanner('HI PINKY');
    expect(compact).toContain('HI PINKY');
    expect(compact.split('\n').length).toBe(3);
  });
});

describe('compiler', () => {
  it('compiles open and encrypted wishes into valid bash, ps1, and html', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tw-test-'));
    const compiler = new WishCompiler('templates', tmpDir);
    const pinky = parseWishFile('wishes/pinky_birthday.md');

    const openRes = compiler.compile(pinky, 'pinky_open');
    expect(fs.existsSync(openRes.shPath)).toBe(true);
    expect(fs.existsSync(openRes.ps1Path)).toBe(true);
    expect(fs.existsSync(openRes.htmlPath)).toBe(true);

    // Bash syntax check
    execFileSync('bash', ['-n', openRes.shPath]);

    const shContent = fs.readFileSync(openRes.shPath, 'utf8');
    const psContent = fs.readFileSync(openRes.ps1Path, 'utf8');
    expect(shContent).not.toContain('{{BANNER_B64}}');
    expect(shContent).not.toContain('{{PAYLOAD_JSON_B64}}');
    expect(shContent).not.toContain('{{INK_PLAYER_GZ_B64}}');
    expect(psContent).not.toContain('{{BANNER_B64}}');
    expect(psContent).not.toContain('{{PAYLOAD_JSON_B64}}');
    expect(shContent).toContain('/dev/tty');
    expect(psContent).toContain('WISH_OK');
    expect(fs.existsSync('dist/ink_player.mjs.gz')).toBe(true);
    expect(shContent).toContain('INK_PLAYER_GZ_B64="H4sI');

    // Encrypted compile
    const encWish = {
      ...pinky,
      meta: { ...pinky.meta, encrypted: true, passcode: 'DEC01', hint: 'Her birthday' },
    };
    const encRes = compiler.compile(encWish, 'pinky_enc');
    execFileSync('bash', ['-n', encRes.shPath]);
    const encSh = fs.readFileSync(encRes.shPath, 'utf8');
    expect(encSh).toContain('IS_ENCRYPTED="true"');
    expect(encSh).toContain('Her birthday');
  });

  it('renders pastel gradient text for celebration theme', () => {
    const pal = getPalette('celebration');
    const grad = renderGradientLine('HAPPY BDAY PINKY', pal.gradient);
    expect(grad).toContain('H');
    expect(grad).toContain('Y');
  });

  it('renders 24-bit half-block pixel art and Braille physics fireworks', () => {
    const grid = renderPixelGrid([
      [[255, 100, 150], null],
      [[100, 200, 255], [255, 220, 100]],
    ]);
    expect(grid.length).toBe(1);
    expect(grid[0]).toContain('▀');
    expect(grid[0]).toContain('▄');

    const gift = getGiftBoxFrame(0, false);
    const cake = getPixelCakeFrame(1, false);
    expect(gift.length).toBeGreaterThan(4);
    expect(cake.length).toBeGreaterThan(6);

    const canvas = new BrailleCanvas(10, 4);
    canvas.setPixel(3, 5, [255, 143, 171]);
    const rendered = canvas.render();
    expect(rendered.length).toBe(4);

    const fw = new FireworksEngine(20, 6);
    fw.launchBurst(20, 12, 16);
    const fwLines = fw.step();
    expect(fwLines.length).toBe(6);

    const shimmer = shimmerGradientBlock('HI', 2, [[255, 143, 171], [142, 202, 230]]);
    expect(shimmer).toContain('H');

    const sleek = renderSleekPixelBanner('HAPPY BDAY PINKY', 0, [[255, 143, 171], [142, 202, 230]], 94);
    expect(sleek.length).toBe(3);

    const cakePink = getPixelCakeFrame(0, false, 'celebration');
    const cakeCyber = getPixelCakeFrame(0, false, 'cyberpunk');
    expect(cakePink.join('\n')).not.toBe(cakeCyber.join('\n'));

    const link = osc8Link('v1.4.0', 'https://github.com/dulithdivisekara');
    expect(link).toContain('https://github.com/dulithdivisekara');
    expect(link).toContain('v1.4.0');

    const eq = renderEqualizerBar(3, 12, true, [[255, 143, 171], [142, 202, 230]]);
    expect(eq.length).toBeGreaterThan(12);
  });
});
