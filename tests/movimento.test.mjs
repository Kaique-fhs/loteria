import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizProjeto = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fonte = fs.readFileSync(path.join(raizProjeto, 'movimento.js'), 'utf8');

// Elemento falso com animate() que registra chamadas e devolve { cancel, finished }.
function el(chamadas, nome) {
  const e = {
    nome, hidden: false, style: {}, dataset: {}, _cls: new Set(),
    classList: { add: c => e._cls.add(c), remove: c => e._cls.delete(c), contains: c => e._cls.has(c) },
    animate(keyframes, opcoes) {
      const a = { el: e, keyframes, opcoes, cancelado: false, cancel() { this.cancelado = true; }, finished: Promise.resolve() };
      chamadas.push(a);
      return a;
    },
  };
  return e;
}

function montarRaiz() {
  const chamadas = [];
  const bolas = el(chamadas, 'bolas');
  const eq = el(chamadas, 'eq');
  const deNovo = el(chamadas, 'deNovo'); deNovo.hidden = true;
  const jogos = Array.from({ length: 7 }, (_, i) => {
    const j = el(chamadas, 'jogo' + i);
    j.off = el(chamadas, 'off' + i);
    j.querySelector = () => j.off;
    return j;
  });
  const raiz = el(chamadas, 'raiz');
  raiz.querySelector = sel => ({ '#seteBolas': bolas, '#seteEq': eq, '#seteDeNovo': deNovo }[sel] ?? null);
  raiz.querySelectorAll = sel => (sel === '#seteJogos .jogo' ? jogos : []);
  return { raiz, chamadas, deNovo, jogos };
}

// Carrega com readyState 'loading' e sem listeners reais: init() não roda.
function carregar(doc = { readyState: 'loading', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null }) {
  const ctx = vm.createContext({ document: doc, window: {}, console, setTimeout, clearTimeout });
  vm.runInContext(fonte, ctx);
  return ctx.Movimento;
}

const M = carregar();

test('deveRodarEntrada: só na primeira vez, sem movimento reduzido e com a capa como aba inicial', () => {
  assert.strictEqual(M.deveRodarEntrada({ jaViu: false, hash: '', reduzido: false }), true);
  assert.strictEqual(M.deveRodarEntrada({ jaViu: true, hash: '', reduzido: false }), false);
  assert.strictEqual(M.deveRodarEntrada({ jaViu: false, hash: '#escolher', reduzido: false }), false);
  assert.strictEqual(M.deveRodarEntrada({ jaViu: false, hash: '#comparacao', reduzido: false }), true);
  assert.strictEqual(M.deveRodarEntrada({ jaViu: false, hash: '', reduzido: true }), false);
  assert.strictEqual(M.deveRodarEntrada({ jaViu: false, hash: '#simulador', reduzido: false }), true);
});

test('ATRASOS_JOGO7 é a sequência do spec', () => {
  assert.deepStrictEqual([...M.ATRASOS_JOGO7], [0, 110, 210, 300, 380, 450, 510]);
});

test('tocar() duas vezes cancela todas as animações da primeira', () => {
  const { raiz, chamadas } = montarRaiz();
  const seq = M.criarSequencia(raiz, { reduzido: false });
  seq.tocar();
  const primeiras = chamadas.slice();
  assert.ok(primeiras.length >= 15, 'bolas + 7 jogos + 7 bolas de fora + equação: ' + primeiras.length);
  seq.tocar();
  assert.ok(chamadas.length > primeiras.length);
  assert.ok(primeiras.every(a => a.cancelado === true));
  assert.ok(chamadas.slice(primeiras.length).every(a => a.cancelado === false));
});

test('cancelar() cancela tudo, é idempotente e deixa a seção sem a classe de espera', () => {
  const { raiz, chamadas } = montarRaiz();
  raiz.classList.add('aguarda');
  const seq = M.criarSequencia(raiz, { reduzido: false });
  seq.tocar();
  seq.cancelar();
  seq.cancelar();
  assert.ok(chamadas.every(a => a.cancelado));
  assert.strictEqual(raiz.classList.contains('aguarda'), false);
});

test('a sequência usa os atrasos do spec e termina no estado final', () => {
  const { raiz, chamadas, jogos } = montarRaiz();
  M.criarSequencia(raiz, { reduzido: false }).tocar();
  jogos.forEach((j, i) => {
    const a = chamadas.find(c => c.el === j);
    assert.strictEqual(a.opcoes.delay, M.ATRASOS_JOGO7[i] + 400);
    assert.strictEqual(a.opcoes.duration, 360);
    assert.strictEqual(a.opcoes.fill, 'both');
    const off = chamadas.find(c => c.el === j.off);
    assert.strictEqual(off.keyframes[1].opacity, 0.45);
  });
  const bolas = chamadas.find(c => c.el.nome === 'bolas');
  assert.strictEqual(bolas.opcoes.duration, 400);
});

test('"Ver de novo" aparece ao tocar', () => {
  const { raiz, deNovo } = montarRaiz();
  M.criarSequencia(raiz, { reduzido: false }).tocar();
  assert.strictEqual(deNovo.hidden, false);
});

test('movimento reduzido: nenhuma animação com transform e "Ver de novo" fica oculto', () => {
  const { raiz, chamadas, deNovo } = montarRaiz();
  M.criarSequencia(raiz, { reduzido: true }).tocar();
  assert.ok(chamadas.every(a => !JSON.stringify(a.keyframes).includes('transform')));
  assert.strictEqual(chamadas.length, 0);
  assert.strictEqual(deNovo.hidden, true);
});

test('carregar com DOM vazio e init rodando não lança erro', () => {
  const doc = { readyState: 'complete', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
  assert.doesNotThrow(() => carregar(doc));
});

test('cancelar() antes de tocar() mantém a espera (sem quadro do estado final)', () => {
  const { raiz, chamadas } = montarRaiz();
  raiz.classList.add('aguarda');
  const seq = M.criarSequencia(raiz, { reduzido: false });
  seq.cancelar();
  assert.strictEqual(raiz.classList.contains('aguarda'), true);
  seq.tocar();
  assert.strictEqual(raiz.classList.contains('aguarda'), false);
  assert.ok(chamadas.length > 0);
});
