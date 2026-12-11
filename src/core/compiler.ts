import fs from 'node:fs';
import path from 'node:path';
import { encryptOpenSSL } from './crypto.js';
import { renderBlockBanner, renderCompactBanner } from './banners.js';
import type { CompileResult, ParsedWish } from './types.js';

function b64(str: string): string {
  return Buffer.from(str, 'utf8').toString('base64');
}

export class WishCompiler {
  private terminalBuildDir: string;
  private webBuildDir: string;

  constructor(
    private terminalDir = 'terminal',
    private webDir = 'web',
    private buildDir = 'build',
    private distDir = 'dist'
  ) {
    this.terminalBuildDir = path.join(this.buildDir, 'terminal');
    this.webBuildDir = path.join(this.buildDir, 'web');
    fs.mkdirSync(this.terminalBuildDir, { recursive: true });
    fs.mkdirSync(this.webBuildDir, { recursive: true });
  }

  compile(parsed: ParsedWish, outputName: string, overridePasscode?: string): CompileResult {
    const meta = parsed.meta;
    const isEncrypted = Boolean(meta.encrypted);
    const passcode = overridePasscode || meta.passcode || '';
    const hint = meta.hint || '';

    if (isEncrypted && !passcode) {
      throw new Error('Encryption is enabled but no passcode was provided in frontmatter or CLI.');
    }

    const bannerRaw = parsed.banner || 'HAPPY BIRTHDAY';
    const fullBanner =
      !bannerRaw.includes('\n') && bannerRaw.length <= 32
        ? renderBlockBanner(bannerRaw)
        : bannerRaw;
    const compactBanner = renderCompactBanner(bannerRaw.replace(/\s+/g, ' '));

    let ciphertext = '';
    let plaintextB64 = '';

    if (isEncrypted) {
      const payload = `WISH_OK\n${parsed.message}`;
      ciphertext = encryptOpenSSL(payload, passcode);
    } else {
      plaintextB64 = b64(parsed.message);
    }

    const payloadObj = {
      isEncrypted,
      ciphertext,
      plaintext: isEncrypted ? '' : parsed.message,
      hint,
      theme: (meta.theme || 'celebration').toLowerCase(),
      animationType: (meta.animation_type || 'cake').toLowerCase(),
      typingSpeed: meta.typing_speed ?? 0.028,
      soundBell: meta.sound_bell !== false,
      interactiveBlowout: meta.interactive_blowout !== false,
      recipient: meta.recipient || 'Friend',
      recipientHandle: meta.recipient_handle || '',
      recipientUrl: meta.recipient_url || '',
      occasion: meta.occasion || 'birthday',
      targetDate: meta.target_date || '',
      sender: meta.sender || 'Dulith Divisekara',
      senderHandle: meta.sender_handle || '',
      senderUrl: meta.sender_url || '',
      githubUrl: meta.github_url || 'https://github.com/dulithdivisekara',
      version: meta.version || 'v1.11.0',
      customAudioUrl: meta.audio_url || '',
      bannerTitle: bannerRaw.replace(/\s+/g, ' ').trim(),
      banner: fullBanner,
      compactBanner,
      footer: parsed.footer || '',
    };

    const inkBundleGzPath = path.join(this.distDir, 'ink_player.mjs.gz');
    const inkBundleGzB64 = fs.existsSync(inkBundleGzPath)
      ? fs.readFileSync(inkBundleGzPath).toString('base64')
      : '';

    const replacements: Record<string, string> = {
      '{{IS_ENCRYPTED}}': isEncrypted ? 'true' : 'false',
      '{{CIPHERTEXT}}': ciphertext,
      '{{PLAINTEXT_B64}}': plaintextB64,
      '{{HINT}}': hint.replace(/"/g, '\\"'),
      '{{THEME}}': (meta.theme || 'celebration').toLowerCase(),
      '{{ANIMATION_TYPE}}': (meta.animation_type || 'cake').toLowerCase(),
      '{{TYPING_SPEED}}': String(meta.typing_speed ?? 0.028),
      '{{CADENCE_JITTER}}': meta.cadence_jitter !== false ? 'true' : 'false',
      '{{SOUND_BELL}}': meta.sound_bell !== false ? 'true' : 'false',
      '{{INTERACTIVE_BLOWOUT}}': meta.interactive_blowout !== false ? 'true' : 'false',
      '{{RECIPIENT}}': (meta.recipient || 'Friend').replace(/"/g, '\\"'),
      '{{RECIPIENT_HANDLE}}': (meta.recipient_handle || '').replace(/^@+/, '').replace(/"/g, '\\"'),
      '{{RECIPIENT_URL}}': (meta.recipient_url || '').replace(/"/g, '\\"'),
      '{{OCCASION}}': (meta.occasion || 'birthday').replace(/"/g, '\\"'),
      '{{TARGET_DATE}}': (meta.target_date || '').replace(/"/g, '\\"'),
      '{{SENDER}}': (meta.sender || 'Dulith').replace(/"/g, '\\"'),
      '{{SENDER_HANDLE}}': (meta.sender_handle || '').replace(/^@+/, '').replace(/"/g, '\\"'),
      '{{SENDER_URL}}': (meta.sender_url || '').replace(/"/g, '\\"'),
      '{{GITHUB_URL}}': (meta.github_url || 'https://github.com/dulithdivisekara').replace(/"/g, '\\"'),
      '{{VERSION}}': (meta.version || 'v1.11.0').replace(/"/g, '\\"'),
      '{{BANNER_B64}}': b64(fullBanner),
      '{{COMPACT_BANNER_B64}}': b64(compactBanner),
      '{{FOOTER_B64}}': parsed.footer ? b64(parsed.footer) : '',
      '{{PAYLOAD_JSON_B64}}': b64(JSON.stringify(payloadObj)),
      '{{INK_PLAYER_GZ_B64}}': inkBundleGzB64,
    };

    const applyReplacements = (tpl: string): string => {
      let out = tpl;
      for (const [k, v] of Object.entries(replacements)) {
        out = out.split(k).join(v);
      }
      return out;
    };

    // 1. Bash Player (.sh) -> build/terminal/<name>.sh
    const shTpl = fs.readFileSync(path.join(this.terminalDir, 'bash_player.sh'), 'utf8');
    const shPath = path.join(this.terminalBuildDir, `${outputName}.sh`);
    fs.writeFileSync(shPath, applyReplacements(shTpl), { encoding: 'utf8', mode: 0o755 });

    // 2. PowerShell Player (.ps1) -> build/terminal/<name>.ps1
    const psTpl = fs.readFileSync(path.join(this.terminalDir, 'ps_player.ps1'), 'utf8');
    const ps1Path = path.join(this.terminalBuildDir, `${outputName}.ps1`);
    fs.writeFileSync(ps1Path, applyReplacements(psTpl), 'utf8');

    // 3. Web Portal (.html) -> build/web/<name>.html
    const webTplPath = path.join(this.webDir, 'index.html');
    const htmlPath = path.join(this.webBuildDir, `${outputName}.html`);
    if (fs.existsSync(webTplPath)) {
      const webTpl = fs.readFileSync(webTplPath, 'utf8');
      fs.writeFileSync(htmlPath, applyReplacements(webTpl), 'utf8');
    }

    return { name: outputName, shPath, ps1Path, htmlPath };
  }
}
