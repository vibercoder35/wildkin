import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {
  evaluateInitialJsBudget,
  extractInitialJsPaths,
  formatInitialJsBudget,
  INITIAL_JS_BUDGET,
} from './scripts/bundle-budget.ts';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

interface DistFile {
  /** Path relative to dist, always with forward slashes. */
  rel: string;
  /** Absolute path on disk. */
  full: string;
  size: number;
}

function walkDist(dir: string, base = dir): DistFile[] {
  const files: DistFile[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkDist(full, base));
    } else if (entry.isFile()) {
      const relPath = relative(base, full).split(sep).join('/');
      files.push({ rel: relPath, full, size: statSync(full).size });
    }
  }
  return files;
}

/**
 * After Vite writes `dist/`, scan every emitted file (HTML, CSS, JS, fonts,
 * manifest, icons) and generate `dist/sw.js` from `public/sw.template.js`
 * with a complete, versioned precache manifest.
 */
function offlinePrecachePlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'wildkin-offline-precache',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const distDir = resolve(projectRoot, outDir);
      if (!existsSync(distDir)) return;
      if (!existsSync(join(distDir, 'index.html'))) {
        this.warn('dist/index.html was not emitted; skipping sw.js generation.');
        return;
      }

      const templatePath = resolve(projectRoot, 'public/sw.template.js');
      if (!existsSync(templatePath)) {
        this.error('Missing public/sw.template.js — cannot generate the service worker.');
        return;
      }

      // The template is copied from public/ by Vite but is not a runtime asset.
      const templateCopy = join(distDir, 'sw.template.js');
      if (existsSync(templateCopy)) unlinkSync(templateCopy);

      const files = walkDist(distDir)
        .filter((file) => file.rel !== 'sw.js' && file.rel !== 'sw.template.js')
        .sort((a, b) => a.rel.localeCompare(b.rel));

      const urls = files.map((file) => `/${file.rel}`);
      // Use replaceAll: the template's header comment also mentions both placeholders.
      const template = readFileSync(templatePath, 'utf8');
      const fingerprint = createHash('sha256')
        .update(files.map((file) => `${file.rel}:${file.size}`).join('|'))
        .update(template)
        .digest('hex')
        .slice(0, 12);

      const generated = template
        .replaceAll('__CACHE_VERSION__', fingerprint)
        .replaceAll('__PRECACHE_MANIFEST__', JSON.stringify(urls));

      writeFileSync(join(distDir, 'sw.js'), generated, 'utf8');
      console.log(`[pwa] sw.js precaches ${urls.length} files (version ${fingerprint})`);
    },
  };
}

/**
 * After Vite writes `dist/`, measure the entry script and modulepreload JS
 * referenced by index.html and fail the build when it grows past the budget.
 */
function initialJsBudgetPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'wildkin-initial-js-budget',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const distDir = resolve(projectRoot, outDir);
      const htmlPath = join(distDir, 'index.html');
      if (!existsSync(htmlPath)) return;

      const paths = extractInitialJsPaths(readFileSync(htmlPath, 'utf8'));
      const missing: string[] = [];
      const assets = paths.map((rel) => {
        const full = join(distDir, rel);
        if (!existsSync(full)) {
          missing.push(rel);
          return { path: rel, rawBytes: 0, gzipBytes: 0 };
        }
        const buffer = readFileSync(full);
        return { path: rel, rawBytes: buffer.length, gzipBytes: gzipSync(buffer, { level: 9 }).length };
      });
      if (missing.length > 0) {
        this.error(`Initial JS budget could not find build output: ${missing.join(', ')}`);
        return;
      }

      const result = evaluateInitialJsBudget(assets, INITIAL_JS_BUDGET);
      console.log(
        formatInitialJsBudget(result)
          .split('\n')
          .map((line) => `[budget] ${line}`)
          .join('\n'),
      );
      if (!result.ok) {
        this.error(`Initial JS bundle budget exceeded.\n${formatInitialJsBudget(result)}`);
      }
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), initialJsBudgetPlugin(), offlinePrecachePlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
});
