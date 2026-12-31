/**
 * Initial JavaScript bundle budget helpers.
 *
 * The build reads dist/index.html, collects the entry module script and every
 * modulepreload JS link, sums their raw and gzip sizes, and fails if the start
 * payload grows past the budget.
 */

export interface InitialJsAsset {
  /** Path relative to dist, e.g. "assets/index-abc123.js". */
  path: string;
  rawBytes: number;
  gzipBytes: number;
}

export interface InitialJsBudget {
  maxRawBytes: number;
  maxGzipBytes: number;
}

export interface BundleBudgetResult {
  ok: boolean;
  assets: InitialJsAsset[];
  totalRawBytes: number;
  totalGzipBytes: number;
  budget: InitialJsBudget;
  failures: string[];
}

/**
 * Initial payload limits. Keep ~10-15% headroom above the measured post-split
 * initial JS so meaningful regressions fail the build without blocking small edits.
 */
export const INITIAL_JS_BUDGET: InitialJsBudget = {
  // Measured after code-splitting: ~935 kB raw / ~245 kB gzip.
  maxRawBytes: 1_050_000,
  maxGzipBytes: 280_000,
};

/** Pull JS paths out of script[src] and link[rel=modulepreload][href] tags. */
export function extractInitialJsPaths(html: string): string[] {
  const found: string[] = [];
  const add = (raw: string | undefined) => {
    if (!raw) return;
    let value = raw.trim();
    if (!value) return;
    // Ignore remote or data URLs; the initial payload is local build output.
    if (/^(?:[a-z]+:)?\/\//i.test(value) || value.startsWith('data:')) return;
    value = value.split(/[?#]/, 1)[0];
    if (!/\.js$/i.test(value)) return;
    value = value.replace(/^\.?\//, '');
    if (!value || found.includes(value)) return;
    found.push(value);
  };

  const tagRe = /<(script|link)\b[^>]*>/gi;
  let match: RegExpExecArray | null = tagRe.exec(html);
  while (match) {
    const tag = match[0];
    const name = match[1].toLowerCase();
    if (name === 'script') {
      const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(tag);
      if (src) add(src[1]);
    } else {
      const rel = /\brel\s*=\s*["']([^"']+)["']/i.exec(tag);
      const isModulePreload = rel ? rel[1].split(/\s+/).some((part) => part.toLowerCase() === 'modulepreload') : false;
      if (isModulePreload) {
        const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag);
        if (href) add(href[1]);
      }
    }
    match = tagRe.exec(html);
  }
  return found;
}

export function evaluateInitialJsBudget(assets: InitialJsAsset[], budget: InitialJsBudget): BundleBudgetResult {
  const totalRawBytes = assets.reduce((sum, asset) => sum + Math.max(0, asset.rawBytes), 0);
  const totalGzipBytes = assets.reduce((sum, asset) => sum + Math.max(0, asset.gzipBytes), 0);
  const failures: string[] = [];
  if (totalRawBytes > budget.maxRawBytes) {
    failures.push(`raw ${formatKb(totalRawBytes)} is over the ${formatKb(budget.maxRawBytes)} budget`);
  }
  if (totalGzipBytes > budget.maxGzipBytes) {
    failures.push(`gzip ${formatKb(totalGzipBytes)} is over the ${formatKb(budget.maxGzipBytes)} budget`);
  }
  if (assets.length === 0) failures.push('no initial JS assets were found');
  return {
    ok: failures.length === 0,
    assets,
    totalRawBytes,
    totalGzipBytes,
    budget,
    failures,
  };
}

function formatKb(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} kB`;
}

/** Human-readable report for build logs and tests. */
export function formatInitialJsBudget(result: BundleBudgetResult): string {
  const fileList = result.assets.map((asset) => `${asset.path} (${formatKb(asset.rawBytes)} raw)`).join(', ');
  const status = result.ok ? 'PASS' : 'FAIL';
  const lines = [
    `Initial JS (${result.assets.length} file${result.assets.length === 1 ? '' : 's'}): ${formatKb(result.totalRawBytes)} raw / ${formatKb(result.totalGzipBytes)} gzip`,
    `Budget: ${formatKb(result.budget.maxRawBytes)} raw / ${formatKb(result.budget.maxGzipBytes)} gzip — ${status}`,
  ];
  if (fileList) lines.push(`Files: ${fileList}`);
  for (const failure of result.failures) lines.push(`  - ${failure}`);
  return lines.join('\n');
}
