import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

/**
 * Serves a throwaway copy of dist/ so the test can publish a new service worker
 * and page without touching the real build used by the other browser tests.
 */
async function startIsolatedServer(root: string): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
    const relative = pathname === '/' ? '/index.html' : pathname;
    const filePath = resolve(root, `.${relative}`);
    const insideRoot = filePath === root || filePath.startsWith(`${root}${sep}`);
    const target = insideRoot && existsSync(filePath) ? filePath : join(root, 'index.html');
    if (!insideRoot) {
      res.writeHead(403);
      res.end();
      return;
    }
    const body = readFileSync(target);
    res.writeHead(200, {
      'Content-Type': CONTENT_TYPES[extname(target).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(body);
  });
  await new Promise<void>((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolveClose) => server.close(() => resolveClose())),
  };
}

test('shows an Update now toast when a new version takes over and reloads into it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const tempRoot = mkdtempSync(join(tmpdir(), 'wildkin-update-'));
  const distRoot = resolve('dist');
  cpSync(distRoot, tempRoot, { recursive: true });
  const server = await startIsolatedServer(tempRoot);

  try {
    await page.goto(`${server.url}/`);
    await expect(page.locator('.title-screen')).toBeVisible();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

    // The first service worker install claims the page for offline play, but must not look like an update.
    await page.waitForTimeout(400);
    await expect(page.locator('.update-toast')).toHaveCount(0);

    // Keep a save across the update to prove the reload does not clear local data.
    await page.evaluate(() => localStorage.setItem('wildkin.e2e.update-marker', 'kept'));

    // Publish a new version: a changed service worker and a changed index.html for it to precache.
    const swPath = join(tempRoot, 'sw.js');
    const originalSw = readFileSync(swPath, 'utf8');
    writeFileSync(swPath, `${originalSw}\n/* e2e update ${Date.now()} */\n`, 'utf8');
    const htmlPath = join(tempRoot, 'index.html');
    const originalHtml = readFileSync(htmlPath, 'utf8');
    writeFileSync(
      htmlPath,
      originalHtml.replace('</head>', '<meta name="wildkin-e2e-version" content="2"></head>'),
      'utf8',
    );

    // Returning to the window triggers the app's own update check.
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));

    const toast = page.locator('.update-toast');
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('New version available');
    await expect(toast).toContainText('Reload to update. Your climbs are saved.');
    const updateButton = toast.getByRole('button', { name: 'Update now' });
    await expect(updateButton).toBeVisible();

    await page.evaluate(() => {
      (window as unknown as { __beforeUpdate?: boolean }).__beforeUpdate = true;
    });
    await Promise.all([page.waitForEvent('load'), updateButton.click()]);

    await expect(page.locator('.title-screen')).toBeVisible();
    await expect(page.locator('.update-toast')).toHaveCount(0);
    await expect(page.locator('meta[name="wildkin-e2e-version"]')).toHaveAttribute('content', '2');
    expect(await page.evaluate(() => (window as unknown as { __beforeUpdate?: boolean }).__beforeUpdate)).toBeUndefined();
    expect(await page.evaluate(() => localStorage.getItem('wildkin.e2e.update-marker'))).toBe('kept');
    expect(errors).toEqual([]);
  } finally {
    await server.close();
    rmSync(tempRoot, { recursive: true, force: true });
  }
});
