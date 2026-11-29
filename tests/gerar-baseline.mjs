// Gera tests/baseline.json a partir do código ATUAL. Rodar só antes de mudanças visuais.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { carregarSimulador } from './dom-falso.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CASOS = [['42','6'],['1.000','6'],['250.000','6'],['0','6'],['3','6'],['50.000.000','6'],['1.000','4,5']];

export function hashResolver() {
  const js = fs.readFileSync(path.join(raiz, 'escolher.js'), 'utf8').replace(/\r\n/g, '\n'); // CRLF do checkout no Windows não conta como mudança
  const i = js.indexOf('function resolver');
  const f = js.indexOf('// Por que não dá');
  if (i < 0 || f < 0) throw new Error('trecho do resolver não encontrado');
  return crypto.createHash('sha256').update(js.slice(i, f)).digest('hex');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = {};
  for (const [v, p] of CASOS) { const sim = carregarSimulador(path.join(raiz, 'index.html')); sim.definirValor(v, p); base[v + '|' + p] = sim.saida(); }
  base.resolver = hashResolver();
  fs.writeFileSync(path.join(raiz, 'tests', 'baseline.json'), JSON.stringify(base, null, 2));
  console.log('baseline gravado:', Object.keys(base).length, 'entradas');
}
