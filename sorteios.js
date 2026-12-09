// Simuladores de sorteio da apresentação "Eu sei a combinação":
//  - "As 60 dezenas": quantos sorteios até todas as 60 dezenas saírem ao menos uma vez (slide "43").
//  - "Todos os jogos": depois de N sorteios, quantos dos 50.063.860 jogos nunca saíram (slides "Errado" e "900 mil").
// Funções puras ficam em globalThis.Sorteios (testes em tests/sorteios.test.mjs); o DOM só é tocado em init().
(function () {
  'use strict';

  var COMB = 50063860;
  var MAX_JOGOS = 300000000;   // ~10 s no navegador; acima disso a espera não compensa

  function C(n, k) {
    if (k < 0 || k > n) return 0;
    var r = 1;
    for (var i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return Math.round(r);
  }

  // Distribuição de quantas dezenas distintas já saíram após n sorteios (cadeia de Markov exata, sem cancelamento numérico).
  function distribDistintas(n) {
    var d = new Float64Array(61); d[0] = 1;
    var T = C(60, 6);
    for (var t = 0; t < n; t++) {
      var e = new Float64Array(61);
      for (var s = 0; s <= 60; s++) {
        if (!d[s]) continue;
        for (var j = 0; j <= 6; j++) {
          var p = C(60 - s, j) * C(s, 6 - j) / T;
          if (p) e[s + j] += d[s] * p;
        }
      }
      d = e;
    }
    return d;
  }
  function probTodas(n) { return distribDistintas(n)[60]; }
  // cada dezena fica de fora de um sorteio com chance 54/60
  function esperadoNunca(n) { return 60 * Math.pow(54 / 60, n); }

  // seis dezenas distintas de 1 a 60, em ordem crescente (Fisher-Yates parcial)
  function sortearSeis(rng) {
    var g = []; for (var i = 1; i <= 60; i++) g.push(i);
    for (var k = 0; k < 6; k++) {
      var j = k + Math.floor(rng() * (60 - k));
      var t = g[k]; g[k] = g[j]; g[j] = t;
    }
    return g.slice(0, 6).sort(function (a, b) { return a - b; });
  }

  // posição de um jogo na ordem lexicográfica (01 02 03 04 05 06 é o 0) e o caminho de volta
  function posicao(jogo) {
    var r = 0, ant = 0;
    for (var i = 0; i < 6; i++) {
      for (var x = ant + 1; x < jogo[i]; x++) r += C(60 - x, 5 - i);
      ant = jogo[i];
    }
    return r;
  }
  function jogoDaPosicao(r) {
    var res = [], x = 1;
    for (var i = 0; i < 6; i++) {
      for (;;) {
        var c = C(60 - x, 5 - i);
        if (r < c) { res.push(x); x++; break; }
        r -= c; x++;
      }
    }
    return res;
  }

  // Poisson: chance de um jogo ter saído 0, 1, …, ate-1 vezes, e "ate ou mais" no último
  function poisson(lambda, ate) {
    var p = [], pk = Math.exp(-lambda), soma = 0;
    for (var k = 0; k < ate; k++) { p.push(pk); soma += pk; pk *= lambda / (k + 1); }
    p.push(Math.max(0, 1 - soma));
    return p;
  }

  // histograma das contagens (0..ate-1 e ate+) e o jogo que mais saiu
  function histograma(contagens, ate) {
    var h = new Array(ate + 1).fill(0), mx = 0, imx = 0;
    for (var i = 0; i < contagens.length; i++) {
      var v = contagens[i];
      h[v < ate ? v : ate]++;
      if (v > mx) { mx = v; imx = i; }
    }
    return { grupos: h, max: mx, posMax: imx };
  }

  globalThis.Sorteios = {
    COMB: COMB, MAX_JOGOS: MAX_JOGOS, C: C, distribDistintas: distribDistintas, probTodas: probTodas,
    esperadoNunca: esperadoNunca, sortearSeis: sortearSeis, posicao: posicao, jogoDaPosicao: jogoDaPosicao,
    poisson: poisson, histograma: histograma,
  };

  if (typeof document === 'undefined') return;

  // ---------- interface ----------
  var $id = function (id) { return document.getElementById(id); };
  var dd = function (n) { return String(n).padStart(2, '0'); };
  var br = function (n) { return Math.round(n).toLocaleString('pt-BR'); };
  var pctTxt = function (x, casas) {
    if (x > 0 && x < 0.0001) return 'menos de 0,01%';
    return (x * 100).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + '%';
  };
  var lerNumero = function (txt) { return parseInt(String(txt).replace(/\D/g, ''), 10) || 0; };
  var reduzido = function () { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var bola = function (n, cls) { return '<span class="ball' + (cls ? ' ' + cls : '') + '">' + dd(n) + '</span>'; };

  // ===== 1. As 60 dezenas =====
  function dezenas() {
    var raiz = document.querySelector('[data-tab="sorteios-dezenas"]');
    if (!raiz) return;
    var faixa = $id('dzN'), saida = $id('dzNv'), botao = $id('dzRodar');
    var painel = $id('dzPainel'), atual = $id('dzAtual'), contador = $id('dzContador');
    var rodada = 0, jaRodou = false;

    painel.innerHTML = Array.from({ length: 60 }, function (_, i) {
      return '<div class="dz" data-n="' + (i + 1) + '"><span class="ball off">' + dd(i + 1) + '</span><em></em></div>';
    }).join('');
    var celulas = painel.querySelectorAll('.dz');

    function mostrarN() { saida.textContent = faixa.value; }
    faixa.addEventListener('input', mostrarN);
    raiz.querySelectorAll('[data-dz]').forEach(function (b) {
      b.addEventListener('click', function () { faixa.value = b.dataset.dz; mostrarN(); rodar(); });
    });
    botao.addEventListener('click', rodar);
    mostrarN();

    function pintar(cont) {
      var mx = Math.max.apply(null, cont.slice(1)) || 1;
      for (var n = 1; n <= 60; n++) {
        var c = cont[n], cel = celulas[n - 1], b = cel.firstChild;
        b.className = 'ball' + (c === 0 ? ' off' : c === mx ? ' quente' : '');
        b.style.transform = c === 0 ? '' : 'scale(' + (0.55 + 0.45 * Math.sqrt(c / mx)).toFixed(3) + ')';
        cel.lastChild.textContent = c ? c + '×' : '';
      }
    }

    function curva(nAtual) {
      var W = 560, H = 190, x0 = 40, x1 = 548, y0 = 14, y1 = 160, MAXN = 120;
      var X = function (n) { return x0 + n * (x1 - x0) / MAXN; }, Y = function (p) { return y1 - p * (y1 - y0); };
      var d = new Float64Array(61); d[0] = 1;
      var T = C(60, 6), pts = [];
      for (var t = 0; t <= MAXN; t++) {
        pts.push(X(t).toFixed(1) + ' ' + Y(d[60]).toFixed(1));
        var e = new Float64Array(61);
        for (var s = 0; s <= 60; s++) { if (!d[s]) continue; for (var j = 0; j <= 6; j++) { var p = C(60 - s, j) * C(s, 6 - j) / T; if (p) e[s + j] += d[s] * p; } }
        d = e;
      }
      var nM = Math.min(nAtual, MAXN), pM = probTodas(nM);
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="sim-curva" role="img" aria-label="Chance de as 60 dezenas já terem saído, de 0 a 120 sorteios">';
      [0, 0.5, 1].forEach(function (p) { s += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(p) + '" y2="' + Y(p) + '" class="grade"/><text x="' + (x0 - 6) + '" y="' + (Y(p) + 4) + '" class="ty">' + p * 100 + '%</text>'; });
      [0, 20, 40, 60, 80, 100, 120].forEach(function (n) { s += '<text x="' + X(n) + '" y="' + (y1 + 20) + '" class="tx">' + n + '</text>'; });
      s += '<path d="M' + pts.join(' L') + '" class="linha"/>';
      s += '<line x1="' + X(nM) + '" x2="' + X(nM) + '" y1="' + y0 + '" y2="' + y1 + '" class="mk"/><circle cx="' + X(nM) + '" cy="' + Y(pM) + '" r="6" class="pt"/>';
      return s + '</svg>';
    }

    function rodar() {
      var N = Math.max(1, Math.min(150, +faixa.value || 1));
      var minha = ++rodada; jaRodou = true;
      var sorteios = [];
      for (var i = 0; i < N; i++) sorteios.push(sortearSeis(Math.random));
      // continua o mesmo globo até fechar as 60, para dizer em que sorteio a última apareceu
      var vistas = new Set(), fechou = 0;
      for (var k = 0; !fechou; k++) {
        var jogo = k < N ? sorteios[k] : sortearSeis(Math.random);
        jogo.forEach(function (x) { vistas.add(x); });
        if (vistas.size === 60) fechou = k + 1;
      }
      var cont = new Array(61).fill(0);
      $id('dzResultado').hidden = true;
      botao.disabled = true;

      function final() {
        botao.disabled = false;
        var nunca = [];
        for (var n = 1; n <= 60; n++) if (!cont[n]) nunca.push(n);
        var mx = Math.max.apply(null, cont.slice(1)), quentes = [];
        for (var q = 1; q <= 60; q++) if (cont[q] === mx) quentes.push(q);
        $id('dzNunca').textContent = nunca.length;
        $id('dzNuncaRot').textContent = (nunca.length === 1 ? 'dezena nunca saiu' : 'dezenas nunca saíram') + ' em ' + br(N) + (N === 1 ? ' sorteio' : ' sorteios');
        $id('dzNuncaBolas').innerHTML = nunca.map(function (n) { return bola(n, 'sm off'); }).join('');
        $id('dzConta').innerHTML =
          '<li>Pela conta, o esperado é <b>' + esperadoNunca(N).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '</b> dezenas de fora.</li>' +
          '<li>Chance de as 60 já terem saído em ' + br(N) + ' sorteios: <b>' + pctTxt(probTodas(N), 1) + '</b>.</li>' +
          '<li>Mais sorteada: ' + quentes.map(function (n) { return bola(n, 'sm quente'); }).join(' ') + ' <b>' + mx + (mx === 1 ? ' vez' : ' vezes') + '</b>. Não é “quente”: em outro globo seria outra.</li>' +
          '<li>' + (fechou <= N ? 'Neste globo, as 60 fecharam no sorteio <b>' + br(fechou) + '</b>.' : 'Neste globo, as 60 só fechariam no sorteio <b>' + br(fechou) + '</b>.') + '</li>';
        $id('dzCurva').innerHTML = curva(N);
        $id('dzResultado').hidden = false;
      }

      if (reduzido()) {
        sorteios.forEach(function (j) { j.forEach(function (x) { cont[x]++; }); });
        atual.innerHTML = sorteios[N - 1].map(function (n) { return bola(n); }).join('');
        contador.textContent = 'Sorteio ' + br(N) + ' de ' + br(N);
        pintar(cont); final();
        return;
      }
      var total = Math.min(4000, Math.max(900, N * 110)), t0 = 0, feitos = 0;
      function passo(t) {
        if (minha !== rodada) return;
        if (!t0) t0 = t;
        var alvo = Math.min(N, Math.ceil((t - t0) / total * N) || 1);
        if (alvo > feitos) {
          for (; feitos < alvo; feitos++) sorteios[feitos].forEach(function (x) { cont[x]++; });
          atual.innerHTML = sorteios[feitos - 1].map(function (n) { return bola(n); }).join('');
          contador.textContent = 'Sorteio ' + br(feitos) + ' de ' + br(N);
          pintar(cont);
        }
        if (feitos < N) requestAnimationFrame(passo); else final();
      }
      requestAnimationFrame(passo);
    }

    // roda uma vez na primeira visita, com as 18 Viradas reais
    function aoMostrar() { if (location.hash === '#sorteios-dezenas' && !jaRodou) rodar(); }
    window.addEventListener('hashchange', function () { if (location.hash !== '#sorteios-dezenas') rodada++; aoMostrar(); botao.disabled = false; });
    aoMostrar();
  }

  // ===== 2. Todos os jogos =====
  function jogos() {
    var raiz = document.querySelector('[data-tab="sorteios-jogos"]');
    if (!raiz) return;
    var campo = $id('jgN'), botao = $id('jgRodar'), parar = $id('jgParar');
    var barra = $id('jgBarra'), status = $id('jgStatus');
    var contagens = null, rodada = 0;
    var ATE = 5;  // recalculado a cada rodada pela média de sorteios por jogo

    function formatarCampo() { var v = lerNumero(campo.value); campo.value = v ? br(v) : ''; }
    campo.addEventListener('input', formatarCampo);
    campo.addEventListener('keydown', function (e) { if (e.key === 'Enter') rodar(); });
    raiz.querySelectorAll('[data-jg]').forEach(function (b) {
      b.addEventListener('click', function () { campo.value = br(+b.dataset.jg); rodar(); });
    });
    botao.addEventListener('click', rodar);
    parar.addEventListener('click', function () { rodada++; fimDaRodada(); status.textContent = 'Parado. Escolha um número e sorteie de novo.'; });
    window.addEventListener('hashchange', function () { if (location.hash !== '#sorteios-jogos' && !parar.hidden) { rodada++; fimDaRodada(); status.textContent = 'Parado ao sair da tela.'; } });

    function fimDaRodada() { botao.disabled = false; parar.hidden = true; }

    function rodar() {
      var N = Math.min(MAX_JOGOS, lerNumero(campo.value));
      if (!N) { status.textContent = 'Digite quantos sorteios quer simular.'; return; }
      campo.value = br(N);
      if (!contagens) {
        try { contagens = new Uint8Array(COMB); }
        catch (e) { status.textContent = 'Este aparelho não tem memória livre para os 50 milhões de jogos (precisa de 50 MB).'; return; }
      } else contagens.fill(0);
      var minha = ++rodada, feitos = 0;
      botao.disabled = true; parar.hidden = false;
      $id('jgResultado').hidden = true;
      barra.style.transform = 'scaleX(0)';

      function fatia() {
        if (minha !== rodada) return;
        var limite = performance.now() + 30, c = contagens;
        while (feitos < N && performance.now() < limite) {
          var fim = Math.min(N, feitos + 400000);
          for (; feitos < fim; feitos++) { var k = (Math.random() * COMB) | 0; if (c[k] < 255) c[k]++; }
        }
        barra.style.transform = 'scaleX(' + (feitos / N).toFixed(4) + ')';
        status.textContent = 'Sorteando… ' + br(feitos) + ' de ' + br(N);
        if (feitos < N) setTimeout(fatia, 0); else setTimeout(function () { if (minha === rodada) mostrar(N); }, 0);
      }
      setTimeout(fatia, 0);
    }

    function mostrar(N) {
      fimDaRodada();
      ATE = Math.min(8, Math.max(4, Math.ceil(2 * N / COMB) + 1));
      var h = histograma(contagens, ATE), esp = poisson(N / COMB, ATE);
      status.textContent = br(N) + ' sorteios feitos.';
      $id('jgNunca').textContent = br(h.grupos[0]);
      $id('jgNuncaRot').textContent = 'jogos nunca saíram (' + pctTxt(h.grupos[0] / COMB, 1) + ' dos 50.063.860) em ' + br(N) + (N === 1 ? ' sorteio' : ' sorteios');
      var teto = Math.max.apply(null, h.grupos.map(function (x) { return x / COMB; }).concat(esp)) || 1;
      $id('jgGrupos').innerHTML = h.grupos.map(function (q, k) {
        var p = q / COMB, rot = k === 0 ? 'nunca' : k === ATE ? k + '+ vezes' : k === 1 ? '1 vez' : k + ' vezes';
        return '<div class="col' + (k === 0 ? ' nunca' : '') + '">' +
          '<span class="qtd">' + br(q) + '</span>' +
          '<span class="trilho"><i class="bar" style="height:' + (p / teto * 100).toFixed(2) + '%"></i><i class="esp" style="bottom:' + (esp[k] / teto * 100).toFixed(2) + '%"></i></span>' +
          '<span class="pct">' + pctTxt(p, 1) + '</span><span class="cat">' + rot + '</span>' +
          '<span class="prev">conta: ' + pctTxt(esp[k], 1) + '</span></div>';
      }).join('');
      var seu = contagens[0], top = jogoDaPosicao(h.posMax);
      $id('jgDetalhes').innerHTML =
        '<li>O bilhete ' + [1, 2, 3, 4, 5, 6].map(function (n) { return bola(n, 'sm'); }).join('') + ' saiu <b>' + (seu === 255 ? '255 ou mais' : seu) + (seu === 1 ? ' vez' : ' vezes') + '</b>.</li>' +
        (h.max > 0 ? '<li>O jogo que mais saiu foi ' + top.map(function (n) { return bola(n, 'sm quente'); }).join('') + ', <b>' + (h.max === 255 ? '255 ou mais' : h.max) + ' vezes</b>. Nem por isso ele é mais provável no próximo sorteio.</li>' : '') +
        '<li>A linha tracejada em cada barra é o que a conta prevê (Poisson com ' + (N / COMB).toLocaleString('pt-BR', { maximumFractionDigits: 3 }) + ' sorteios por jogo, em média).</li>';
      $id('jgResultado').hidden = false;
    }
  }

  // ===== Capa: "Eu sei a combinação". Tocar nas bolas sorteia uma combinação de verdade. =====
  function capa() {
    var globo = $id('globo'), texto = $id('globoTexto');
    if (!globo) return;
    var bolas = globo.querySelectorAll('.globo-bola'), girando = false;
    globo.addEventListener('click', function () {
      if (girando) return;
      var jogo = sortearSeis(Math.random);
      var fimTexto = function () {
        texto.innerHTML = '<b>' + jogo.map(dd).join(' ') + '</b>. Uma das 50.063.860 combinações, com a mesma chance de todas. A que vai sair está lá também. Toque de novo.';
        globo.querySelector('.so-leitor').textContent = 'Sortear outra combinação';
      };
      if (reduzido()) { bolas.forEach(function (b, i) { b.textContent = dd(jogo[i]); }); fimTexto(); return; }
      girando = true; globo.classList.add('girando');
      var t0 = performance.now(), parou = 0;
      (function giro(t) {
        for (var i = 0; i < 6; i++) {
          if (t - t0 < 700 + i * 160) bolas[i].textContent = dd(1 + Math.floor(Math.random() * 60));
          else if (!bolas[i].classList.contains('parou')) { bolas[i].textContent = dd(jogo[i]); bolas[i].classList.add('parou'); parou++; }
        }
        if (parou < 6) requestAnimationFrame(giro);
        else {
          girando = false; globo.classList.remove('girando');
          setTimeout(function () { bolas.forEach(function (b) { b.classList.remove('parou'); }); }, 450);
          fimTexto();
        }
      })(t0);
    });
  }

  function init() { capa(); dezenas(); jogos(); }
  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
