// Builds the extension. Chrome runs manifest content scripts as classic scripts,
// which cannot use `import`, so each one is bundled on its own as an IIFE.
// The popup and the background service worker are ES modules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { API_BASE_URL } from './apiUrl.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const alias = { '@shared': path.resolve(root, '../shared') };
const contentScripts = ['greenhouse', 'lever', 'ashby', 'workday'];

await build({ root, configFile: path.resolve(root, 'vite.config.ts'), logLevel: 'warn' });

for (const name of contentScripts) {
  await build({
    root,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    resolve: { alias },
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      lib: {
        entry: path.resolve(root, `src/content/${name}.ts`),
        formats: ['iife'],
        name: `AutoApply_${name}`,
        fileName: () => `content-${name}.js`,
      },
    },
  });
}
// Chrome only lets the extension call the API if its origin is in host_permissions.
const manifestPath = path.resolve(root, 'dist/manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const apiOrigin = `${new URL(API_BASE_URL).origin}/*`;
manifest.host_permissions = [
  ...manifest.host_permissions.filter((p) => !p.startsWith('http://localhost:8080')),
  apiOrigin,
];
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`extension built to dist/ (API ${API_BASE_URL})`);
