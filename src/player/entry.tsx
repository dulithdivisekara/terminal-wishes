import React from 'react';
import { render } from 'ink';
import fs from 'node:fs';
import tty from 'node:tty';
import { WishPlayer, type WishPayload } from './WishPlayer.js';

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

  const instance = render(<WishPlayer payload={payload} />, {
    stdin,
    stdout: process.stdout,
    exitOnCtrlC: true,
  });

  void instance.waitUntilExit().then(() => {
    if (stdin !== process.stdin && 'destroy' in stdin && typeof stdin.destroy === 'function') {
      stdin.destroy();
    }
    process.exit(0);
  });
}

main();
