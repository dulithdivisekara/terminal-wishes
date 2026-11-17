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
  const initialPpid = process.ppid;

  const shutdown = (code = 0) => {
    if (exiting) return;
    exiting = true;
    if (ppidTimer) {
      clearInterval(ppidTimer);
      ppidTimer = null;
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

  stdin.on('close', () => shutdown(0));
  stdin.on('end', () => shutdown(0));
  process.stdout.on('error', () => shutdown(0));

  const instance = render(<WishPlayer payload={payload} />, {
    stdin,
    stdout: process.stdout,
    exitOnCtrlC: true,
  });

  void instance.waitUntilExit().then(() => {
    shutdown(0);
  });
}

main();
