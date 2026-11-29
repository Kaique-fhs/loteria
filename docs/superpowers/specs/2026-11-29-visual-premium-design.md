# Direção visual premium do site da Mega da Virada

Data: 29/11/2026 · Caminho escolhido: B, "a ferramenta vira a capa"

## Intenção e porquê

O site funciona, mas parece estático e genérico. O objetivo é chegar a uma direção visual e um acabamento no nível de sites premiados (Awwwards), **sem encher a página de animações**. A referência de engenharia de design e movimento são as skills de github.com/emilkowalski/skills (`emil-design-eng`, `choreograph`, `find-animation-opportunities`, `animate`).

Diagnóstico do estado atual (commit `a366721`):

- Todo bloco usa o mesmo cartão (`--bg2` + borda fina de 28% + raio 18–20px). Como nada tem peso diferente, nada se destaca. Essa é a principal causa da cara genérica.
- O título foi reduzido para 24–34px (commit `fb4099d`) para o simulador e a comparação caberem numa tela. O topo virou um cabeçalho de formulário.
- O CSS acumulou camadas de override: `header`, `h1`, `.wrap`, `.input-box`, `.sim` e `[data-tab=simulador]` são redeclarados duas ou três vezes em `index.html:8-260`.
- O movimento atual contraria as regras de referência: `@keyframes pop` parte de `scale(0)` (`index.html:72`), não existe `:active` em nada pressionável, o hover não é restrito a mouse, e `prefers-reduced-motion` zera tudo (`index.html:19`) em vez de manter fades suaves.
- Há código morto: `.tickets` e `.volantes` são montados em `render()` (`index.html:535-578`), mas ficam com `display:none` no simulador (`index.html:177`).

## Metas

1. O simulador vira a capa: uma frase grande e editorial com o valor editável dentro dela, seguida da resposta em tipografia de destaque. A tabela de comparação fica como detalhe para quem quer conferir.
2. Hierarquia clara em todas as abas: escala tipográfica real, três níveis de superfície no lugar do cartão único, ritmo de espaçamento consistente.
3. Movimento só onde passa no filtro das skills do Emil (frequência, propósito, velocidade, função). A lista fechada está na seção Movimento.
4. CSS reescrito do zero sobre variáveis (tokens), sem overrides em camadas.

## Fora do escopo

- Mudar contas, probabilidades, dados das Viradas, filtros ou a lógica de `escolher.js`.
- Mudar o significado dos textos. A disposição pode mudar e a frase da capa é texto novo (ver abaixo), mas nenhuma afirmação nova sobre chances.
- Framework, etapa de build, bibliotecas de animação (GSAP, Motion etc.) ou qualquer dependência externa nova.
- Logo da SIAN. O site não é da SIAN, e usar o logo daria a entender que a empresa assina uma página de loteria.

## Anti-metas (falha mesmo que funcione)

- Página que se exibe antes de deixar usar: entradas que bloqueiam clique ou que se repetem a cada troca de aba.
- Números ou gráficos que a pessoa está lendo se movendo por estilo.
- Rolagem sequestrada, parallax, efeito seguindo o cursor, cursor customizado, rolagem suave forçada.
- O simulador deixar de caber numa tela no desktop (decisão do commit `fb4099d`).
- Links `#simulador`, `#jogo-de-7`, `#por-que`, `#escolher`, `#resultados`, `#precos` (e o antigo `#comparacao` caindo no simulador) deixarem de funcionar.

## Restrições

- **Marca SIAN** (skill `kfh-marca-sian`): só as quatro cores oficiais (Azul Naval `#24286E`, Laranja Elétrico `#FF6934`, Cinza Escuro `#94958B`, Cinza Claro `#C7C3BD`) e a fonte Supreme. Os tons mais escuros do azul para superfícies já existem como derivação e continuam marcados no CSS como "derivação, não consta no manual". Branco para texto. Nenhuma outra cor.
- Site estático no GitHub Pages (repo `Kaique-fhs/loteria`), HTML, CSS e JS puros, abrindo também direto do arquivo.
- Manter o contador GoatCounter e o texto de rodapé sobre ele.
- Todo `id` que o JS lê ou escreve continua existindo, ou o JS é ajustado na mesma mudança.
- Acessibilidade: contraste AA no texto, foco visível em laranja, `aria-current` nas abas, `aria-pressed` no volante, `role="status"`/`aria-live` como hoje. O input dentro da frase continua com `<label>` associado (pode ser visualmente oculto).
- Funciona de 360px a 1920px de largura.

## Abordagens consideradas

| Abordagem | Troca | Decisão |
| --- | --- | --- |
| A. Acabamento sobre a estrutura atual | Menor risco, mas continua parecendo um painel. O ganho fica no detalhe e a primeira impressão quase não muda. | Não escolhida |
| **B. A ferramenta vira a capa** | Resolve a cara genérica na raiz, porque passa a existir uma coisa principal na tela. Respeita as abas e o simulador numa tela. Exige refazer o HTML do simulador. | **Escolhida pelo Kaique** |
| C. Ensaio em rolagem única | É a mais "Awwwards", mas quebra os links por aba, obriga a rolar para voltar ao simulador e põe movimento em conteúdo que a pessoa revisita para ler números. | Descartada |

## Design

### Tokens

```
Cores: --azul #24286E (fundo) · --laranja #FF6934 (destaque, ação) · --cinza-claro #C7C3BD (texto de apoio)
       --cinza-escuro #94958B (rótulos, notas) · branco (texto principal)
       derivações do azul: --azul-fundo-2 #1d2160 · --azul-painel #14174a · linha rgba(199,195,189,.18)
Fonte: Supreme variável. Adicionar Supreme-VariableItalic.woff2 (vem da skill kfh-marca-sian/assets/fontes)
       para o itálico editorial da frase da capa.
Escala (clamp, fluida):
  display  clamp(40px, 6.4vw, 96px) · peso 750 · entrelinha 0.98 · tracking -0.035em
  título   clamp(28px, 3.4vw, 48px) · peso 700 · entrelinha 1.05 · tracking -0.02em
  subtítulo 20px · peso 600
  corpo    16px · peso 400 · entrelinha 1.55 · medida máx. 64ch
  rótulo   12px · peso 600 · caixa alta · tracking .14em · Cinza Escuro
  números  sempre tabular-nums
Espaço: escala 4 · 8 · 12 · 16 · 24 · 32 · 48 · 72 · 120
Raio: 0 em blocos editoriais; 10px em controles; 999px só em chips e abas
Movimento: --ease-out cubic-bezier(0.23,1,0.32,1) · --ease-in-out cubic-bezier(0.77,0,0.175,1)
           --t-press 160ms · --t-ui 200ms · --t-entrada 600ms
```

### Superfícies (no lugar do cartão único)

1. **Plano.** Conteúdo direto sobre o azul, separado por linhas finas e espaço. É o padrão de texto e tabelas.
2. **Painel.** `--azul-painel` sem borda, raio 0 ou 10px. Só para blocos interativos (filtros, volante) e para a resposta da capa.
3. **Destaque.** Laranja sólido, usado no máximo uma vez por tela: o botão principal ou a linha-chave da tabela.

O padrão "cartão com borda" deixa de existir.

### Estrutura geral

- Barra superior fina: à esquerda, "Mega da Virada 2027" em rótulo; à direita, as abas. As abas continuam fixas no topo (`sticky`) e viram uma lista de texto com indicador, sem a pílula com fundo.
- Cada aba abre com um cabeçalho editorial: rótulo numerado ("02 — Jogo de 7"), título em tamanho "título" e lead de até 64ch.
- Grade de 12 colunas, largura máxima 1240px, margens laterais de 24px (mobile) a 48px (desktop).
- Rodapé: a nota de probabilidades atual, mais o grafismo `sian-icone-canto.png` no canto inferior esquerdo, encostado na borda (regra da skill de marca).
- *(Decisão minha, após a revisão.)* O `<header>` global sai. A barra fina leva "Mega da Virada 2027 · Prêmio estimado R$ 1 bilhão". O `h1` da página é a pergunta atual, "Muitos jogos simples ou poucos jogos com mais números?". Ela fica visível só no simulador, como linha de abertura em tamanho subtítulo, logo acima da frase. Nas outras abas, o `h1` continua no documento, visualmente oculto, e cada aba tem o seu `h2`. O parágrafo "Digite quanto você quer apostar…" deixa de existir, porque a frase com o valor editável diz a mesma coisa. "Aposta simples: R$ 6,00" passa para a nota de preço sob a tabela, que já mostra o valor no campo.
- *(Decisão minha.)* Arquivos copiados da skill `kfh-marca-sian/assets` para o repo: `fontes/Supreme-VariableItalic.woff2` → `fonts/`, `grafismos/sian-icone-canto.png` → `img/`.
- *(Decisão minha.)* Branco sobre laranja sólido fica em ~2,8:1, abaixo do AA. Todo texto sobre laranja sólido (botão principal, aba ativa) usa Azul Naval.

### Simulador (a capa)

Desktop, duas colunas: à esquerda (7 colunas) a frase e a resposta, à direita (5 colunas) a tabela.

```
MEGA DA VIRADA 2027 · PRÊMIO ESTIMADO R$ 1 BILHÃO          Simulador  Jogo de 7  Por que…  ...
────────────────────────────────────────────────────────────────────────────────────────────
Com R$ [1.000] você cobre                     │ COM O MESMO VALOR     SIMPLES     GRANDES
166 combinações, em                           │ Jogos feitos           166        11
jogos simples ou em jogos grandes.            │ Combinações            166        166
                                              │▌Chance da sena        0,000332%   igual
[R$ 42] [R$ 100] [R$ 504] [R$ 1.000] ...      │ Quina ou mais          ...        ...
                                              │ Algum prêmio           ...        ...
0%                                            │ Se acertar, leva       1 prêmio   ...
de diferença na chance da sena                │ Troco                  ...        ...
                                              │
166 jogos de 6 · 1× de 9 + 2× de 8 + 3× de 7… │ Preço da aposta simples: R$ [6] · tabela oficial
────────────────────────────────────────────────────────────────────────────────────────────
Entenda por que a sena empata →
```

- A frase é a peça principal (tamanho display). O valor é um `input` sem caixa, só com sublinhado laranja de 2px, na mesma fonte e tamanho da frase. A largura acompanha o conteúdo (`ch`). "Com R$" e "você cobre N combinações" atualizam ao digitar. A segunda linha é texto fixo, em itálico Supreme e Cinza Claro.
- Os chips de valor ficam logo abaixo da frase, pequenos e discretos.
- Resposta: "0%" em display laranja, com "de diferença na chance da sena" em rótulo embaixo. Abaixo, uma linha por lado ("166 jogos de 6" / a composição dos jogos grandes). Hoje `vMain`/`vText` e `lJogos`/`rJogos`/`rDesc` mostram esses valores; os ids podem mudar se `render()` acompanhar.
- O texto explicativo de `vText` continua existindo, menor, sob a resposta.
- A tabela de comparação fica no plano, só com linhas finas. A linha "Chance de acertar a sena" recebe uma barra laranja de 3px à esquerda no lugar do fundo laranja translúcido. As colunas viram "Simples", "Grandes" e "Diferença", com os títulos completos em `title`/`aria` e no `<th>` acessível.
- O campo "Preço da aposta simples" desce para uma linha de nota sob a tabela.
- Ao digitar valor zero ou abaixo do preço, a resposta mostra "Digite um valor a partir de R$ 6,00", como hoje.
- *(Decisão minha, após a revisão.)* "Esquerda" e "Direita" saem dos textos gerados pelo JS (`dif()`, `vText`, `tJd`) e viram "Simples" e "Grandes", os nomes das colunas. O significado continua o mesmo. Exemplos: "Simples 3× maior", "a opção simples tem mais chance de ganhar *algum* prêmio, e a grande, se acertar a sena…", "9 jogos a menos nos grandes".
- **Cabe numa tela:** em 1440×900 e 1366×768, a frase, os chips, a resposta e a tabela inteira aparecem sem rolar. *(Decisão minha.)* Se não couber, a ordem do que cede é esta: (1) o `vText` e o link "Entenda…" podem ficar abaixo da dobra; (2) o display da frase e do "0%" passa a limitar também pela altura (`clamp(40px, min(6.4vw, 9vh), 96px)`); (3) a entrelinha das células da tabela aperta. Os `<small>` da tabela nunca são cortados. Em telas menores que 960px tudo empilha (frase, resposta, tabela), e aí a rolagem é aceita.
- Mobile (390px): a frase em display mínimo (40px) ocupa no máximo 3 linhas. A tabela mantém as 4 colunas com fonte de 13px, como hoje.

### Jogo de 7

- Cabeçalho editorial e o lead atual.
- À esquerda, as 7 bolas grandes (48px). À direita, os 7 jogos de 6, cada um com a bola de fora apagada. Abaixo, a equação "7 jogos × R$ 6 = R$ 42 · 1 em 7.151.980" em tipografia de título.
- As duas notas viram duas colunas de texto no plano, cada uma com rótulo, sem cartão.
- É a principal peça animada (ver Movimento).

### Por que é igual

- Uma coluna editorial de 64ch com os três blocos como seções, cada uma com rótulo e subtítulo.
- Destaque tipográfico solto: "50.063.860 bilhetes" em tamanho título, laranja, quebrando a coluna.
- A tabela de cartelas A/B/C fica no plano.

### Escolher números

- O aviso vira uma faixa de texto com barra laranja à esquerda, sem fundo translúcido.
- Filtros num painel à esquerda e "Seu jogo" à direita, como hoje.
- No volante, os números marcados ficam laranja sólido e os fixos ganham anel branco (como hoje). Os não marcados perdem a borda e passam a usar fundo `--azul-painel`.
- A análise vira uma lista de pares rótulo/valor em grade, no plano.
- Nenhuma mudança de lógica.

### Resultados

- Os 3 destaques viram três números grandes (tamanho título) com legenda em rótulo, lado a lado e sem cartão.
- Tabela no plano. A linha recorde ganha a barra laranja à esquerda.
- Os gráficos de frequência continuam iguais em dados, com tipografia e cores dos tokens.

### Preços

- Tabela no plano, com a linha do maior volante que cabe marcada pela barra laranja.

## Movimento

Lista fechada. Tudo que não está aqui fica parado. Valores em `transform`/`opacity` (exceção: `clip-path` do indicador das abas).

| # | Onde | Propósito | Frequência | Movimento |
| --- | --- | --- | --- | --- |
| 1 | Entrada da capa | Primeira impressão | 1× por sessão | Roda só no primeiro carregamento da sessão (`sessionStorage`), só se a aba inicial for o simulador. Rótulo do topo: fade de 400ms em 0ms (decoração). Frase: fade e subida de 16px em 600ms, a partir de 0ms (principal). Chips e resposta: fade e subida de 8px em 500ms, a partir de 120ms. Tabela: só fade, 500ms, a partir de 200ms. Curva `--ease-out`, `animation-fill-mode: both`. Nada bloqueia o clique. |
| 2 | Indicador das abas | Indicar estado | Muitas vezes | Técnica de lista duplicada com `clip-path` (Emil): a cópia "ativa" em laranja é recortada sobre a aba atual, e o recorte desliza em 200ms `--ease-in-out`. O conteúdo da aba troca **sem** animação. |
| 3 | Botões, chips, abas, números do volante | Retorno ao toque | Muitas vezes | `:active { transform: scale(.97) }`, `transition: transform 160ms var(--ease-out)`. Hover (cor) só em `@media (hover:hover) and (pointer:fine)`, 150ms `ease`. |
| 4 | Números da resposta ao clicar num chip | Evitar troca brusca | Ocasional | Troca com blur: 180ms, de `opacity .6 + blur(2px)` para nítido. **Não** roda ao digitar no campo (ação de teclado). |
| 5 | Jogo de 7 | Explicação | Raro | Quando a seção aparece pela primeira vez na tela (IntersectionObserver, uma vez): as 7 bolas entram juntas em fade e `scale(.9→1)`, 400ms. Depois cada jogo acende em sequência: a linha entra em fade e subida de 6px, e a bola de fora apaga. Intervalos decrescentes (0, 110, 210, 300, 380, 450, 510ms), 360ms cada. A equação final entra em fade logo depois do último jogo (~900ms). Um botão discreto "Ver de novo" reinicia a sequência, cancelando a que estiver rodando. |
| 6 | Nova sugestão no volante ("Gerar") | Indicar estado | Ocasional | Os números que mudam de estado fazem transição de cor de fundo em 150ms `ease`. Sem sequência escalonada. |

### Rejeitados de propósito

- **Troca de conteúdo das abas:** alta frequência. Animar deixa a navegação lenta.
- **Gráficos de frequência e tabelas:** são dados que a pessoa está lendo, e o movimento atrapalha.
- **Contador animado nos números do simulador:** a pessoa digita e lê na hora, então um contagem rolando atrasa a leitura.
- **Parallax e efeito de cursor no fundo:** decoração sem propósito numa ferramenta de números.
- **`@keyframes pop`:** removido junto com `.tickets`/`.volantes` e o código de `render()` que os monta (código morto).

### Movimento reduzido

Com `prefers-reduced-motion: reduce`: some todo `transform`. Fades de até 200ms ficam. A entrada da capa vira fade único simultâneo. O Jogo de 7 aparece direto no estado final, e "Ver de novo" fica oculto. O indicador das abas troca sem deslizar.

## Implementação (decidido)

- Arquivos: o CSS sai do `<style>` para `estilo.css`. O JS de movimento fica em `movimento.js`, separado das contas, carregado com `defer`. `index.html` mantém o JS do simulador. Adicionar `fonts/Supreme-VariableItalic.woff2`.
- Sem dependências novas.

## Fica a critério de quem implementa

- Nomes de classes e a organização interna do CSS.
- Valores finos de espaçamento e tamanhos intermediários, dentro dos tokens.
- Os textos de rótulo das seções ("01 — Simulador" etc.), desde que curtos e sem afirmação nova.
- Como medir a largura do input da frase (`ch` + JS ou `field-sizing: content` com fallback).

## Verificação

- Abrir no navegador em 1440×900, 1366×768 e 390×844. Conferir que o simulador cabe numa tela no desktop e que nada estoura no mobile.
- Testar com movimento reduzido ligado.
- Testar todos os `#links`, os filtros e a geração de jogo, os chips e o campo de preço. Os números devem bater com a versão atual para os valores R$ 42, R$ 1.000 e R$ 250.000.
- Repetir clique em "Ver de novo" e trocar de aba no meio da animação: nada pode empilhar nem quebrar.
- Console sem erros.
