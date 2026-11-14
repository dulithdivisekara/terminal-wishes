#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { App } from './ui/App.js';
import { listWishFiles, parseWishFile } from './core/parser.js';
import { WishCompiler } from './core/compiler.js';
import { burnGist, isGhAuthenticated, publishGist } from './core/publisher.js';
import { deployCloudflareWorker } from './core/cloudflare.js';

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === 'tui' || cmd === 'studio') {
    render(<App />);
    return;
  }

  if (cmd === '--help' || cmd === '-h' || cmd === 'help') {
    console.log(`terminal-wishes — Interactive Multi-OS Wish Studio

Usage:
  terminal-wishes                  Launch interactive Ink TUI studio
  terminal-wishes list             List wishes in wishes/
  terminal-wishes build <file>     Compile .sh, .ps1, and .html into build/
  terminal-wishes preview <file>   Build and run live Bash preview
  terminal-wishes publish <file>   Build and publish to secret GitHub Gist
  terminal-wishes deploy <file>    Build and deploy to Cloudflare custom domain
  terminal-wishes burn <gist>      Delete a published secret Gist
`);
    return;
  }

  if (cmd === 'list') {
    const wishes = listWishFiles('wishes');
    if (wishes.length === 0) {
      console.log('No wishes found in wishes/.');
      return;
    }
    for (const w of wishes) {
      const lock = w.meta.encrypted ? '[LOCKED]' : '[OPEN]';
      console.log(`${lock} ${w.filePath} — ${w.meta.recipient} (${w.meta.occasion})`);
    }
    return;
  }

  if (cmd === 'build' || cmd === 'preview' || cmd === 'publish' || cmd === 'deploy') {
    const file = args[1];
    if (!file) {
      console.error(`Usage: terminal-wishes ${cmd} <wish-file.md>`);
      process.exit(1);
    }
    const passIdx = args.indexOf('--passcode');
    const overridePass = passIdx !== -1 ? args[passIdx + 1] : undefined;
    const domIdx = args.indexOf('--domain');
    let domain = 'terminal-wishes.dulith.me,pinky.dulith.me';
    if (domIdx !== -1) {
      const next = args[domIdx + 1];
      if (!next || next.startsWith('--')) {
        console.error('Error: --domain requires a domain name (e.g. terminal-wishes.dulith.me,pinky.dulith.me).');
        process.exit(1);
      }
      domain = next;
    }

    const parsed = parseWishFile(file);
    const name = path.basename(file, path.extname(file));
    const compiler = new WishCompiler('terminal', 'web', 'build', 'dist');
    const compiled = compiler.compile(parsed, name, overridePass);

    console.log(`Built:\n  - ${compiled.shPath}\n  - ${compiled.ps1Path}\n  - ${compiled.htmlPath}`);

    if (cmd === 'preview') {
      execFileSync('bash', [compiled.shPath], { stdio: 'inherit' });
    } else if (cmd === 'deploy') {
      const res = deployCloudflareWorker(name, domain);
      console.log('\nDeployed to Cloudflare custom domains:');
      console.log(`  Portal:         ${res.portalUrl}`);
      console.log(`  Linux / macOS:  ${res.unixCommand}`);
      console.log(`  Windows:        ${res.windowsCommand}`);
    } else if (cmd === 'publish') {
      if (!isGhAuthenticated()) {
        console.error('Error: gh CLI is not authenticated. Run `gh auth login`.');
        process.exit(1);
      }
      const pub = await publishGist(
        compiled.shPath,
        compiled.ps1Path,
        `terminal-wishes: ${parsed.meta.recipient}`
      );
      console.log('\nReady-to-send commands:');
      console.log(`  Linux / macOS (short):  ${pub.unixCommand}`);
      console.log(`  Linux / macOS (direct): ${pub.unixDirectCommand}`);
      console.log(`  Windows (short):        ${pub.windowsCommand}`);
      console.log(`  Windows (direct):       ${pub.windowsDirectCommand}`);
      console.log(`\nGist: ${pub.gistUrl}`);
    }
    return;
  }

  if (cmd === 'burn') {
    const target = args[1];
    if (!target) {
      console.error('Usage: terminal-wishes burn <gist-id-or-url>');
      process.exit(1);
    }
    const ok = burnGist(target);
    if (!ok) {
      console.error(`Failed to delete Gist: ${target}`);
      process.exit(1);
    }
    console.log(`Gist ${target} deleted permanently.`);
    return;
  }

  console.error(`Unknown command: ${cmd}. Run with --help for usage.`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
