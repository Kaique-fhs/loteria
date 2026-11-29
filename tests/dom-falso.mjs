// DOM falso mínimo para executar o script do simulador (index.html) sem navegador.
import fs from 'node:fs';
import vm from 'node:vm';

export const IDS_SAIDA = ['lJogos','lComb','lComb2','lSena','lQuina','lQuadra','lPacote','lTroco',
  'rJogos','rDesc','rComb','rSena','rQuina','rQuadra','rPacote','rTroco',
  'tJl','tJr','tJd','dComb','dSena','dQuina','dQuadra','dPacote','dTroco',
  'vMain','vText','tabela','tPreco'];

function elemento(valorInicial = '') {
  const el = {
    _t: '', _h: '',
    get textContent() { return el._t; }, set textContent(v) { el._t = String(v); el._h = ''; },
    get innerHTML() { return el._h; }, set innerHTML(v) { el._h = String(v); el._t = ''; },
    value: valorInicial, hidden: false,
    style: {}, dataset: {}, children: [], offsetTop: 0, className: '',
    classList: {
      add() {}, remove() {}, toggle() {}, contains() { return false; },
    },
    appendChild(c) { el.children.push(c); return c; },
    setAttribute() {}, removeAttribute() {}, addEventListener() {},
    scrollIntoView() {}, getBoundingClientRect() { return { top: 0 }; },
  };
  return el;
}

export function carregarSimulador(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('script do simulador não encontrado');
  const elementos = new Map();
  const getById = id => {
    if (!elementos.has(id)) {
      const re = new RegExp(`id="${id}"[^>]*? value="([^"]*)"`);
      const mm = html.match(re);
      elementos.set(id, elemento(mm ? mm[1] : ''));
    }
    return elementos.get(id);
  };
  const document = {
    getElementById: getById,
    querySelectorAll: () => [],
    querySelector: () => null,
    createElement: () => elemento(),
  };
  const window = { addEventListener() {}, scrollY: 0, scrollTo() {} };
  const ctx = vm.createContext({ document, window, location: { hash: '' }, Math, console });
  const valoresIniciais = { valor: getById('valor').value, preco: getById('preco').value };
  vm.runInContext(m[1] + '\n;globalThis.__render = render;', ctx);
  return {
    valorInicial(id) { return valoresIniciais[id]; },
    definirValor(v, preco) {
      getById('valor').value = v;
      if (preco !== undefined) getById('preco').value = preco;
      ctx.__render();
    },
    saida() {
      const o = {};
      for (const id of IDS_SAIDA) { const e = getById(id); o[id] = { text: e.textContent, html: e.innerHTML }; }
      return o;
    },
  };
}
