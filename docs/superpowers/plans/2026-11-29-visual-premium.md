# Direção visual premium: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refazer o visual do site da Mega da Virada no caminho B ("a ferramenta vira a capa"), dentro da marca SIAN, com movimento só nos seis pontos do spec, sem mudar nenhuma conta.

**Architecture:** O site continua estático (HTML, CSS e JS puros, sem build). O CSS sai do `<style>` para `estilo.css`, reescrito sobre tokens. As contas ficam em `index.html` e `escolher.js`, e o movimento fica em `movimento.js`. Um teste de regressão em Node (`node:test` mais um DOM falso mínimo, sem dependências) congela as saídas de `render()` antes de qualquer mudança. Assim nenhuma task altera um número sem que o teste acuse.

**Tech Stack:** HTML/CSS/JS puros · Node 24 só para testes (`node --test`), sem `package.json` e sem dependências.

**Spec:** `docs/superpowers/specs/2026-11-29-visual-premium-design.md` (leia inteiro antes de qualquer task).

## Global Constraints

- Cores: só `#24286E`, `#FF6934`, `#94958B`, `#C7C3BD`, branco, mais as derivações já existentes `#1d2160`, `#14174a` e `rgba(199,195,189,.18)`, marcadas no CSS como "derivação, não consta no manual".
- Fonte: só Supreme (`fonts/Supreme-Variable.woff2` e `fonts/Supreme-VariableItalic.woff2`).
- Sem logo da SIAN. Grafismo `img/sian-icone-canto.png` só no canto inferior esquerdo do rodapé.
- Texto sobre laranja sólido sempre em `#24286E`, nunca branco.
- Nenhuma dependência nova, nenhum CDN novo. O GoatCounter (`index.html:623`) fica como está.
- Todo id que o JS lê continua existindo exatamente uma vez no HTML (o teste `tests/ids.test.mjs` garante).
- Hashes `#simulador #jogo-de-7 #por-que #escolher #resultados #precos` continuam funcionando, e qualquer outro hash (como `#comparacao`) cai no simulador.
- Tokens de movimento: `--ease-out: cubic-bezier(0.23,1,0.32,1)`, `--ease-in-out: cubic-bezier(0.77,0,0.175,1)`, `--t-press: 160ms`, `--t-ui: 200ms`, `--t-entrada: 600ms`. Só `transform`, `opacity`, `filter` (blur ≤ 2px), `background-color`, `color` e `clip-path` (este só no indicador das abas).
- Hover só dentro de `@media (hover:hover) and (pointer:fine)`.
- Nada de `transition: all`, `scale(0)` ou `ease-in`.
- Commits: um por task, `git add` por caminho explícito, mensagem em português terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Sem push.

## Review Focus

1. **Valor vazio, zero ou abaixo do preço no input da frase.** A resposta mostra "Digite um valor a partir de R$ 6,00" e a frase não quebra nem fica com largura zero (teste na Task 3).
2. **Valor enorme (R$ 50.000.000, o teto de `parseValor`).** A frase quebra linha sem estourar a coluna, e a tabela continua legível (teste de regressão na Task 1, conferência visual na Task 3).
3. **Primeira abertura direto em `#escolher` ou `#jogo-de-7`.** A entrada da capa não roda, e o Jogo de 7 anima só quando fica visível (teste de `deveRodarEntrada` na Task 6).
4. **"Ver de novo" clicado várias vezes, ou troca de aba no meio da sequência do Jogo de 7.** As animações não se empilham e a tela termina no estado final correto (teste de cancelamento na Task 6).
5. **Movimento reduzido ligado.** Nenhum `transform` animado, o Jogo de 7 aparece no estado final e "Ver de novo" fica oculto (teste na Task 6).

---

### Task 1: Rede de segurança (teste de regressão e de ids)

**Files:**
- Create: `tests/dom-falso.mjs`
- Create: `tests/regressao.test.mjs`
- Create: `tests/ids.test.mjs`
- Create: `tests/baseline.json` (gerado a partir do código atual)
- Create: `tests/gerar-baseline.mjs`

**Interfaces:**
- Produces: `carregarSimulador(htmlPath: string) → { definirValor(v: string, preco?: string): void, saida(): Record<string, {text: string, html: string}> }` em `tests/dom-falso.mjs`. A função lê `index.html`, extrai o primeiro `<script>` sem `src`, executa com `vm.runInContext` num contexto com `document`/`window`/`location` falsos e chama `render()`.
- Produces: `IDS_SAIDA`, a lista exportada dos ids capturados: `lJogos lComb lSena lQuina lQuadra lPacote lTroco rJogos rDesc rComb rSena rQuina rQuadra rPacote rTroco tJl tJr tJd dComb dSena dQuina dQuadra dPacote dTroco vMain vText tabela tPreco`.

- [ ] **Step 1: Escrever `tests/dom-falso.mjs`**
  O elemento falso tem `textContent`, `innerHTML`, `value`, `hidden`, `style`, `dataset`, `classList` (com `add`/`remove`/`toggle`/`contains`), `children`, `appendChild`, `setAttribute`, `removeAttribute`, `addEventListener`, `scrollIntoView`, `getBoundingClientRect()` → `{top:0}` e `offsetTop: 0`. `document.getElementById` cria e guarda um elemento por id. O `value` inicial vem do atributo `value="…"` do `index.html` para aquele id. `querySelectorAll` devolve `[]`, `querySelector` devolve `null`, `createElement` devolve um elemento falso, e `location.hash` vale `''`.

- [ ] **Step 2: Escrever `tests/gerar-baseline.mjs`**
  Para cada caso `['42','6'] ['1.000','6'] ['250.000','6'] ['0','6'] ['3','6'] ['50.000.000','6'] ['1.000','4,5']`, o script chama `definirValor` e `render`, depois grava `saida()` em `tests/baseline.json`, com chave `"<valor>|<preco>"`. Grava também `"resolver"`: o sha256 (`node:crypto`) do trecho de `escolher.js` que vai de `function resolver` até `// Por que não dá`, exclusive.

- [ ] **Step 3: Gerar o baseline no código ATUAL (antes de qualquer mudança visual)**
  Run: `node tests/gerar-baseline.mjs`
  Expected: `tests/baseline.json` criado. Em `"1.000|6"`, `lComb.text === "166"` e `rJogos.text === "11"`.

- [ ] **Step 4: Escrever `tests/regressao.test.mjs`**
  Para cada caso do baseline, o teste faz `assert.deepStrictEqual(saida()[id], baseline[caso][id])` em todos os `IDS_SAIDA`. Tasks posteriores que mudam texto de propósito trocam esta comparação por asserts explícitos só nos ids afetados.

- [ ] **Step 5: Escrever `tests/ids.test.mjs`**
  - O teste extrai de `index.html` e `escolher.js` todos os ids citados por `$('x')`, `$("x")` e `getElementById('x')`, e confirma que `id="x"` aparece exatamente 1 vez em `index.html`.
  - Confirma que os valores de `data-tab="…"` são exatamente `['simulador','jogo-de-7','por-que','escolher','resultados','precos']`, iguais ao array `TABS`.
  - Confirma que todo `href="#…"` interno aponta para um desses valores.

- [ ] **Step 6: Rodar**
  Run: `node --test tests/`
  Expected: todos PASS.

- [ ] **Step 7: Commit** `tests/` com a mensagem "Testes de regressão das contas e dos ids antes da mudança visual".

---

### Task 2: Base visual (tokens, estrutura, barra, abas, rodapé)

**Files:**
- Create: `estilo.css`
- Create: `fonts/Supreme-VariableItalic.woff2` (cópia de `~/.claude/skills/kfh-marca-sian/assets/fontes/`)
- Create: `img/sian-icone-canto.png` (cópia de `~/.claude/skills/kfh-marca-sian/assets/grafismos/`)
- Modify: `index.html:8-260` (o `<style>` sai e entra `<link rel="stylesheet" href="estilo.css">`), `index.html:264-278` (header e nav), `index.html:484` (rodapé)

**Interfaces:**
- Produces: as classes de base que as Tasks 3 a 6 usam:
  - `.plano`, `.painel` e `.destaque` (as três superfícies);
  - `.rotulo` (12px, caixa alta, tracking .14em, `#94958B`);
  - `.display`, `.titulo`, `.subtitulo` (a escala do spec);
  - `.cab-aba` (cabeçalho editorial com `.rotulo` numerado, `h2.titulo` e `p.lead` de 64ch);
  - `.tabela` (tabela no plano, só com linhas finas);
  - `tr.chave` (barra laranja de 3px à esquerda);
  - `.btn` (principal: laranja com texto azul) e `.btn-fantasma`;
  - `.chip`;
  - `.so-leitor` (oculto visualmente).

  Cria também os tokens do spec (cores, escala, espaço, raio, movimento) como custom properties em `:root`.
- Produces: o HTML da barra:

  ```
  <header class="barra">
    <span class="rotulo">Mega da Virada 2027 · Prêmio estimado R$ 1 bilhão</span>
    <nav class="tabs">…as 6 <a data-go> atuais…</nav>
  </header>
  ```

  E o `<h1 id="pergunta">Muitos jogos simples <span>ou</span> poucos jogos com mais números?</h1>`, que a Task 3 posiciona na capa e que fica `.so-leitor` fora do simulador. A troca de classe por aba vai em `showTab()`.

- [ ] **Step 1: Copiar os dois arquivos de marca e conferir**
  Run: `ls fonts img`
  Expected: aparecem `Supreme-Variable.woff2`, `Supreme-VariableItalic.woff2` e `sian-icone-canto.png`.

- [ ] **Step 2: Escrever `estilo.css`**
  - No topo: `@font-face` das duas fontes (normal e italic, peso 100–800), os tokens, reset, o `body` com fundo `#24286E` e o gradiente radial atual, a escala tipográfica, as superfícies, a barra sticky, as abas como lista de texto (ativa em laranja, sem pílula de fundo; o indicador animado é da Task 6), a grade de 12 colunas com largura máxima de 1240px, o foco visível e o rodapé com o grafismo absoluto no canto inferior esquerdo.
  - No fim do arquivo vai uma seção `/* LEGADO — removido nas Tasks 3 a 5 */` com as regras atuais por aba que ainda são necessárias, para as abas não quebrarem até serem refeitas. Na mesma seção, `prefers-reduced-motion` passa a ser só `*{scroll-behavior:auto}`, sem zerar transições.

- [ ] **Step 3: Ajustar `showTab()` em `index.html`**
  `$('pergunta')` recebe a classe `.so-leitor` quando a aba não é `simulador`. A linha `$('inputBox').hidden = …` continua até a Task 3.

- [ ] **Step 4: Rodar os testes**
  Run: `node --test tests/`
  Expected: PASS. Se `ids.test` falhar porque o id `pergunta` não é citado, tudo bem: o teste só cobre ids citados no JS.

- [ ] **Step 5: Commit** `estilo.css`, `index.html`, `fonts/Supreme-VariableItalic.woff2` e `img/sian-icone-canto.png`, com a mensagem "Base visual: tokens SIAN, barra com abas e rodapé com grafismo".

---

### Task 3: Simulador como capa

**Files:**
- Modify: `index.html:280-333` (HTML do simulador), `index.html:497-504` (`dif`), `index.html:518-592` (`render`), `estilo.css` (seção do simulador; remove o legado dele)
- Modify: `tests/regressao.test.mjs`, `tests/baseline.json`

**Interfaces:**
- Consumes: as classes da Task 2.
- Produces:
  - os ids `chipsValor` (o contêiner dos chips, usado pela Task 6 no blur) e `resposta` (o bloco com `vMain`, a linha de composição e `vText`);
  - a função global `render()`, com a mesma assinatura.

  Todos os ids de `IDS_SAIDA` continuam existindo. `lTickets` e `rVol` saem.

- [ ] **Step 1: Atualizar o teste com os novos textos (falha primeiro)**
  Em `tests/regressao.test.mjs`, para `dQuina`, `dQuadra`, `dComb`, `dPacote`, `tJd` e `vText`, a comparação com o baseline sai e entram estes asserts:
  - `dQuina.html` e `dQuadra.html` contêm `"Simples"` e não contêm `"Esquerda"`;
  - `dPacote.html` contém `'<span class="gr">Grandes</span>'` e `"mais prêmios"`;
  - em `"1.000|6"`, `tJd.html` contém `"155 jogos a menos nos grandes"`;
  - `vText.html` contém `"a opção simples tem mais chance de ganhar <i>algum</i> prêmio, e a grande, se acertar a sena"`;
  - nenhum id de `IDS_SAIDA` contém `"Esquerda"`, `"Direita"`, `"esquerda"` ou `"direita"`;
  - os demais ids continuam iguais ao baseline.

  Run: `node --test tests/regressao.test.mjs`
  Expected: FAIL nos asserts novos.

- [ ] **Step 2: Trocar os textos em `dif()`, `tJd` e `vText`**
  Os textos passam a ser "Simples"/"Grandes", "N jogos a menos nos grandes" e a frase exata do assert. As classes `gl`/`gr` ficam.

- [ ] **Step 3: Remover o código morto**
  Saem os blocos de `render()` que montam `lTickets` e `rVol`, os elementos `#lTickets` e `#rVol`, e as regras `.tickets`, `.tk`, `.volantes`, `.vol` e `@keyframes pop`.

- [ ] **Step 4: Novo HTML da capa (spec, seção "Simulador")**
  - **Coluna esquerda (`.capa-frase`):**
    - `h1#pergunta` visível em tamanho subtítulo;
    - `p.display` com `Com R$ <label class="so-leitor" for="valor">Valor da aposta</label><input id="valor" …> você cobre <span id="lComb">…</span> combinações,` e em seguida `<em>em jogos simples ou em jogos grandes.</em>`;
    - os chips (`#chipsValor`, os mesmos sete `data-v`);
    - `#resposta`, com `#vMain` em display laranja, o rótulo "de diferença na chance da sena", a linha de composição com `#lJogos` + "jogos de 6" · `#rJogos` + `#rDesc`, e `#vText` em corpo pequeno.
  - **Coluna direita (`.capa-tabela`):** a tabela atual com a classe `.tabela`. A linha da sena vira `tr.chave`. Os cabeçalhos ficam "Com o mesmo valor / Simples / Grandes / Diferença", com `<abbr title="Muitos jogos simples">` e `<abbr title="Poucos jogos com mais números">`. Abaixo vem a nota `p.nota`: "Aposta simples: R$ <input id="preco" …> · confira a tabela oficial da Caixa".
  - `#lComb` sai da tabela e passa a morar na frase. A célula de combinações da tabela vira `#lComb2`, e `render()` escreve nas duas. Adicionar `lComb2` a `IDS_SAIDA`, com o mesmo valor esperado de `lComb`.
  - O `#inputBox` some. Saem `$('inputBox').hidden` em `showTab()` e o `.input-box`.

- [ ] **Step 5: Largura do input acompanha o texto**
  Usar `field-sizing: content` com fallback: um `input` listener define `style.width = (value.length + 0.5) + 'ch'`. Valor vazio fica com largura mínima de `3ch`.

- [ ] **Step 6: CSS da capa em `estilo.css`**
  - Grade de 7+5 colunas a partir de 960px, empilhada abaixo disso.
  - O display usa `clamp(40px, min(6.4vw, 9vh), 96px)`.
  - O input não tem caixa, só `border-bottom: 2px solid #FF6934`, e herda fonte, tamanho e peso.
  - A ordem do que cede quando falta altura é a do spec.

- [ ] **Step 7: Rodar**
  Run: `node --test tests/`
  Expected: PASS. Em `"0|6"` e `"3|6"`, `vMain.text === "Digite um valor a partir de R$ 6,00"`.

- [ ] **Step 8: Commit** `index.html`, `estilo.css` e `tests/`, com a mensagem "Simulador vira a capa: frase com valor editável e resposta em destaque".

---

### Task 4: Jogo de 7 e Por que é igual (editorial)

**Files:**
- Modify: `index.html:335-391`, `index.html:594-601` (o IIFE do exemplo 1..7), `estilo.css` (remove o legado de `.sete` e `.explain`/`.box`)

**Interfaces:**
- Consumes: as classes da Task 2.
- Produces:
  - `#seteBolas`, onde cada bola é `span.ball.grande`;
  - `#seteJogos`, onde cada jogo é `div.jogo` com `data-i="0..6"` e bolas `span.ball.sm` (a bola de fora com `.off`, as outras com `.on`);
  - `#seteEq`, a equação final, com o texto exato `7 jogos × R$ 6 = R$ 42 · 1 em 7.151.980`;
  - `button#seteDeNovo` com o texto "Ver de novo", com `hidden` no HTML. A Task 6 mostra o botão e liga o comportamento.

- [ ] **Step 1: Teste de estrutura em `tests/ids.test.mjs`**
  - `index.html` contém `id="seteEq"` e `id="seteDeNovo"`;
  - contém `7 jogos × R$ 6 = R$ 42 · 1 em 7.151.980`;
  - contém a frase `50.063.860 bilhetes` num elemento com a classe `destaque-tipo`.

  Run: `node --test tests/ids.test.mjs`
  Expected: FAIL.

- [ ] **Step 2: HTML e CSS do Jogo de 7**
  - `.cab-aba` com o rótulo "02 — Jogo de 7", o título atual e o lead atual.
  - Bolas grandes de 48px, a lista de jogos e a equação em `.titulo`.
  - As duas notas em duas colunas no plano, com `h3.subtitulo`.
  - O IIFE ganha `data-i` em cada jogo.

- [ ] **Step 3: HTML e CSS do Por que é igual**
  - `.cab-aba` com o rótulo "03 — Por que é igual".
  - Uma coluna de 64ch com as três seções. Os títulos atuais viram `h3.subtitulo` e os textos ficam idênticos.
  - `<p class="destaque-tipo titulo">50.063.860 bilhetes</p>` entre a primeira e a segunda seção, em laranja.
  - A tabela de cartelas recebe `.tabela`.

- [ ] **Step 4: Rodar** `node --test tests/` → PASS.

- [ ] **Step 5: Commit** `index.html`, `estilo.css` e `tests/ids.test.mjs`, com a mensagem "Jogo de 7 e Por que é igual em layout editorial".

---

### Task 5: Escolher números, Resultados e Preços

**Files:**
- Modify: `index.html:393-482`, `escolher.js:197`, `escolher.js:222-236`, `escolher.js:252-281` (só marcação e classes, sem lógica), `estilo.css` (remove a seção LEGADO inteira)

**Interfaces:**
- Consumes: as classes da Task 2.
- Produces: o volante com `button[data-n]`, as classes `.on` e `.fixo` e `aria-pressed`, que a Task 6 anima.

- [ ] **Step 1: Teste em `tests/ids.test.mjs`**
  - `estilo.css` não contém `LEGADO`;
  - o sha256 do trecho de `escolher.js` que vai de `function resolver` até `// Por que não dá` é igual a `baseline.resolver`, gravado na Task 1. A lógica dos filtros não pode mudar, e marcação em `analisar()`/`desenharResultados()` pode.

  Run: `node --test tests/ids.test.mjs`
  Expected: FAIL (o `LEGADO` ainda está lá).

- [ ] **Step 2: Escolher números**
  - Rótulo "04 — Escolher números".
  - O aviso vira `.faixa-aviso`, com barra laranja à esquerda e sem fundo.
  - Os filtros ficam em `.painel`.
  - No volante, o número sem marca tem fundo `#14174a` e nenhuma borda, o `.on` é laranja sólido com texto `#24286E`, e o `.fixo` ganha anel branco.
  - A análise vira uma grade de pares rótulo/valor no plano, ajustando só as classes em `analisar()`.

- [ ] **Step 3: Resultados**
  - Rótulo "05 — Resultados".
  - Os 3 destaques ficam como `.titulo` em laranja com legenda `.rotulo`, sem cartão. A classe muda dentro de `desenharResultados`.
  - A tabela recebe `.tabela`, e a linha recorde vira `tr.chave`.
  - Os gráficos de frequência usam os tokens.

- [ ] **Step 4: Preços**
  Rótulo "06 — Preços". A tabela recebe `.tabela`, e a linha destacada passa de `tr.hl` para `tr.chave`. Ajustar o template em `render()`. É mudança de `html` em `tabela`, então o assert de `tabela` em `regressao.test.mjs` passa a conferir só o texto das células, ignorando classes.

- [ ] **Step 5: Remover a seção LEGADO do `estilo.css`**
  Run: `node --test tests/` → PASS.

- [ ] **Step 6: Commit** `index.html`, `escolher.js`, `estilo.css` e `tests/`, com a mensagem "Escolher, Resultados e Preços no novo visual; CSS legado removido".

---

### Task 6: Movimento (os seis pontos do spec)

**Files:**
- Create: `movimento.js` (carregado com `<script src="movimento.js" defer>` depois de `escolher.js`)
- Create: `tests/movimento.test.mjs`
- Modify: `estilo.css` (seção `/* Movimento */`), `index.html` (a `nav.tabs` ganha a cópia ativa `nav.tabs-ativa` com `aria-hidden="true"`)

**Interfaces:**
- Consumes:
  - `#chipsValor` e `#resposta` (Task 3);
  - `#seteBolas`, `#seteJogos .jogo[data-i]`, `#seteEq` e `#seteDeNovo` (Task 4);
  - `#volante button` (Task 5);
  - os links `.tabs a[data-go]` (Task 2).
- Produces, em `movimento.js`, as funções puras exportadas também em `globalThis.Movimento`:
  - `deveRodarEntrada({ jaViu: boolean, hash: string, reduzido: boolean }) → boolean`: devolve true só se `!jaViu && !reduzido && (hash === '' || hash === '#simulador' || !TABS_CONHECIDAS.includes(hash.slice(1)))`.
  - `ATRASOS_JOGO7`, igual a `[0,110,210,300,380,450,510]`.
  - `criarSequencia(raiz: Element, { reduzido: boolean }) → { tocar(): void, cancelar(): void }`. `tocar()` cancela qualquer sequência em andamento antes de começar. Com `reduzido` ligado, aplica o estado final direto.

- [ ] **Step 1: Escrever `tests/movimento.test.mjs`**
  Carregar `movimento.js` em `vm` com o DOM falso da Task 1, estendido com `animate()` que devolve `{ cancel(){ this.cancelado = true }, finished: Promise.resolve() }` e registra as chamadas.
  - `deveRodarEntrada({jaViu:false,hash:'',reduzido:false}) === true`
  - `deveRodarEntrada({jaViu:true,hash:'',reduzido:false}) === false`
  - `deveRodarEntrada({jaViu:false,hash:'#escolher',reduzido:false}) === false`
  - `deveRodarEntrada({jaViu:false,hash:'#comparacao',reduzido:false}) === true`
  - `deveRodarEntrada({jaViu:false,hash:'',reduzido:true}) === false`
  - `ATRASOS_JOGO7` faz `deepStrictEqual` com `[0,110,210,300,380,450,510]`
  - Chamar `tocar()` duas vezes seguidas: todas as animações da primeira chamada ficam com `cancelado === true`.
  - Com `criarSequencia(raiz,{reduzido:true}).tocar()`, nenhuma chamada a `animate` contém `transform`.

  Run: `node --test tests/movimento.test.mjs`
  Expected: FAIL (o arquivo ainda não existe).

- [ ] **Step 2: Implementar `movimento.js`**

  | # | Ponto | Gatilho | Valores (spec, seção Movimento) |
  | --- | --- | --- | --- |
  | 1 | Entrada da capa | `DOMContentLoaded` + `deveRodarEntrada`. Grava `sessionStorage['viu-capa']='1'` | Classe `entrando` no `<body>`. CSS com `animation-fill-mode: both`: rótulo da barra fade 400ms/0ms; `.capa-frase .display` fade + `translateY(16px)` 600ms/0ms; `#chipsValor` e `#resposta` fade + 8px 500ms/120ms; `.capa-tabela` só fade 500ms/200ms; tudo `--ease-out`. Remove a classe no `animationend` do último. `pointer-events` nunca é desligado. |
  | 2 | Indicador das abas | `showTab` (escuta `hashchange` + carga) | `nav.tabs-ativa` duplicada por cima, em laranja. `clip-path: inset(0 R 0 L round 999px)` calculado com `offsetLeft`/`offsetWidth` do link ativo; `transition: clip-path 200ms var(--ease-in-out)`. Sem transição na primeira pintura. Recalcula em `resize`. |
  | 3 | Toque | CSS | `.btn, .chip, .tabs a, #volante button { transition: transform var(--t-press) var(--ease-out) }` e `:active { transform: scale(.97) }`. Hover de cor 150ms `ease`, só com mouse. |
  | 4 | Blur nos números ao clicar num chip | `click` em `#chipsValor button` (não em `input`) | `#resposta` e `#lComb`: `animate([{opacity:.6, filter:'blur(2px)'},{opacity:1, filter:'blur(0)'}], {duration:180, easing:'cubic-bezier(0.23,1,0.32,1)'})` |
  | 5 | Jogo de 7 | `IntersectionObserver` (threshold .4, uma vez) em `#seteJogos`; `#seteDeNovo` chama `tocar()` | Bolas: opacity 0→1 + `scale(.9→1)` 400ms juntas. Cada `.jogo` com atraso `ATRASOS_JOGO7[i] + 400`: fade + `translateY(6px→0)` 360ms `--ease-out`, e a `.off` vai de opacity 1→.45 no mesmo intervalo. `#seteEq` fade 400ms aos ~900ms. `fill:'both'`. `#seteDeNovo` visível, exceto com movimento reduzido. Ao sair da aba (`hashchange`): `cancelar()` + estado final. |
  | 6 | Volante | CSS | `#volante button { transition: background-color 150ms ease, color 150ms ease, transform var(--t-press) var(--ease-out) }` |

  Movimento reduzido: `matchMedia('(prefers-reduced-motion: reduce)')`. No CSS, o bloco `@media (prefers-reduced-motion: reduce)` troca as entradas por fade de 200ms sem `transform` e tira o `transition` do `clip-path`.

- [ ] **Step 3: Rodar**
  Run: `node --test tests/`
  Expected: todos PASS.

- [ ] **Step 4: Commit** `movimento.js`, `estilo.css`, `index.html` e `tests/movimento.test.mjs`, com a mensagem "Movimento: entrada da capa, indicador das abas, toque, blur dos números e Jogo de 7 animado".

---

## Verificação final (sessão principal, no navegador)

Depois da Task 6:
- Abrir o site em 1440×900, 1366×768 e 390×844 e conferir todos os itens da seção Verificação do spec, com o console aberto.
- Gravar um GIF do Jogo de 7 e da entrada da capa para conferir quadro a quadro se a sequência lê como onda.
- Depois vem a revisão final do branch (`kfh-revisor-final`).
