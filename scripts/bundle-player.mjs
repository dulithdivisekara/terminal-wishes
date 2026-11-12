import esbuild from 'esbuild';
import fs from 'node:fs';
import zlib from 'node:zlib';

const stubDevtoolsPlugin = {
  name: 'stub-devtools',
  setup(build) {
    build.onResolve({ filter: /^react-devtools-core$/ }, () => ({
      path: 'react-devtools-core',
      namespace: 'stub-devtools',
    }));
    build.onLoad({ filter: /.*/, namespace: 'stub-devtools' }, () => ({
      contents: 'export default {};',
      loader: 'js',
    }));
  },
};

await esbuild.build({
  entryPoints: ['src/player/entry.tsx'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  minify: true,
  outfile: 'dist/ink_player.mjs',
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
  plugins: [stubDevtoolsPlugin],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const raw = fs.readFileSync('dist/ink_player.mjs');
const gz = zlib.gzipSync(raw, { level: 9 });
fs.writeFileSync('dist/ink_player.mjs.gz', gz);
console.log(`Bundled dist/ink_player.mjs: ${(raw.length / 1024).toFixed(1)} KB (gzipped: ${(gz.length / 1024).toFixed(1)} KB)`);
