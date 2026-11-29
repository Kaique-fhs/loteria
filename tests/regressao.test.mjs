import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { carregarSimulador, IDS_SAIDA } from './dom-falso.mjs';
import { hashResolver } from './gerar-baseline.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseline = JSON.parse(fs.readFileSync(path.join(raiz, 'tests', 'baseline.json'), 'utf8'));

for (const caso of Object.keys(baseline).filter(c => c !== 'resolver')) {
  test('saídas do simulador iguais ao baseline: ' + caso, () => {
    const [v, p] = caso.split('|');
    const sim = carregarSimulador(path.join(raiz, 'index.html'));
    sim.definirValor(v, p);
    const s = sim.saida();
    for (const id of IDS_SAIDA) assert.deepStrictEqual(s[id], baseline[caso][id], id);
  });
}

test('resolver de escolher.js não mudou', () => {
  assert.strictEqual(hashResolver(), baseline.resolver);
});

test('value inicial vem do atributo HTML', () => {
  const sim = carregarSimulador(path.join(raiz, 'index.html'));
  assert.strictEqual(sim.valorInicial('valor'), '1.000');
  assert.strictEqual(sim.valorInicial('preco'), '6');
});
