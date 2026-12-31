import { describe, expect, it } from 'vitest';
import {
  evaluateInitialJsBudget,
  extractInitialJsPaths,
  formatInitialJsBudget,
  INITIAL_JS_BUDGET,
  type InitialJsAsset,
} from '../scripts/bundle-budget';

function asset(path: string, rawBytes: number, gzipBytes: number): InitialJsAsset {
  return { path, rawBytes, gzipBytes };
}

describe('initial JS bundle budget helpers', () => {
  it('extracts entry scripts and modulepreload JS from index.html', () => {
    const html = `<!doctype html>
      <html><head>
        <script type="module" crossorigin src="/assets/index-abc123.js"></script>
        <link rel="modulepreload" crossorigin href="/assets/vendor-def456.js">
        <link rel="modulepreload" href="./assets/extra-ghi789.js?rev=1">
        <link rel="modulepreload" href="/assets/index-abc123.js">
        <link rel="stylesheet" href="/assets/index-style.css">
        <link rel="preload" as="font" href="/assets/font.woff2">
        <script src="https://cdn.example.com/analytics.js"></script>
      </head><body><script src="/assets/not-module.js#hash"></script></body></html>`;
    const paths = extractInitialJsPaths(html);
    expect(paths).toEqual([
      'assets/index-abc123.js',
      'assets/vendor-def456.js',
      'assets/extra-ghi789.js',
      'assets/not-module.js',
    ]);
  });

  it('returns no paths when the HTML has no local JS', () => {
    expect(extractInitialJsPaths('<html><head><link rel="stylesheet" href="/assets/app.css"></head></html>')).toEqual([]);
  });

  it('passes when raw and gzip sizes are inside the budget', () => {
    const result = evaluateInitialJsBudget(
      [asset('assets/index.js', 100_000, 30_000), asset('assets/feature.js', 50_000, 15_000)],
      { maxRawBytes: 200_000, maxGzipBytes: 60_000 },
    );
    expect(result.ok).toBe(true);
    expect(result.totalRawBytes).toBe(150_000);
    expect(result.totalGzipBytes).toBe(45_000);
    expect(result.failures).toEqual([]);
    expect(formatInitialJsBudget(result)).toContain('PASS');
    expect(formatInitialJsBudget(result)).toContain('150.0 kB raw / 45.0 kB gzip');
    expect(formatInitialJsBudget(result)).toContain('assets/index.js');
  });

  it('fails when the raw budget is exceeded', () => {
    const result = evaluateInitialJsBudget([asset('assets/index.js', 250_000, 40_000)], {
      maxRawBytes: 200_000,
      maxGzipBytes: 100_000,
    });
    expect(result.ok).toBe(false);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toContain('raw');
    expect(formatInitialJsBudget(result)).toContain('FAIL');
  });

  it('fails when the gzip budget is exceeded', () => {
    const result = evaluateInitialJsBudget([asset('assets/index.js', 100_000, 80_000)], {
      maxRawBytes: 200_000,
      maxGzipBytes: 60_000,
    });
    expect(result.ok).toBe(false);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toContain('gzip');
  });

  it('fails when no initial JS assets are found', () => {
    const result = evaluateInitialJsBudget([], { maxRawBytes: 1, maxGzipBytes: 1 });
    expect(result.ok).toBe(false);
    expect(result.failures[0]).toContain('no initial JS assets');
  });

  it('ships a positive, sane budget', () => {
    expect(INITIAL_JS_BUDGET.maxRawBytes).toBeGreaterThan(100_000);
    expect(INITIAL_JS_BUDGET.maxGzipBytes).toBeGreaterThan(30_000);
    expect(INITIAL_JS_BUDGET.maxGzipBytes).toBeLessThan(INITIAL_JS_BUDGET.maxRawBytes);
    // The budget is only meaningful if a single unbounded entry bundle would fail it.
    expect(INITIAL_JS_BUDGET.maxRawBytes).toBeLessThan(1_200_000);
  });
});
