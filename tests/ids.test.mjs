import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(raiz, 'escolher.js'), 'utf8') + fs.readFileSync(path.join(raiz, 'sorteios.js'), 'utf8');
const ESPERADAS = ['inicio','simulador','jogo-de-7','por-que','escolher','resultados','precos','sorteios-dezenas','sorteios-jogos'];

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

test('Jogo de 7: equação, botão de repetir oculto e destaque tipográfico dos bilhetes', () => {
  assert.ok(html.includes('id="seteEq"'), 'id seteEq');
  assert.ok(html.includes('id="seteDeNovo"'), 'id seteDeNovo');
  assert.ok(/id="seteDeNovo"[^>]*\bhidden\b|\bhidden\b[^>]*id="seteDeNovo"/.test(html), 'seteDeNovo começa hidden');
  assert.ok(html.includes('7 jogos × R$ 6 = R$ 42 · 1 em 7.151.980'), 'texto da equação');
  assert.ok(/class="[^"]*\bdestaque-tipo\b[^"]*"[^>]*>\s*50\.063\.860 bilhetes\s*</.test(html), 'destaque-tipo com 50.063.860 bilhetes');
});

test('o texto das abas não usa mais "esquerda"/"direita"', () => {
  assert.ok(!/esquerda|direita/i.test(html));
});

test('estilo.css não tem mais a seção LEGADO', () => {
  const css = fs.readFileSync(path.join(raiz, 'estilo.css'), 'utf8');
  assert.ok(!css.includes('LEGADO'));
});

test('Preços: a linha do maior volante usa tr.chave e a tabela usa .tabela', () => {
  assert.ok(!/class="\$\{n===nm\?'hl'/.test(html) && html.includes("n===nm?'chave'"), 'template de render()');
  assert.ok(/<table class="tabela">\s*<thead><tr><th>Números/.test(html), 'tabela de preços com .tabela');
});
