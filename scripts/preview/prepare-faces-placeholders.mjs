// 効果の式の部品のうち、UI スプライトにまだ無い原稿の絵（014 §1。別の担当が icons.ai から切り出している最中）の代用品を用意する。
// 試作 `build/design-notes/mock/i/*.png`（Git 管理外。メインの作業ツリーの build/）を `scripts/preview/out/mock-icons/`（.gitignore 済み）へ写す。
// 試作が無ければ何もしない（一覧のプレビューは、その部品を空けたまま出す）。UI スプライトに入ったら、このスクリプトは要らない。
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** @returns {Promise<number>} 写したファイルの数 */
export async function prepareFacesPlaceholders() {
  let common;
  try {
    common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: here, encoding: 'utf8' }).trim();
  } catch {
    return 0;
  }
  const from = path.resolve(common, '..', 'build', 'design-notes', 'mock', 'i');
  const to = path.join(here, 'out', 'mock-icons');
  let names;
  try {
    names = (await readdir(from)).filter((n) => n.endsWith('.png'));
  } catch {
    return 0;
  }
  await mkdir(to, { recursive: true });
  for (const name of names) {
    await copyFile(path.join(from, name), path.join(to, name));
  }
  return names.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`${await prepareFacesPlaceholders()} 個の代用の画像を scripts/preview/out/mock-icons/ に写しました`);
}
