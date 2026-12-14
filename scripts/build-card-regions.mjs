// card-regions.js（画面で文字・アイコンを重ねる領域）を、scripts/card-faces/data/ の定数から書く（仕様書 012 §13.4）。
// data/ は不要。npm run build:card-faces の最後にも呼ばれる。
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRegions, renderModule } from './lib/card-regions-spec.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA = path.join(ROOT, 'scripts/card-faces/data');
export const OUT = path.join(ROOT, 'src/modules/js/cards/card-regions.js');

export async function loadInputs() {
  const layout = JSON.parse(await readFile(path.join(DATA, 'layout.json'), 'utf8'));
  const measured = JSON.parse(await readFile(path.join(DATA, 'measured.json'), 'utf8'));
  return { layout, measured };
}

export async function renderRegions() {
  const { layout, measured } = await loadInputs();
  return renderModule(buildRegions(layout, measured));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = await renderRegions();
  await writeFile(OUT, text);
  console.log(`書いた: ${path.relative(ROOT, OUT)}`);
}
