import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(raiz, 'escolher.js'), 'utf8');
const ESPERADAS = ['simulador','jogo-de-7','por-que','escolher','resultados','precos'];

test('todo id citado no JS existe exatamente 1 vez no HTML', () => {
  const ids = new Set();
  for (const src of [html, js]) {
    for (const m of src.matchAll(/\$\(\s*(['"])([^'"]+)\1\s*\)|getElementById\(\s*(['"])([^'"]+)\3\s*\)/g)) ids.add(m[2] || m[4]);
  }
  assert.ok(ids.size > 20, 'ids extraídos: ' + ids.size);
  for (const id of ids) {
    const n = html.split(' id="' + id + '"').length - 1;
    assert.strictEqual(n, 1, `id "${id}" aparece ${n}x`);
  }
});

test('data-tab são exatamente as abas esperadas e iguais a TABS', () => {
  const tabs = [...html.matchAll(/data-tab="([^"]+)"/g)].map(m => m[1]);
  assert.deepStrictEqual([...new Set(tabs)].sort(), [...ESPERADAS].sort());
  const arr = html.match(/const TABS = \[([^\]]*)\]/)[1].split(',').map(s => s.trim().replace(/['"]/g, ''));
  assert.deepStrictEqual(arr, ESPERADAS);
});

test('todo href="#..." interno aponta para uma aba', () => {
  const hrefs = [...html.matchAll(/href="#([^"]*)"/g)].map(m => m[1]);
  for (const h of hrefs) assert.ok(ESPERADAS.includes(h), 'href #' + h);
});
