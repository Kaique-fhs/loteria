import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { Math, Float64Array, Uint8Array, Set, Array, String };
ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(raiz, 'sorteios.js'), 'utf8'), ctx);
const S = ctx.Sorteios;

test('curva das 60 dezenas bate com a apresentação: 18 ≈ 0%, 43 ≈ 51%, 68 ≈ 95%', () => {
  assert.ok(S.probTodas(9) === 0, 'com 9 sorteios (54 bolas) é impossível');
  assert.ok(S.probTodas(18) < 1e-5);
  assert.ok(Math.abs(S.probTodas(43) - 0.5132) < 0.001, String(S.probTodas(43)));
  assert.ok(Math.abs(S.probTodas(68) - 0.9545) < 0.001, String(S.probTodas(68)));
  const d = S.distribDistintas(30);
  assert.ok(Math.abs(d.reduce((a, b) => a + b, 0) - 1) < 1e-12, 'distribuição soma 1');
});

test('esperado de dezenas de fora: 60 × (54/60)^n', () => {
  assert.strictEqual(S.esperadoNunca(0), 60);
  assert.ok(Math.abs(S.esperadoNunca(18) - 60 * Math.pow(0.9, 18)) < 1e-12);
});

test('sortearSeis devolve 6 dezenas distintas de 1 a 60 em ordem', () => {
  let semente = 1;
  const rng = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };
  for (let i = 0; i < 500; i++) {
    const j = S.sortearSeis(rng);
    assert.strictEqual(j.length, 6);
    assert.strictEqual(new Set(j).size, 6);
    assert.ok(j.every((x, k) => x >= 1 && x <= 60 && (k === 0 || x > j[k - 1])));
  }
});

test('posição e jogo são inversos: 01-06 é o 0 e 55-60 é o último', () => {
  assert.strictEqual(S.posicao([1, 2, 3, 4, 5, 6]), 0);
  assert.strictEqual(S.posicao([55, 56, 57, 58, 59, 60]), S.COMB - 1);
  for (const r of [0, 1, 12345, 25000000, S.COMB - 1]) assert.strictEqual(S.posicao(S.jogoDaPosicao(r)), r);
  assert.deepStrictEqual([...S.jogoDaPosicao(0)], [1, 2, 3, 4, 5, 6]);
});

test('Poisson com um sorteio por jogo: 36,8% nunca saem; grupos somam 1', () => {
  const p = S.poisson(1, 5);
  assert.ok(Math.abs(p[0] - Math.exp(-1)) < 1e-12);
  assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-12);
  assert.strictEqual(p.length, 6);
});

test('histograma conta grupos, junta o último e acha o jogo que mais saiu', () => {
  const h = S.histograma(Uint8Array.from([0, 1, 0, 7, 2, 5, 1]), 5);
  assert.deepStrictEqual([...h.grupos], [2, 2, 1, 0, 0, 2]);
  assert.strictEqual(h.max, 7);
  assert.strictEqual(h.posMax, 3);
});
