import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decryptOpenSSL, encryptOpenSSL } from '../src/core/crypto.js';
import { parseWishContent, parseWishFile } from '../src/core/parser.js';
import { renderBlockBanner, renderCompactBanner } from '../src/core/banners.js';
import { WishCompiler } from '../src/core/compiler.js';
import stringWidth from 'string-width';
import { getChalkInstance, getPalette, renderGradientLine } from '../src/player/palettes.js';
import { ICONS } from '../src/player/icons.js';
import { AudioJukebox, JUKEBOX_TRACKS, getTrackCueAt, synthesizeWav } from '../src/player/audio.js';
import {
  FEATURE_FLAGS,
  buildAsciiCertificate,
  renderHexDecodeLine,
  SECRET_DECODER_TEXT,
  wrapNoteText,
} from '../src/player/extras.js';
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
    expect(wish.meta.recipient_handle).toBe('dissanayakepinky');
    expect(wish.meta.sender_handle).toBe('dulithdivisekara');
    expect(wish.meta.github_url).toBe('https://github.com/dulithdivisekara');
    expect(wish.meta.version).toBe('v1.6.2');
    expect(wish.footer).toContain('Dulith Divisekara');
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

    const partialCandleCake = getPixelCakeFrame(0, false, 'celebration', [true, false, true]);
    expect(partialCandleCake.join('\n')).not.toBe(cakePink.join('\n'));

    const link = osc8Link('v1.5.0', 'https://github.com/dulithdivisekara');
    expect(link).toContain('https://github.com/dulithdivisekara');
    expect(link).toContain('v1.5.0');

    const eq = renderEqualizerBar(3, 12, true, [[255, 143, 171], [142, 202, 230]], 0.7, 0.9);
    expect(eq.length).toBeGreaterThan(12);
  });
});

describe('icons, audio & extras', () => {
  it('uses zero-emoji 1-cell universal Unicode icons', () => {
    const emojiRe = /[\u{1F300}-\u{1FAFF}]/u;
    for (const [name, glyph] of Object.entries(ICONS)) {
      expect(emojiRe.test(glyph), `Icon ${name} must not be emoji`).toBe(false);
      expect(stringWidth(glyph), `Icon ${name} must have width 1`).toBe(1);
    }
  });

  it('synthesizes valid 16-bit PCM WAV tracks with active cues', () => {
    expect(JUKEBOX_TRACKS.length).toBe(3);
    const wav = synthesizeWav(JUKEBOX_TRACKS[0].steps, JUKEBOX_TRACKS[0].bpm, 1);
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
    expect(wav.toString('ascii', 8, 12)).toBe('WAVE');
    expect(wav.length).toBeGreaterThan(10000);

    // Ensure non-zero audio energy in PCM samples
    let maxAbs = 0;
    for (let off = 44; off < Math.min(wav.length - 2, 10000); off += 2) {
      maxAbs = Math.max(maxAbs, Math.abs(wav.readInt16LE(off)));
    }
    expect(maxAbs).toBeGreaterThan(1000);

    const cue = getTrackCueAt(JUKEBOX_TRACKS[0], 1500);
    expect(cue.lyric.length).toBeGreaterThan(4);
    expect(cue.pitchNorm).toBeGreaterThan(0);
  });

  it('provides modular flags, hex decoder & ASCII certificate export', () => {
    expect(FEATURE_FLAGS.audioJukebox).toBe(true);
    expect(FEATURE_FLAGS.releaseNotes).toBe(true);

    const partial = renderHexDecodeLine(SECRET_DECODER_TEXT, 0.4, 2);
    const full = renderHexDecodeLine(SECRET_DECODER_TEXT, 1.0, 2);
    expect(partial.length).toBe(SECRET_DECODER_TEXT.length);
    expect(full).toBe(SECRET_DECODER_TEXT);

    const cert = buildAsciiCertificate({
      recipient: 'Pinky',
      recipientHandle: 'dissanayakepinky',
      targetDate: '2026-12-01',
      sender: 'Unahapuluwa',
      senderHandle: 'dulithdivisekara',
      messageText: 'Happy Birthday Pinky!',
      pinnedWishes: ['Zero merge conflicts all year!'],
      claimedTreat: 'Iced Coffee / Boba Run',
      claimCode: 'PINKY-DEC01-1234',
      footer: 'Signed: Dulith Divisekara  •  Dec 01 Edition',
    });
    expect(cert).toContain('PINNED WISH JAR HIGHLIGHTS');
    expect(cert).toContain('PINKY-DEC01-1234');

    const wrapped = wrapNoteText(
      'Since you are the one person I know who would genuinely smile at getting a birthday card straight inside a terminal.',
      68
    );
    for (const line of wrapped.split('\n')) {
      expect(line.startsWith(' ')).toBe(false);
    }

    const jb = new AudioJukebox();
    const g0 = jb.getGeneration();
    jb.startTrack(JUKEBOX_TRACKS[0]);
    jb.startTrack(JUKEBOX_TRACKS[1]);
    jb.startTrack(JUKEBOX_TRACKS[2]);
    expect(jb.getGeneration()).toBeGreaterThan(g0 + 2);
    expect(jb.getActiveChildCount()).toBeLessThanOrEqual(1);
    jb.cleanup();
    expect(jb.getActiveChildCount()).toBe(0);
    expect(jb.isPlaying()).toBe(false);
  });
});

describe('cross-pc portability & fallback templates', () => {
  it('downgrades chalk level cleanly on Apple_Terminal and NO_COLOR', () => {
    const apple = getChalkInstance({ TERM_PROGRAM: 'Apple_Terminal', TERM: 'xterm-256color' } as NodeJS.ProcessEnv);
    expect(apple.level).toBe(2);

    const noColor = getChalkInstance({ NO_COLOR: '1' } as NodeJS.ProcessEnv);
    expect(noColor.level).toBe(0);

    const modern = getChalkInstance({ TERM_PROGRAM: 'iTerm.app', COLORTERM: 'truecolor' } as NodeJS.ProcessEnv);
    expect(modern.level).toBe(3);
  });

  it('compiles portable bash/powershell scripts with extended node discovery and zero terminal error bells', () => {
    const wish = parseWishFile('wishes/pinky_birthday.md');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tw-port-'));
    try {
      const compiler = new WishCompiler('templates', tmpDir, 'dist');
      const res = compiler.compile(wish, 'pinky_test');
      const sh = fs.readFileSync(res.shPath, 'utf8');
      const ps1 = fs.readFileSync(res.ps1Path, 'utf8');
      const html = fs.readFileSync(res.htmlPath, 'utf8');

      for (const content of [sh, ps1, html]) {
        expect(content).not.toMatch(/\{\{[A-Z0-9_]+\}\}/);
        expect(content).toContain('https://github.com/dulithdivisekara');
        expect(content).toContain('v1.6.2');
      }
      expect(sh).toContain('find_node18');
      expect(sh).toContain('install_node_local');
      expect(sh).toContain('TW_AUTO_SETUP');
      expect(sh).not.toContain('printf "\\a"');
      expect(ps1).toContain('Find-Node18');
      expect(ps1).toContain('Install-NodeLocal');
      expect(ps1).not.toContain('[Console]::Write("`a")');

      // Spoiler-free Liquid Glass web launchpad, OG card, favicon & drag slider checks
      expect(html).not.toMatch(/happy\s+birthday/i);
      expect(html).not.toContain('Happy December');
      expect(html).not.toContain('musicBtn');
      expect(html).toContain('<title>For Pinky • &gt;_</title>');
      expect(html).toContain('og:image');
      expect(html).toContain('/og.png');
      expect(html).toContain('/favicon.png');
      expect(html).toContain('__stopLoadingFavicon');
      expect(html).toContain('tw-liquid-lens');
      expect(html).toContain('tw-thumb-lens');
      expect(html).toContain('setPointerCapture');
      expect(html).toContain('buildOpticalMaps');
      expect(html).toContain('Auto-Setup Mode');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
