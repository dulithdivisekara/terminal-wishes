import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decryptOpenSSL, encryptOpenSSL } from '../src/core/crypto.js';
import { parseWishContent, parseWishFile } from '../src/core/parser.js';
import { renderBlockBanner, renderCompactBanner } from '../src/core/banners.js';
import { WishCompiler } from '../src/core/compiler.js';
import stringWidth from 'string-width';
import { getChalkInstance, getPalette, renderGradientLine } from '../src/player/palettes.js';
import { ICONS } from '../src/player/icons.js';
import { AudioJukebox, JUKEBOX_TRACKS, getPersistentAudioCachePath, getTrackCueAt, synthesizeWav } from '../src/player/audio.js';
import { CONFETTI_CHARS, RIBBON_CHARS, formatCountdown, makeConfettiRibbon } from '../src/player/WishPlayer.js';
import {
  FEATURE_FLAGS,
  RELEASE_CHANGELOG,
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
    expect(wish.meta.version).toBe('v1.11.0');
    expect(wish.footer).toContain('Dulith Divisekara');
    expect(wish.message).toContain('28th Birthday');
    expect(wish.message).toContain('Senior Lecturer');
    expect(wish.message).toContain('Unahapuluwa');
    expect(wish.message).toContain('dup dup');
    expect(wish.message).toContain('Obsidian notes');
    expect(wish.message).toContain('resource person');
    expect(wish.message).toContain('Happy 28th again, Eladena!');

    const romanticRe = /\b(love|loves|loved|loving|lovely|lover|beloved|romanc\w*|crush|soulmate|girlfriend|boyfriend)\b/i;
    expect(wish.message).not.toMatch(romanticRe);
    const extrasSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/player/extras.ts'), 'utf8');
    const playerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/player/WishPlayer.tsx'), 'utf8');
    expect(extrasSrc).not.toMatch(romanticRe);
    expect(playerSrc).not.toMatch(romanticRe);
    expect(extrasSrc).toContain('Shanthi Akka');
    expect(extrasSrc).toContain('Queen Elizabeth');
    expect(extrasSrc).toContain('Ala goniya');
    expect(extrasSrc).toContain('iOS 18');
    expect(extrasSrc).toContain('Lumos Maxima');
    expect(extrasSrc).toContain('Sri Number Wandiya');
    expect(extrasSrc).toContain('https://app.notion.com/p/2026-10-10-63d58c36fe2c8321ac4e81bc905e13f5');
    expect(playerSrc).not.toContain('3 Voucher');
    expect(playerSrc).not.toContain('Dec 01 Edition');
    expect(playerSrc).not.toContain('DEC 01 SPECIAL');
    expect(playerSrc).not.toContain('{ICONS.star} 28th Birthday Shanthi Akka Quiz');

    // Release tab must be purely professional project details (zero personal data)
    const releaseText = `${RELEASE_CHANGELOG.map((r) => `${r.tag} ${r.summary}`).join('\n')}\n${SECRET_DECODER_TEXT}`;
    expect(releaseText).toContain('terminal-wishes');
    expect(releaseText).toContain('Cloudflare');
    expect(releaseText).not.toMatch(/pinky|shanthi|eladena|unahapuluwa/i);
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
    const compiler = new WishCompiler('terminal', 'web', tmpDir, 'dist');
    const pinky = parseWishFile('wishes/pinky_birthday.md');

    const openRes = compiler.compile(pinky, 'pinky_open');
    expect(openRes.shPath).toContain(path.join('terminal', 'pinky_open.sh'));
    expect(openRes.ps1Path).toContain(path.join('terminal', 'pinky_open.ps1'));
    expect(openRes.htmlPath).toContain(path.join('web', 'pinky_open.html'));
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
    expect(JUKEBOX_TRACKS.length).toBe(2);
    expect(JUKEBOX_TRACKS[0].id).toBe('guitar-birthday');
    expect(JUKEBOX_TRACKS[0].kind).toBe('mp3');
    expect(JUKEBOX_TRACKS[1].id).toBe('birthday-box');
    expect(JUKEBOX_TRACKS[1].kind).toBe('synth');

    const mp3Path = path.resolve(process.cwd(), 'assets/audio/birthday-song-pinky.mp3');
    expect(fs.existsSync(mp3Path)).toBe(true);
    expect(fs.statSync(mp3Path).size).toBe(1475136);

    const wav = synthesizeWav(JUKEBOX_TRACKS[1].steps, JUKEBOX_TRACKS[1].bpm, 1);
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
    jb.startTrack(JUKEBOX_TRACKS[0], 'https://pinky.dulith.me/audio/birthday-song-pinky.mp3');
    jb.startTrack(JUKEBOX_TRACKS[1]);
    expect(jb.getGeneration()).toBeGreaterThan(g0 + 1);
    expect(jb.getActiveChildCount()).toBeLessThanOrEqual(1);
    jb.cleanup();
    expect(jb.getActiveChildCount()).toBe(0);
    expect(jb.isPlaying()).toBe(false);

    // Persistent MP3 cache path is hash-keyed by URL and stable across calls
    const cacheA = getPersistentAudioCachePath('guitar-birthday', 'https://pinky.dulith.me/audio/birthday-song-pinky.mp3');
    const cacheB = getPersistentAudioCachePath('guitar-birthday', 'https://pinky.dulith.me/audio/other.mp3');
    expect(cacheA).toContain('guitar-birthday-');
    expect(cacheA.endsWith('.mp3')).toBe(true);
    expect(cacheA).not.toBe(cacheB);

    // Year-aware countdown behavior on and after target date
    expect(formatCountdown('2026-12-01', new Date(2026, 11, 1, 10, 0, 0))).toBe('Happy 28th Birthday Today!');
    expect(formatCountdown('2026-12-01', new Date(2026, 11, 2, 10, 0, 0))).toBe('Chapter 28 Unlocked • Dec 01');
    expect(formatCountdown('2026-12-01', new Date(2027, 11, 1, 10, 0, 0))).toBe('Chapter 28 Unlocked • Dec 01');

    // Confetti ribbon & sparkle chars must be strictly 1 cell wide to prevent card wrapping
    for (const ch of [...RIBBON_CHARS, ...CONFETTI_CHARS]) {
      expect(stringWidth(ch), `Char ${ch} must have cell width 1`).toBe(1);
    }
    const ribbonPlain = makeConfettiRibbon(80, 5, ['#FF8FAB', '#8ECAE6', '#FFD166']).replace(/\x1b\[[0-9;]*m/g, '');
    expect(stringWidth(ribbonPlain)).toBe(80);
    expect(ribbonPlain.trim().length).toBeGreaterThan(0);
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

  it('compiles portable bash/powershell scripts, passes bash -n, and builds clean general portal HTML', () => {
    const wish = parseWishFile('wishes/pinky_birthday.md');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tw-port-'));
    try {
      const compiler = new WishCompiler('terminal', 'web', tmpDir, 'dist');
      const res = compiler.compile(wish, 'pinky_test');
      const sh = fs.readFileSync(res.shPath, 'utf8');
      const ps1 = fs.readFileSync(res.ps1Path, 'utf8');
      const html = fs.readFileSync(res.htmlPath, 'utf8');

      for (const content of [sh, ps1, html]) {
        expect(content).not.toMatch(/\{\{[A-Z0-9_]+\}\}/);
        expect(content).toContain('v1.11.0');
      }
      expect(sh).toContain('https://github.com/dulithdivisekara');
      expect(ps1).toContain('https://github.com/dulithdivisekara');

      expect(sh).toContain('find_node18');
      expect(sh).toContain('install_node_local');
      expect(sh).toContain('ensure_unix_deps');
      expect(sh).toContain('TW_SKIP_INSTALL_PROMPT');
      expect(sh).toContain('TW_AUTO_SETUP');
      expect(sh).not.toContain('printf "\\a"');
      expect(sh).toContain('fullscreen_terminal');
      expect(sh).toContain('launch_wayland_fullscreen');
      expect(sh).toContain('ptyxis --fullscreen');
      expect(sh).toContain('\\033[10;1t\\033[9;1t');
      expect(sh).toContain('TW_NO_FULLSCREEN');
      execFileSync('bash', ['-n', res.shPath], { stdio: 'pipe' });

      expect(ps1).toContain('Optimize-TerminalFullscreen');
      expect(ps1).toContain('IsWindowVisible');
      expect(ps1).toContain('MonitorFromWindow');
      expect(ps1).toContain('CASCADIA_HOSTING_WINDOW_CLASS');
      expect(ps1).toContain('0x7A');
      expect(ps1).toContain('TW.WinAPI');
      expect(ps1).toContain('Find-Node18');
      expect(ps1).toContain('Install-NodeLocal');
      expect(ps1).toContain('TW_SKIP_INSTALL_PROMPT');
      expect(ps1).toContain('-bor 3072');
      expect(ps1).not.toContain('[Console]::Write("`a")');

      // General Liquid Glass web portal checks (zero personal leak, refined copy & tab title)
      expect(html).not.toMatch(/happy\s+birthday/i);
      expect(html).not.toContain('Happy December');
      expect(html).not.toContain('For Pinky');
      expect(html).not.toContain('Unahapuluwa');
      expect(html).not.toContain('dissanayakepinky');
      expect(html).not.toContain('Auto-Setup Mode');
      expect(html).not.toContain('Auto-checks dependencies');
      expect(html).not.toContain('macOS • Linux • Windows');
      expect(html).toContain('<title>terminal-wishes | &gt;_</title>');
      expect(html).toContain('https://terminal-wishes.dulith.me/og.png?v=v1.11.0');
      expect(html).toContain('/favicon.ico?v=v1.11.0');
      expect(html).toContain('/apple-touch-icon.png?v=v1.11.0');
      expect(html).toContain('https://pinky.dulith.me');
      expect(html).not.toContain('For loved ones');
      expect(html).toContain('themeToggleBtn');
      expect(html).toContain('theme-toggle');
      expect(html).toContain('icon-system');
      expect(html).toContain('icon-light');
      expect(html).toContain('icon-dark');
      expect(html).toContain('Built-in • curl & bash');
      expect(html).toContain('Requires curl or wget');
      expect(html).toContain('Built-in • PowerShell 5.1+');
      expect(html).toContain('https://github.com/dulithdivisekara');
      expect(html).not.toContain('https://github.com/dulithdivisekara/terminal-wishes');
      expect(html).toContain('<span class="version-pill">⌘ v1.11.0</span>');
      expect(html).toContain('glass-card');
      expect(html).toContain('/favicon.png');
      expect(html).toContain('__stopLoadingFavicon');
      expect(html).toContain('tw-liquid-lens');
      expect(html).toContain('tw-thumb-lens');
      expect(html).toContain('setPointerCapture');
      expect(html).toContain('buildOpticalMaps');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('provides valid 1200x630 redacted web OG and 1280x640 universal GitHub Social Preview PNGs', () => {
    const readPngDims = (filePath: string) => {
      const buf = fs.readFileSync(filePath);
      expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
      expect(buf.subarray(12, 16).toString('ascii')).toBe('IHDR');
      return {
        width: buf.readUInt32BE(16),
        height: buf.readUInt32BE(20),
        bytes: buf.byteLength,
      };
    };

    const og = readPngDims('web/assets/og-card.png');
    expect(og.width).toBe(1200);
    expect(og.height).toBe(630);
    expect(og.bytes).toBeLessThan(1024 * 1024);

    const ghSocial = readPngDims('assets/github-social-preview.png');
    expect(ghSocial.width).toBe(1280);
    expect(ghSocial.height).toBe(640);
    expect(ghSocial.bytes).toBeLessThan(1024 * 1024);
  });

  it('routes pinky CLI and terminal-wishes browser requests cleanly via Cloudflare Worker', async () => {
    const wish = parseWishFile('wishes/pinky_birthday.md');
    const demoWish = parseWishFile('wishes/demo_portal.md');
    const compiler = new WishCompiler('terminal', 'web', 'build', 'dist');
    compiler.compile(wish, 'pinky_birthday');
    compiler.compile(demoWish, 'demo_portal');
    execFileSync('node', ['scripts/build-worker.mjs', 'pinky_birthday'], { stdio: 'pipe' });

    const workerMod = await import(pathToFileURL(path.resolve('cloudflare/worker.js')).href + `?v=${Date.now()}`);
    const worker = workerMod.default;

    // curl on pinky.dulith.me -> 200 bash script with Pinky wish
    const cliRes = await worker.fetch(new Request('https://pinky.dulith.me/', {
      headers: { 'user-agent': 'curl/8.5.0', 'accept': '*/*' },
    }));
    expect(cliRes.status).toBe(200);
    expect(cliRes.headers.get('content-type')).toContain('text/plain');
    const cliText = await cliRes.text();
    expect(cliText).toContain('#!/usr/bin/env bash');
    expect(cliText).toContain('Pinky');

    // curl on terminal-wishes.dulith.me -> 200 public demo bash script with zero private data
    const portalCliRes = await worker.fetch(new Request('https://terminal-wishes.dulith.me/', {
      headers: { 'user-agent': 'curl/8.5.0', 'accept': '*/*' },
    }));
    expect(portalCliRes.status).toBe(200);
    expect(portalCliRes.headers.get('content-type')).toContain('text/plain');
    const portalCliText = await portalCliRes.text();
    expect(portalCliText).toContain('#!/usr/bin/env bash');
    expect(portalCliText).toContain('Developer');
    expect(portalCliText.toLowerCase()).not.toContain('pinky');
    expect(portalCliText).not.toContain('dissanayakepinky');

    // PowerShell on pinky.dulith.me -> 200 PowerShell script
    const psRes = await worker.fetch(new Request('https://pinky.dulith.me/', {
      headers: { 'user-agent': 'Mozilla/5.0 (Windows NT; Windows NT 10.0) WindowsPowerShell/5.1.22621', 'accept': '*/*' },
    }));
    expect(psRes.status).toBe(200);
    expect(await psRes.text()).toContain('Find-Node18');

    // Browser on pinky.dulith.me (any path) -> 302 redirect to terminal-wishes.dulith.me with Vary + no-store
    const redirRes = await worker.fetch(new Request('https://pinky.dulith.me/', {
      headers: { 'user-agent': 'Mozilla/5.0', 'accept': 'text/html,application/xhtml+xml' },
    }));
    expect(redirRes.status).toBe(302);
    expect(redirRes.headers.get('location')).toBe('https://terminal-wishes.dulith.me/');
    expect(redirRes.headers.get('cache-control')).toBe('no-store');
    expect(redirRes.headers.get('vary')).toBe('Accept, User-Agent');

    const redirAnyRes = await worker.fetch(new Request('https://pinky.dulith.me/unknown-path', {
      headers: { 'user-agent': 'Mozilla/5.0', 'accept': 'text/html' },
    }));
    expect(redirAnyRes.status).toBe(302);
    expect(redirAnyRes.headers.get('location')).toBe('https://terminal-wishes.dulith.me/');

    // Preview bot on pinky.dulith.me -> 302 redirect to portal
    const botRes = await worker.fetch(new Request('https://pinky.dulith.me/html', {
      headers: { 'user-agent': 'WhatsApp/2.23.20 A' },
    }));
    expect(botRes.status).toBe(302);
    expect(botRes.headers.get('location')).toBe('https://terminal-wishes.dulith.me/');

    // Browser on terminal-wishes.dulith.me -> 200 HTML portal
    const portalRes = await worker.fetch(new Request('https://terminal-wishes.dulith.me/', {
      headers: { 'user-agent': 'Mozilla/5.0', 'accept': 'text/html' },
    }));
    expect(portalRes.status).toBe(200);
    expect(portalRes.headers.get('content-type')).toContain('text/html');
    const portalHtml = await portalRes.text();
    expect(portalHtml).toContain('<title>terminal-wishes | &gt;_</title>');
    expect(portalHtml).toContain('curl -sL https://pinky.dulith.me | bash');
    expect(portalHtml).toContain('/og.png?v=v1.11.0');

    // Icon & OG assets on portal host with cache-control + ETag 304 validation
    const ogRes = await worker.fetch(new Request('https://terminal-wishes.dulith.me/og.png?v=v1.11.0'));
    expect(ogRes.status).toBe(200);
    expect(ogRes.headers.get('content-type')).toBe('image/png');
    expect(ogRes.headers.get('cache-control')).toBe('public, max-age=300, must-revalidate');
    expect(ogRes.headers.get('etag')).toBe('W/"v1.11.0"');

    const ogAliasRes = await worker.fetch(new Request('https://terminal-wishes.dulith.me/og-image.png', {
      headers: { 'if-none-match': 'W/"v1.11.0"' },
    }));
    expect(ogAliasRes.status).toBe(304);
    expect(ogAliasRes.headers.get('etag')).toBe('W/"v1.11.0"');
    expect(ogAliasRes.headers.get('cache-control')).toBe('public, max-age=300, must-revalidate');

    const favRes = await worker.fetch(new Request('https://terminal-wishes.dulith.me/favicon.png'));
    expect(favRes.status).toBe(200);
    expect(favRes.headers.get('content-type')).toBe('image/png');

    // Private guitar MP3 route: 200 audio/mpeg on pinky.dulith.me, 404 on portal host
    const mp3PrivateRes = await worker.fetch(new Request('https://pinky.dulith.me/audio/birthday-song-pinky.mp3'));
    expect(mp3PrivateRes.status).toBe(200);
    expect(mp3PrivateRes.headers.get('content-type')).toBe('audio/mpeg');
    expect((await mp3PrivateRes.arrayBuffer()).byteLength).toBe(1475136);

    const mp3PublicRes = await worker.fetch(new Request('https://terminal-wishes.dulith.me/audio/birthday-song-pinky.mp3'));
    expect(mp3PublicRes.status).toBe(404);
  });
});
