import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { WishCompiler } from './compiler.js';
import { parseWishFile } from './parser.js';

export interface DeployResult {
  domains: string[];
  portalUrl: string;
  wishDomain: string;
  unixCommand: string;
  windowsCommand: string;
  webUrl: string;
}

export function deployCloudflareWorker(
  wishName: string,
  domainArg = 'terminal-wishes.dulith.me,pinky.dulith.me'
): DeployResult {
  const parsed = domainArg
    .split(',')
    .map((d) => d.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''))
    .filter(Boolean);

  const domains = Array.from(new Set(parsed));
  if (domains.length === 0) {
    throw new Error('At least one valid Cloudflare custom domain must be provided.');
  }

  const demoWishPath = path.join('wishes', 'demo_portal.md');
  if (wishName !== 'demo_portal' && fs.existsSync(demoWishPath)) {
    const demoParsed = parseWishFile(demoWishPath);
    const demoCompiler = new WishCompiler('terminal', 'web', 'build', 'dist');
    demoCompiler.compile(demoParsed, 'demo_portal');
  }

  execFileSync('node', ['scripts/build-worker.mjs', wishName], { stdio: 'inherit' });

  const wranglerToml = path.join('cloudflare', 'wrangler.toml');
  const routeLines = domains
    .map((d) => `  { pattern = "${d}", custom_domain = true }`)
    .join(',\n');

  const content = `name = "terminal-wishes-${wishName.replace(/[^a-z0-9-]/gi, '-').toLowerCase()}"
main = "worker.js"
compatibility_date = "2026-11-01"

routes = [
${routeLines}
]
`;
  fs.writeFileSync(wranglerToml, content, 'utf8');

  execFileSync('npx', ['--yes', 'wrangler', 'deploy', '--config', wranglerToml], {
    stdio: 'inherit',
  });

  const portalDomain = domains.find((d) => d.includes('terminal-wishes')) || domains[0];
  const wishDomain = domains.find((d) => d !== portalDomain) || domains[0];
  const portalUrl = `https://${portalDomain}`;

  return {
    domains,
    portalUrl,
    wishDomain,
    unixCommand: `curl -sL https://${wishDomain} | bash`,
    windowsCommand: `irm https://${wishDomain} | iex`,
    webUrl: portalUrl,
  };
}
