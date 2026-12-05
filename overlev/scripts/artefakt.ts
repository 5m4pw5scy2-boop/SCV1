/**
 * Bygger spelet till en enda fristående HTML-fil, dist-artefakt/index.html,
 * med JavaScript, CSS, typsnitt och ikon inbakade. Filen kan öppnas direkt i
 * webbläsaren eller publiceras som en artefakt på claude.ai.
 *
 *   npm run artefakt
 */
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'vite';

const OUT = 'dist-artefakt';

await build({
  base: './',
  logLevel: 'warn',
  build: {
    outDir: OUT,
    emptyOutDir: true,
    copyPublicDir: false,
    cssCodeSplit: false,
    modulePreload: false,
    // Typsnitten blir data:-adresser i CSS:en.
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 2_000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});

const assets = join(OUT, 'assets');
const files = readdirSync(assets);
const js = files.filter((f) => f.endsWith('.js'));
const css = files.filter((f) => f.endsWith('.css'));
if (js.length !== 1) throw new Error(`Väntade en JS-fil, fick ${js.join(', ')}`);

let html = readFileSync(join(OUT, 'index.html'), 'utf8');
const script = readFileSync(join(assets, js[0]), 'utf8').replace(/<\/script/gi, '<\\/script');
const style = css.map((f) => readFileSync(join(assets, f), 'utf8')).join('\n');
const icon = readFileSync('public/favicon.svg', 'utf8');

html = html
  .replace(/<script type="module"[^>]*src="[^"]+"><\/script>\s*/, '')
  .replace(/<link rel="stylesheet"[^>]*>\s*/g, '')
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}" type="image/svg+xml" />`)
  .replace('</head>', () => `  <style>\n${style}\n</style>\n  </head>`)
  .replace('</body>', () => `  <script type="module">\n${script}\n</script>\n  </body>`);

rmSync(assets, { recursive: true });
writeFileSync(join(OUT, 'index.html'), html);
console.log(`${OUT}/index.html: ${(Buffer.byteLength(html) / 1024).toFixed(0)} kB`);
