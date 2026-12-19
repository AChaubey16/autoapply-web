// Builds the extension. Chrome runs manifest content scripts as classic scripts,
// which cannot use `import`, so each one is bundled on its own as an IIFE.
// The popup and the background service worker are ES modules.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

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
console.log('extension built to dist/');
