import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export interface DeployResult {
  domain: string;
  unixCommand: string;
  windowsCommand: string;
  webUrl: string;
}

export function deployCloudflareWorker(
  wishName: string,
  domain = 'pinky.dulith.me'
): DeployResult {
  execFileSync('node', ['scripts/build-worker.mjs', wishName], { stdio: 'inherit' });

  const wranglerToml = path.join('cloudflare', 'wrangler.toml');
  const content = `name = "terminal-wishes-${wishName.replace(/[^a-z0-9-]/gi, '-').toLowerCase()}"
main = "worker.js"
compatibility_date = "2026-11-01"

routes = [
  { pattern = "${domain}", custom_domain = true }
]
`;
  fs.writeFileSync(wranglerToml, content, 'utf8');

  execFileSync('npx', ['--yes', 'wrangler', 'deploy', '--config', wranglerToml], {
    stdio: 'inherit',
  });

  return {
    domain,
    unixCommand: `curl -sL https://${domain} | bash`,
    windowsCommand: `irm https://${domain} | iex`,
    webUrl: `https://${domain}`,
  };
}
