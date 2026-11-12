import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { PublishResult } from './types.js';

export function isGhAuthenticated(): boolean {
  try {
    execFileSync('gh', ['auth', 'status'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export async function shortenUrl(longUrl: string): Promise<string> {
  try {
    const endpoint = `https://is.gd/create.php?format=simple&url=${encodeURIComponent(longUrl)}`;
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return longUrl;
    const text = (await res.text()).trim();
    return text.startsWith('http') ? text : longUrl;
  } catch {
    return longUrl;
  }
}

export async function publishGist(
  shPath: string,
  ps1Path: string,
  description = 'Terminal Wishes Dispatch'
): Promise<PublishResult> {
  if (!fs.existsSync(shPath) || !fs.existsSync(ps1Path)) {
    throw new Error('Compiled .sh or .ps1 artifact not found. Run build first.');
  }

  const out = execFileSync(
    'gh',
    ['gist', 'create', shPath, ps1Path, '-d', description],
    { encoding: 'utf8' }
  ).trim();

  const match = out.match(/https:\/\/gist\.github\.com\/(?:([^/]+)\/)?([a-f0-9]+)/);
  if (!match) {
    throw new Error(`Could not parse Gist URL from gh output: ${out}`);
  }

  let username = match[1];
  const gistId = match[2];

  if (!username) {
    username = execFileSync('gh', ['api', 'user', '--jq', '.login'], { encoding: 'utf8' }).trim() || 'anonymous';
  }

  const shName = path.basename(shPath);
  const ps1Name = path.basename(ps1Path);
  const rawBase = `https://gist.githubusercontent.com/${username}/${gistId}/raw`;
  const shRawUrl = `${rawBase}/${shName}`;
  const ps1RawUrl = `${rawBase}/${ps1Name}`;

  const [shShortUrl, ps1ShortUrl] = await Promise.all([
    shortenUrl(shRawUrl),
    shortenUrl(ps1RawUrl),
  ]);

  return {
    gistUrl: out,
    gistId,
    username,
    shRawUrl,
    ps1RawUrl,
    shShortUrl,
    ps1ShortUrl,
    unixCommand: `curl -sL ${shShortUrl} | bash`,
    unixDirectCommand: `curl -sL ${shRawUrl} | bash`,
    windowsCommand: `irm ${ps1ShortUrl} | iex`,
    windowsDirectCommand: `irm ${ps1RawUrl} | iex`,
  };
}

export function burnGist(gistIdOrUrl: string): boolean {
  const match = gistIdOrUrl.match(/([a-f0-9]{20,32})/);
  const gistId = match ? match[1] : gistIdOrUrl.trim();
  try {
    execFileSync('gh', ['gist', 'delete', gistId], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}
