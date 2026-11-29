import React from 'react';
import { render } from 'ink';
import fs from 'node:fs';
import tty from 'node:tty';
import { WishPlayer, type WishPayload } from './WishPlayer.js';
import { cleanupAllAudio } from './audio.js';

function getInteractiveStdin(): NodeJS.ReadStream {
  if (process.stdin.isTTY) {
    return process.stdin;
  }
  try {
    const fd = fs.openSync('/dev/tty', 'r');
    return new tty.ReadStream(fd);
  } catch {
    return process.stdin;
  }
}

function main() {
  const dataPath = process.argv[2];
  if (!dataPath) {
    console.error('Missing payload JSON file path.');
    process.exit(1);
  }
  const raw = fs.readFileSync(dataPath, 'utf8');
  const payload = JSON.parse(raw) as WishPayload;
  const stdin = getInteractiveStdin();

  let exiting = false;
  let ppidTimer: NodeJS.Timeout | null = null;
  let instance: ReturnType<typeof render> | null = null;
  let enteredAltScreen = false;
  const initialPpid = process.ppid;

  const shutdown = (code = 0) => {
    if (exiting) return;
    exiting = true;
    if (ppidTimer) {
      clearInterval(ppidTimer);
      ppidTimer = null;
    }
    try {
      instance?.unmount();
    } catch {}
    if (enteredAltScreen) {
      enteredAltScreen = false;
      try {
        process.stdout.write('\x1b[?1049l\x1b[?25h');
      } catch {}
    }
    cleanupAllAudio();
    if (stdin !== process.stdin && 'destroy' in stdin && typeof stdin.destroy === 'function') {
      try { stdin.destroy(); } catch {}
    }
    process.exit(code);
  };

  if (process.platform === 'win32') {
    process.on('SIGINT', () => shutdown(0));
    process.on('SIGBREAK', () => shutdown(0));
  } else {
    process.on('SIGHUP', () => shutdown(0));
    process.on('SIGTERM', () => shutdown(0));
    process.on('SIGINT', () => shutdown(0));
    process.on('SIGQUIT', () => shutdown(0));

    if (initialPpid > 1) {
      ppidTimer = setInterval(() => {
        if (process.ppid !== initialPpid) {
          shutdown(0);
        }
      }, 1000);
      ppidTimer.unref();
    }
  }

  process.on('uncaughtException', () => shutdown(1));
  process.on('unhandledRejection', () => shutdown(1));
  stdin.on('close', () => shutdown(0));
  stdin.on('end', () => shutdown(0));
  process.stdout.on('error', () => shutdown(0));

  if (process.stdout.isTTY) {
    try {
      if (
        process.env.TW_NO_FULLSCREEN !== '1' &&
        process.env.TERM !== 'dumb' &&
        !process.env.TMUX &&
        !process.env.STY &&
        !process.env.ZELLIJ &&
        !process.env.ZELLIJ_SESSION_NAME &&
        !process.env.SSH_CONNECTION &&
        !process.env.SSH_TTY &&
        !process.env.SSH_CLIENT
      ) {
        process.stdout.write('\x1b[10;1t\x1b[9;1t');
      }
      process.stdout.write('\x1b[?1049h\x1b[2J\x1b[H');
      enteredAltScreen = true;
    } catch {}
  }

  // Wrap multi-line Ink frame writes in DEC Synchronized Output (CSI ?2026h/l)
  // so Windows Terminal, iTerm2, Ghostty, and Kitty paint atomically with zero flicker.
  const origWrite = process.stdout.write.bind(process.stdout);
  const syncedStdout = process.stdout;
  if (process.stdout.isTTY) {
    const wrappedWrite = ((chunk: unknown, ...rest: unknown[]) => {
      if (typeof chunk === 'string' && chunk.includes('\n') && !chunk.includes('\x1b[?1049')) {
        return (origWrite as (...a: unknown[]) => boolean)(`\x1b[?2026h${chunk}\x1b[?2026l`, ...rest);
      }
      return (origWrite as (...a: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof process.stdout.write;
    syncedStdout.write = wrappedWrite;
  }

  instance = render(<WishPlayer payload={payload} />, {
    stdin,
    stdout: syncedStdout,
    exitOnCtrlC: true,
  });

  void instance.waitUntilExit().then(() => {
    shutdown(0);
  });
}

main();
