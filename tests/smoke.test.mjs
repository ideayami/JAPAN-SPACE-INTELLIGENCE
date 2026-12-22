import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
const categories = readFileSync(new URL('../src/categories.ts', import.meta.url), 'utf8');
test('確認状態と未確認の区別表示がある', () => {
  assert.match(main, /公式情報で確認/);
  assert.match(main, /未確認/);
  assert.match(main, /未確定の打ち上げ予定を確定/);
});
test('公式情報源リンクがある', () => {
  assert.match(categories, /jaxa\.jp/);
  assert.match(categories, /cao\.go\.jp|meti\.go\.jp/);
});
test('公開サイトにGit情報がない', () => {
  assert.doesNotMatch(main, /github/i);
  assert.doesNotMatch(categories, /github/i);
});
test('カテゴリ137件と地域47件がある', () => {
  assert.equal((categories.match(/"sourceUrl"/g) ?? []).length, 137);
  assert.equal((categories.match(/"prefecture"/g) ?? []).length, 47);
});
test('実データJSONが収録され件数が一致する', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/data/data-manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.totalCount, 4658);
  let sum = 0;
  for (const ds of manifest.datasets) {
    let count = 0;
    for (const file of ds.files) {
      assert.ok(existsSync(new URL(`../public/data/${file}`, import.meta.url)), file);
      const d = JSON.parse(readFileSync(new URL(`../public/data/${file}`, import.meta.url), 'utf8'));
      count += d.rows.length;
    }
    assert.equal(count, ds.count, ds.id);
    sum += count;
  }
  assert.equal(sum, manifest.totalCount);
});
test('集計分析とCSV保存がある', () => {
  assert.match(main, /日本登録物体の集計分析/);
  assert.match(main, /絞り込み結果をCSVで保存/);
  assert.match(main, /公表値の集計/);
});

test('実データ横断検索がある', () => {
  assert.match(main, /実データ横断検索/);
  assert.match(main, /横断検索結果/);
});

test('集計拡充と横断検索CSV・目次がある', () => {
  assert.match(main, /遠地点高度帯別/);
  assert.match(main, /運用状態コード別/);
  assert.match(main, /横断検索結果をCSVで保存/);
  assert.match(main, /データセット目次/);
});
