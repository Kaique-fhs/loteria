# Um bilhete grande ou vários pequenos?

Simulador da Mega da Virada 2027 que responde a uma pergunta: com o mesmo dinheiro, vale mais fazer muitos jogos simples de 6 números ou poucos jogos com mais números?

A resposta curta é que, na chance da sena, não muda nada. Um jogo de 7 números custa o mesmo que 7 jogos de 6 e cobre as mesmas 7 combinações. O que muda são as faixas menores (quina e quadra), o "pacote" de prêmios que vem junto se você acertar a sena e o troco que sobra sem dar para apostar. O site mostra isso com números.

**No ar:** https://kaique-fhs.github.io/loteria/

## O que tem no site

| Aba | O que faz |
|---|---|
| Simulador | Você digita quanto quer gastar e vê, lado a lado, jogos simples contra jogos grandes: combinações cobertas, chance de sena, de quina ou mais, de algum prêmio, o que leva junto se acertar a sena e o troco. |
| Jogo de 7 | Mostra, com animação, como um volante de 7 números se desdobra em 7 jogos de 6. |
| Por que é igual | Explica em texto por que a chance da sena é a mesma nos dois casos. |
| Escolher números | Volante com filtros (quantidade de números, pares e ímpares, primos, data de nascimento, números obrigatórios e proibidos, fugir das datas, evitar sequências). Sugere uma cartela que atende a todos os filtros e conta quantos jogos possíveis restam. |
| Resultados | Todas as Megas da Virada desde 2008: dezenas, ganhadores, prêmios por faixa e arrecadação, mais a frequência de cada número. |
| Preços | Tabela de preço de cada tamanho de volante, destacando o maior que cabe no valor do simulador. |

O preço da aposta simples pode ser alterado no simulador (padrão R$ 6). Confira sempre a tabela oficial da Caixa.

## Como rodar

É um site estático, sem build e sem dependências. Abra o `index.html` no navegador ou sirva a pasta:

```bash
npx serve .
```

## Testes

Precisam do Node 20 ou mais novo. Não há `package.json`:

```bash
node --test tests/*.test.mjs
```

Passe os arquivos, não a pasta: `node --test tests/` falha no Node 24.

- `regressao.test.mjs` roda o script do simulador num DOM falso (`dom-falso.mjs`) e compara a saída com `baseline.json`. Também confere que a função `resolver` de `escolher.js` não mudou.
- `ids.test.mjs` garante que todo id usado no JavaScript existe uma única vez no HTML.
- `movimento.test.mjs` testa as funções puras das animações.

`gerar-baseline.mjs` regrava o `baseline.json` a partir do código atual. Só rode quando uma mudança no resultado do simulador for intencional.

## Estrutura

```
index.html          página e script do simulador
escolher.js         abas Escolher números e Resultados
movimento.js        animações (entrada, abas, Jogo de 7)
estilo.css          visual
dados/viradas.js    resultados oficiais das Megas da Virada
fonts/, img/        fonte Supreme e ícone
tests/              testes em node:test
docs/superpowers/   spec e plano do redesenho visual
```

## Dados

Os resultados em `dados/viradas.js` vêm da API oficial de resultados da Caixa, consultada em 25/11/2026 e conferidos com a Wikipedia. A edição de 2025 foi sorteada em 01/01/2026. Para 2008 a Caixa não informa a arrecadação.

Para incluir uma Virada nova, acrescente o objeto do ano em `VIRADAS` seguindo os campos existentes (`dezenas` em ordem crescente, `ordem` na ordem do sorteio, `g6`/`p6` para ganhadores e prêmio da sena, `g5`/`p5` para quina, `g4`/`p4` para quadra).

## Publicação

O GitHub Pages publica a raiz da branch `main` (o `.nojekyll` desliga o Jekyll). Basta fazer push na `main`.

## Aviso

Material informativo. Loteria é jogo de azar: nenhum filtro ou estratégia aumenta a chance de acertar a sena além do número de combinações que você paga.
