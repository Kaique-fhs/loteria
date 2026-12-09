// Movimento do site: a lista fechada do spec (entrada da capa, indicador das abas, blur dos números
// ao clicar num chip e a sequência do Jogo de 7). Toque e volante são só CSS (estilo.css, "Movimento").
// O DOM só é tocado dentro de init(); as funções puras ficam em globalThis.Movimento.
(function () {
  'use strict';

  var TABS_CONHECIDAS = ['inicio', 'simulador', 'jogo-de-7', 'por-que', 'escolher', 'resultados', 'precos', 'sorteios-dezenas', 'sorteios-jogos'];
  var ATRASOS_JOGO7 = [0, 110, 210, 300, 380, 450, 510];
  var EASE_OUT = 'cubic-bezier(0.23,1,0.32,1)';
  var BOLAS_MS = 400;      // as 7 bolas entram juntas; os jogos começam depois delas
  var JOGO_MS = 360;
  var EQ_ATRASO = BOLAS_MS + ATRASOS_JOGO7[6] + JOGO_MS + 30;  // logo depois do último jogo (~1300ms)

  function deveRodarEntrada(o) {
    var hash = o.hash || '';
    return !o.jaViu && !o.reduzido &&
      (hash === '' || hash === '#simulador' || TABS_CONHECIDAS.indexOf(hash.slice(1)) === -1);
  }

  // Sequência do Jogo de 7. Só WAAPI: cancelar() devolve os elementos ao estado final estático do CSS.
  function criarSequencia(raiz, opcoes) {
    var reduzido = !!(opcoes && opcoes.reduzido);
    var animacoes = [];
    var tocou = false;  // antes da primeira exibição, cancelar() não pode tirar a espera (.aguarda): seria um quadro do estado final

    function anima(el, keyframes, opts) {
      if (!el || typeof el.animate !== 'function') return;
      opts.fill = 'both';
      animacoes.push(el.animate(keyframes, opts));
    }

    function cancelar() {
      if (!tocou) return;
      animacoes.forEach(function (a) { a.cancel(); });
      animacoes = [];
      if (raiz.classList) raiz.classList.remove('aguarda');
    }

    function tocar() {
      tocou = true;
      cancelar();
      if (reduzido) return;  // estado final direto; "Ver de novo" fica oculto
      var botao = raiz.querySelector('#seteDeNovo');
      if (botao) botao.hidden = false;

      anima(raiz.querySelector('#seteBolas'),
        [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: BOLAS_MS, easing: EASE_OUT });

      var jogos = raiz.querySelectorAll('#seteJogos .jogo');
      for (var i = 0; i < jogos.length; i++) {
        var atraso = (ATRASOS_JOGO7[i] || 0) + BOLAS_MS;
        anima(jogos[i],
          [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: JOGO_MS, delay: atraso, easing: EASE_OUT });
        anima(jogos[i].querySelector('.off'), [{ opacity: 1 }, { opacity: 0.45 }],
          { duration: JOGO_MS, delay: atraso, easing: EASE_OUT });
      }

      anima(raiz.querySelector('#seteEq'), [{ opacity: 0 }, { opacity: 1 }],
        { duration: BOLAS_MS, delay: EQ_ATRASO, easing: EASE_OUT });

      // as animações (fill backwards) já seguram o estado inicial: a espera do CSS pode sair
      if (raiz.classList) raiz.classList.remove('aguarda');
    }

    return { tocar: tocar, cancelar: cancelar };
  }

  function reduzidoAgora() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }

  function lerSessao() { try { return sessionStorage.getItem('viu-capa') === '1'; } catch (e) { return false; } }
  function gravarSessao() { try { sessionStorage.setItem('viu-capa', '1'); } catch (e) { /* sem storage: roda a cada carga */ } }
  function hashAtual() { return typeof location !== 'undefined' ? location.hash : ''; }

  // 1. Entrada da capa
  function entradaDaCapa(reduzido) {
    var ok = deveRodarEntrada({ jaViu: lerSessao(), hash: hashAtual(), reduzido: reduzido });
    if (!ok) return;
    var corpo = document.body;
    if (!corpo || !corpo.classList) return;
    gravarSessao();
    var ultimo = document.querySelector('.capa-tabela');
    var terminou = false;
    function fim() {
      if (terminou) return;
      terminou = true;
      corpo.classList.remove('entrando');
    }
    corpo.classList.add('entrando');
    if (ultimo && ultimo.addEventListener) ultimo.addEventListener('animationend', fim, { once: true });
    setTimeout(fim, 1500);  // rede de segurança
  }

  // 2. Indicador das abas: cópia laranja (.tabs-ativa) recortada sobre a aba atual
  function indicadorDasAbas() {
    var nav = document.querySelector('.tabs');
    var copia = nav && nav.querySelector('.tabs-ativa');
    if (!nav || !copia) return;
    nav.classList.add('tem-indicador');

    function posicionar() {
      var ativo = nav.querySelector('a[aria-current]');
      if (!ativo) { copia.style.clipPath = 'inset(0 100% 0 0)'; return; }
      var esq = ativo.offsetLeft;
      var dir = copia.offsetWidth - esq - ativo.offsetWidth;
      copia.style.clipPath = 'inset(0 ' + dir + 'px 0 ' + esq + 'px round 999px)';
    }
    // sem deslizar: usado na primeira pintura, em resize e quando a fonte termina de carregar
    function posicionarSemAnimar() {
      nav.classList.remove('pronto');
      posicionar();
      void nav.offsetWidth;
      nav.classList.add('pronto');
    }

    posicionar();
    requestAnimationFrame(function () { requestAnimationFrame(function () { nav.classList.add('pronto'); }); });
    window.addEventListener('hashchange', posicionar);
    window.addEventListener('resize', posicionarSemAnimar);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(posicionarSemAnimar);
  }

  // 4. Blur nos números ao clicar num chip (nunca ao digitar)
  function blurDosNumeros(reduzido) {
    var chips = document.querySelectorAll('#chipsValor button');
    if (!chips.length) return;
    var de = reduzido ? { opacity: 0.6 } : { opacity: 0.6, filter: 'blur(2px)' };
    var para = reduzido ? { opacity: 1 } : { opacity: 1, filter: 'blur(0)' };
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function () {
        ['resposta', 'lComb'].forEach(function (id) {
          var el = document.getElementById(id);
          if (el && el.animate) el.animate([de, para], { duration: reduzido ? 150 : 180, easing: EASE_OUT });
        });
      });
    }
  }

  // 5. Jogo de 7
  function jogoDeSete(reduzido) {
    var raiz = document.querySelector('.sete');
    if (!raiz) return;
    var seq = criarSequencia(raiz, { reduzido: reduzido });
    var botao = raiz.querySelector('#seteDeNovo');
    if (botao) botao.addEventListener('click', seq.tocar);
    if (reduzido) { if (botao) botao.hidden = true; return; }

    window.addEventListener('hashchange', function () {
      if (hashAtual() !== '#jogo-de-7') seq.cancelar();
    });

    var alvo = raiz.querySelector('#seteJogos');
    if (!alvo || typeof IntersectionObserver !== 'function') return;
    raiz.classList.add('aguarda');  // espera invisível até a primeira exibição
    var io = new IntersectionObserver(function (entradas) {
      if (!entradas.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      seq.tocar();
    }, { threshold: 0.4 });
    io.observe(alvo);
  }

  function init() {
    var reduzido = reduzidoAgora();
    entradaDaCapa(reduzido);
    indicadorDasAbas();
    blurDosNumeros(reduzido);
    jogoDeSete(reduzido);
  }

  globalThis.Movimento = {
    deveRodarEntrada: deveRodarEntrada,
    ATRASOS_JOGO7: ATRASOS_JOGO7,
    criarSequencia: criarSequencia,
  };

  if (typeof document !== 'undefined') {
    if (document.readyState !== 'loading') init();
    else document.addEventListener('DOMContentLoaded', init);
  }
})();
