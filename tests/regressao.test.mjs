import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { carregarSimulador, IDS_SAIDA } from './dom-falso.mjs';
import { hashResolver } from './gerar-baseline.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseline = JSON.parse(fs.readFileSync(path.join(raiz, 'tests', 'baseline.json'), 'utf8'));

// ids cujo texto mudou de propósito na Task 3 (comparados por asserts próprios, não pelo baseline)
const MUDARAM = ['dQuina', 'dQuadra', 'dPacote', 'tJd', 'vText', 'vMain'];

for (const caso of Object.keys(baseline).filter(c => c !== 'resolver')) {
  test('saídas do simulador iguais ao baseline: ' + caso, () => {
    const [v, p] = caso.split('|');
    const sim = carregarSimulador(path.join(raiz, 'index.html'));
    sim.definirValor(v, p);
    const s = sim.saida();
    for (const id of IDS_SAIDA) {
      if (MUDARAM.includes(id)) continue;
      const esperado = id === 'lComb2' ? baseline[caso].lComb : baseline[caso][id];
      if (id === 'tabela') {
        // a linha destacada mudou de classe (tr.hl vira tr.chave): compara só o texto das células
        const semMarcas = h => h.replace(/<[^>]*>/g, '|');
        assert.strictEqual(s[id].text, esperado.text, id);
        assert.strictEqual(semMarcas(s[id].html), semMarcas(esperado.html), id);
        continue;
      }
      assert.deepStrictEqual(s[id], esperado, id);
    }
    for (const id of IDS_SAIDA) {
      assert.ok(!/Esquerda|Direita|esquerda|direita/.test(s[id].html + s[id].text), id + ' ainda cita esquerda/direita');
    }
  });
}

function saidaDe(v, p) {
  const sim = carregarSimulador(path.join(raiz, 'index.html'));
  sim.definirValor(v, p);
  return sim.saida();
}

test('textos novos: Simples e Grandes no lugar de esquerda e direita', () => {
  for (const caso of ['42|6', '1.000|6', '250.000|6', '50.000.000|6', '1.000|4,5']) {
    const [v, p] = caso.split('|');
    const s = saidaDe(v, p);
    for (const id of ['dQuina', 'dQuadra']) {
      assert.ok(s[id].html.includes('Simples'), caso + ' ' + id);
      assert.ok(!s[id].html.includes('Esquerda'), caso + ' ' + id);
    }
    assert.ok(s.dPacote.html.includes('<span class="gr">Grandes</span>'), caso);
    assert.ok(s.dPacote.html.includes('mais prêmios'), caso);
    assert.ok(s.vText.html.includes('a opção simples tem mais chance de ganhar <i>algum</i> prêmio, e a grande, se acertar a sena'), caso);
  }
  assert.ok(saidaDe('1.000', '6').tJd.html.includes('155 jogos a menos nos grandes'));
});

test('vMain mostra só o número quando há jogos e a instrução quando não há', () => {
  for (const caso of ['42|6', '1.000|6', '250.000|6', '50.000.000|6', '1.000|4,5']) {
    const [v, p] = caso.split('|');
    assert.strictEqual(saidaDe(v, p).vMain.html, '0%', caso);
  }
  assert.strictEqual(saidaDe('0', '6').vMain.text, 'Digite um valor a partir de R$ 6,00');
  assert.strictEqual(saidaDe('3', '6').vMain.text, 'Digite um valor a partir de R$ 6,00');
  assert.strictEqual(saidaDe('3', '4.5').vMain.text, 'Digite um valor a partir de R$ 4,50');
});

test('lComb e lComb2 mostram o mesmo número', () => {
  const s = saidaDe('1.000', '6');
  assert.deepStrictEqual(s.lComb2, s.lComb);
  assert.strictEqual(s.lComb.text, '166');
});

test('resolver de escolher.js não mudou', () => {
  assert.strictEqual(hashResolver(), baseline.resolver);
});

test('value inicial vem do atributo HTML', () => {
  const sim = carregarSimulador(path.join(raiz, 'index.html'));
  assert.strictEqual(sim.valorInicial('valor'), '1.000');
  assert.strictEqual(sim.valorInicial('preco'), '6');
});
