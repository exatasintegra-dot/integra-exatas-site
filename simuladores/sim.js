/* =====================================================================
   Simuladores do Integra Exatas
   JavaScript puro, sem bibliotecas: cada simulação é desenhada em SVG
   dentro da própria página. Uso no .qmd:
       <div class="sim" data-sim="pendulo"></div>
       <script src="../../simuladores/sim.js" defer></script>
   ===================================================================== */
(function () {
  "use strict";

  // ------------------------------------------------------------ cores
  var AZUL = "#173B68", VERMELHO = "#B52C3A", OURO = "#C8962E", VERDE = "#2E7D4F",
      ROXO = "#6B4FA0", CINZA = "#8A96A3", TINTA = "#25364B";

  // ------------------------------------------------------------ números
  function br(x, n) {
    if (n === undefined) n = 2;
    if (!isFinite(x)) return "—";
    var s = Math.abs(x).toFixed(n).split(".");
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    var r = s.join(",");
    if (x < 0 && Number(r.replace(/\./g, "").replace(",", ".")) !== 0) r = "−" + r;
    return r;
  }
  // número "enxuto": tira zeros finais (2,50 -> 2,5 ; 3,00 -> 3)
  function nb(x, n) {
    var s = br(x, n === undefined ? 2 : n);
    if (s.indexOf(",") >= 0) s = s.replace(/0+$/, "").replace(/,$/, "");
    return s;
  }
  function lerNum(t) { return parseFloat(String(t).trim().replace(",", ".")); }
  function sinal(v) { return v >= 0 ? "+ " + nb(v) : "− " + nb(-v); }
  function par(v) { return v < 0 ? "(" + nb(v) + ")" : nb(v); }
  var I = function (t) { return "<i>" + t + "</i>"; };

  // ------------------------------------------------------------ DOM
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k === "style") e.style.cssText = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  // Cria o esqueleto de uma simulação: título, controles, figura(s), saída.
  function quadro(raiz, titulo, intro) {
    raiz.innerHTML = "";
    raiz.appendChild(el("div", { class: "sim-titulo" }, titulo));
    if (intro) raiz.appendChild(el("p", { class: "sim-intro" }, intro));
    var ctl = el("div", { class: "sim-controles" });
    raiz.appendChild(ctl);
    return ctl;
  }

  function slider(pai, rotulo, min, max, passo, valor, fmt, aoMudar) {
    var w = el("label", { class: "sim-slider" });
    var topo = el("span", { class: "sim-rotulo" });
    var nome = el("span", {}, rotulo), val = el("b", { class: "sim-valor" });
    topo.appendChild(nome); topo.appendChild(val);
    var inp = el("input", { type: "range", min: min, max: max, step: passo, value: valor });
    w.appendChild(topo); w.appendChild(inp); pai.appendChild(w);
    var o = {
      get v() { return parseFloat(inp.value); },
      set v(x) { inp.value = x; mostra(); },
      el: w
    };
    function mostra() { val.innerHTML = (fmt || nb)(o.v); }
    inp.addEventListener("input", function () { mostra(); aoMudar(); });
    mostra();
    return o;
  }

  function escolha(pai, rotulo, opcoes, valor, aoMudar) {
    // opcoes: [[texto, valor], ...]
    var w = el("label", { class: "sim-escolha" });
    w.appendChild(el("span", { class: "sim-rotulo" }, "<span>" + rotulo + "</span>"));
    var s = el("select");
    opcoes.forEach(function (op, i) {
      var o = el("option", { value: i }, op[0]);
      if (op[1] === valor || op[0] === valor) o.selected = true;
      s.appendChild(o);
    });
    w.appendChild(s); pai.appendChild(w);
    s.addEventListener("change", aoMudar);
    return { get v() { return opcoes[s.selectedIndex][1]; }, get texto() { return opcoes[s.selectedIndex][0]; }, el: w };
  }

  function chave(pai, rotulo, ligado, aoMudar) {
    var w = el("label", { class: "sim-chave" });
    var inp = el("input", { type: "checkbox" }); inp.checked = !!ligado;
    w.appendChild(inp); w.appendChild(el("span", { class: "sim-trilho" })); w.appendChild(el("span", {}, rotulo));
    pai.appendChild(w);
    inp.addEventListener("change", aoMudar);
    return { get v() { return inp.checked; }, el: w };
  }

  function botoes(pai, rotulo, opcoes, valor, aoMudar) {
    var w = el("div", { class: "sim-botoes" });
    if (rotulo) w.appendChild(el("span", { class: "sim-rotulo-curto" }, rotulo));
    var atual = valor, bs = [];
    opcoes.forEach(function (op) {
      var b = el("button", { type: "button" }, op);
      if (op === valor) b.className = "ativo";
      b.addEventListener("click", function () {
        atual = op; bs.forEach(function (x) { x.className = x === b ? "ativo" : ""; }); aoMudar();
      });
      bs.push(b); w.appendChild(b);
    });
    pai.appendChild(w);
    return { get v() { return atual; }, el: w };
  }

  function caixaTexto(pai, rotulo, valor, linhas, aoMudar) {
    var w = el("label", { class: "sim-dados" });
    w.appendChild(el("span", { class: "sim-rotulo" }, "<span>" + rotulo + "</span>"));
    var t = el("textarea", { rows: linhas || 5, spellcheck: "false" }); t.value = valor;
    w.appendChild(t); pai.appendChild(w);
    var tm; t.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(aoMudar, 250); });
    return { get v() { return t.value; }, el: w };
  }

  function numero(pai, rotulo, valor, passo, aoMudar) {
    var w = el("label", { class: "sim-numero" });
    w.appendChild(el("span", { class: "sim-rotulo" }, "<span>" + rotulo + "</span>"));
    var inp = el("input", { type: "number", value: valor, step: passo || "any", inputmode: "decimal" });
    w.appendChild(inp); pai.appendChild(w);
    inp.addEventListener("input", aoMudar);
    return { get v() { return lerNum(inp.value); }, el: w };
  }

  // lê linhas "x y z ..." de uma caixa de texto
  function lerTabela(txt) {
    var linhas = [], ruins = [];
    String(txt).split(/\n/).forEach(function (l, i) {
      l = l.trim(); if (!l) return;
      var p = l.split(/[\s;\t]+/).map(lerNum);
      if (p.some(function (x) { return !isFinite(x); })) ruins.push(i + 1); else linhas.push(p);
    });
    return { linhas: linhas, ruins: ruins };
  }

  // ------------------------------------------------------------ gráficos SVG
  var NS = "http://www.w3.org/2000/svg";
  function s(tag, attrs, pai) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(e);
    return e;
  }
  function passoBonito(faixa, alvo) {
    var bruto = faixa / (alvo || 6), p = Math.pow(10, Math.floor(Math.log10(bruto))), m = bruto / p;
    return p * (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10);
  }
  function tickTxt(v, passo) {
    var casas = Math.max(0, -Math.floor(Math.log10(passo) + 1e-9));
    return br(v, casas);
  }

  // Grafico(pai, {W,H, x:[min,max], y:[min,max], rx, ry, eixos, grade, igual, semEixos})
  function Grafico(pai, o) {
    var W = o.W || 640, H = o.H || 340;
    var m = o.margem || { e: 52, d: 14, t: 14, b: 40 };
    if (o.semEixos) m = { e: 6, d: 6, t: 6, b: 6 };
    var svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "sim-svg", role: "img" });
    pai.appendChild(svg);
    var x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
    if (o.igual) { // mesma escala nos dois eixos
      var sx = (W - m.e - m.d) / (x1 - x0), sy = (H - m.t - m.b) / (y1 - y0), k = Math.min(sx, sy);
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      x0 = cx - (W - m.e - m.d) / k / 2; x1 = cx + (W - m.e - m.d) / k / 2;
      y0 = cy - (H - m.t - m.b) / k / 2; y1 = cy + (H - m.t - m.b) / k / 2;
    }
    function X(x) { return m.e + (x - x0) / (x1 - x0) * (W - m.e - m.d); }
    function Y(y) { return H - m.b - (y - y0) / (y1 - y0) * (H - m.t - m.b); }
    var clipId = "c" + Math.random().toString(36).slice(2);
    var defs = s("defs", {}, svg);
    var cp = s("clipPath", { id: clipId }, defs);
    s("rect", { x: m.e, y: m.t, width: W - m.e - m.d, height: H - m.t - m.b }, cp);
    var fundo = s("g", {}, svg), area = s("g", { "clip-path": "url(#" + clipId + ")" }, svg), topo = s("g", {}, svg);

    if (!o.semEixos) {
      var px = passoBonito(x1 - x0, o.ticksX || 7), py = passoBonito(y1 - y0, o.ticksY || 6);
      for (var v = Math.ceil(x0 / px) * px; v <= x1 + 1e-9; v += px) {
        s("line", { x1: X(v), x2: X(v), y1: m.t, y2: H - m.b, class: "sim-grade" }, fundo);
        var t = s("text", { x: X(v), y: H - m.b + 16, class: "sim-tick", "text-anchor": "middle" }, fundo);
        t.textContent = tickTxt(Math.abs(v) < 1e-12 ? 0 : v, px);
      }
      for (v = Math.ceil(y0 / py) * py; v <= y1 + 1e-9; v += py) {
        s("line", { x1: m.e, x2: W - m.d, y1: Y(v), y2: Y(v), class: "sim-grade" }, fundo);
        t = s("text", { x: m.e - 7, y: Y(v) + 4, class: "sim-tick", "text-anchor": "end" }, fundo);
        t.textContent = tickTxt(Math.abs(v) < 1e-12 ? 0 : v, py);
      }
      if (x0 <= 0 && x1 >= 0) s("line", { x1: X(0), x2: X(0), y1: m.t, y2: H - m.b, class: "sim-eixo" }, fundo);
      if (y0 <= 0 && y1 >= 0) s("line", { x1: m.e, x2: W - m.d, y1: Y(0), y2: Y(0), class: "sim-eixo" }, fundo);
      s("rect", { x: m.e, y: m.t, width: W - m.e - m.d, height: H - m.b - m.t, class: "sim-moldura" }, fundo);
      if (o.rx) { t = s("text", { x: (m.e + W - m.d) / 2, y: H - 6, class: "sim-rotulo-eixo", "text-anchor": "middle" }, fundo); t.innerHTML = o.rx; }
      if (o.ry) { t = s("text", { x: 14, y: (m.t + H - m.b) / 2, class: "sim-rotulo-eixo", "text-anchor": "middle", transform: "rotate(-90 14 " + (m.t + H - m.b) / 2 + ")" }, fundo); t.innerHTML = o.ry; }
    }
    function d(xs, ys) {
      var p = "";
      for (var i = 0; i < xs.length; i++) if (isFinite(ys[i])) p += (p && isFinite(ys[i - 1]) ? "L" : "M") + X(xs[i]).toFixed(1) + " " + Y(ys[i]).toFixed(1);
      return p;
    }
    var api = {
      X: X, Y: Y, svg: svg, W: W, H: H,
      linha: function (xs, ys, st) {
        st = st || {};
        return s("path", { d: d(xs, ys), fill: "none", stroke: st.cor || AZUL, "stroke-width": st.esp || 2.4,
          "stroke-dasharray": st.traco || "", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: st.op || 1 }, st.cima ? topo : area);
      },
      funcao: function (f, st, n) {
        n = n || 300; var xs = [], ys = [];
        var a = st && st.de !== undefined ? st.de : x0, b = st && st.ate !== undefined ? st.ate : x1;
        for (var i = 0; i <= n; i++) { var x = a + (b - a) * i / n; xs.push(x); ys.push(f(x)); }
        return api.linha(xs, ys, st);
      },
      preenche: function (xs, ya, yb, st) {
        var p = d(xs, ya);
        for (var i = xs.length - 1; i >= 0; i--) p += "L" + X(xs[i]).toFixed(1) + " " + Y(yb[i]).toFixed(1);
        return s("path", { d: p + "Z", fill: (st && st.cor) || VERMELHO, opacity: (st && st.op) || 0.18, stroke: "none" }, area);
      },
      ponto: function (x, y, st) {
        st = st || {};
        return s(st.quadrado ? "rect" : "circle", st.quadrado
          ? { x: X(x) - 6, y: Y(y) - 6, width: 12, height: 12, fill: st.cor || VERMELHO }
          : { cx: X(x), cy: Y(y), r: st.r || 6, fill: st.vazio ? "#fff" : (st.cor || VERMELHO), stroke: st.cor || VERMELHO, "stroke-width": st.vazio ? 2.5 : 0 }, topo);
      },
      texto: function (x, y, html, st) {
        st = st || {};
        var t = s("text", { x: X(x) + (st.dx || 0), y: Y(y) + (st.dy || 0), class: "sim-anot", fill: st.cor || TINTA,
          "text-anchor": st.ancora || "start", "font-size": st.tam || 15, "font-weight": st.negrito ? 700 : 400 }, topo);
        t.innerHTML = html; return t;
      },
      seta: function (xa, ya, xb, yb, st) {
        st = st || {};
        var cor = st.cor || AZUL, w = st.esp || 3;
        var ax = X(xa), ay = Y(ya), bx = X(xb), by = Y(yb), L = Math.hypot(bx - ax, by - ay);
        if (L < 1) return;
        var ux = (bx - ax) / L, uy = (by - ay) / L, h = Math.min(14, L * 0.45), lw = h * 0.5;
        var cx = bx - ux * h, cy = by - uy * h;
        var g = s("g", {}, topo);
        s("line", { x1: ax, y1: ay, x2: cx, y2: cy, stroke: cor, "stroke-width": w, "stroke-dasharray": st.traco || "" }, g);
        s("path", { d: "M" + bx + " " + by + "L" + (cx - uy * lw) + " " + (cy + ux * lw) + "L" + (cx + uy * lw) + " " + (cy - ux * lw) + "Z", fill: cor }, g);
        return g;
      },
      legenda: function (itens) { // [[cor, texto, tracejado?], ...]
        var g = s("g", {}, topo), y = m.t + 18, larg = 0;
        var caixa = s("rect", { x: 0, y: m.t + 6, rx: 6, fill: "#fff", opacity: 0.92, stroke: "#e2e7ee" }, g);
        itens.forEach(function (it, i) {
          s("line", { x1: m.e + 18, x2: m.e + 42, y1: y + i * 20, y2: y + i * 20, stroke: it[0], "stroke-width": 3, "stroke-dasharray": it[2] ? "7 5" : "" }, g);
          var t = s("text", { x: m.e + 50, y: y + i * 20 + 5, class: "sim-leg" }, g); t.innerHTML = it[1];
          larg = Math.max(larg, it[1].replace(/<[^>]+>/g, "").length * 7.4);
        });
        caixa.setAttribute("x", m.e + 8); caixa.setAttribute("width", larg + 52); caixa.setAttribute("height", itens.length * 20 + 6);
      },
      grupo: function () { return s("g", {}, topo); }
    };
    return api;
  }

  function figuras(raiz, n) {
    var w = el("div", { class: "sim-figuras" + (n > 1 ? " duas" : "") });
    raiz.appendChild(w);
    var r = [];
    for (var i = 0; i < n; i++) { var f = el("div", { class: "sim-fig" }); w.appendChild(f); r.push(f); }
    return r;
  }
  function saida(raiz) { var o = el("div", { class: "sim-saida" }); raiz.appendChild(o); return o; }
  function aviso(txt) { return '<div class="sim-aviso">' + txt + "</div>"; }
  function limpa(no) { no.innerHTML = ""; return no; }

  function tabelaHTML(cab, linhas) {
    return '<table class="sim-tabela"><thead><tr>' + cab.map(function (c) { return "<th>" + c + "</th>"; }).join("") +
      "</tr></thead><tbody>" + linhas.map(function (l) { return "<tr>" + l.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
  }
  // ajuste por mínimos quadrados de y = k x (reta pela origem)
  function ajusteOrigem(xs, ys) {
    var sxy = 0, sxx = 0; for (var i = 0; i < xs.length; i++) { sxy += xs[i] * ys[i]; sxx += xs[i] * xs[i]; }
    var k = sxy / sxx, med = ys.reduce(function (a, b) { return a + b; }, 0) / ys.length, sr = 0, st = 0;
    for (i = 0; i < xs.length; i++) { sr += Math.pow(ys[i] - k * xs[i], 2); st += Math.pow(ys[i] - med, 2); }
    return { k: k, r2: st > 0 ? 1 - sr / st : 1 };
  }
  // ajuste de y = a x + b
  function ajusteReta(xs, ys) {
    var n = xs.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (var i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; }
    var a = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    return { a: a, b: (sy - a * sx) / n };
  }
  function maxi(a) { return Math.max.apply(null, a); }
  function mini(a) { return Math.min.apply(null, a); }

  var SIMS = {};

  // =================================================================
  // MATEMÁTICA 1 — Conjuntos numéricos e intervalos
  // =================================================================
  SIMS.conjuntos = function (raiz) {
    var R2 = Math.SQRT2, PI = Math.PI;
    var NUM = [["7", 7, 0], ["0", 0, 0], ["−4", -4, 1], ["−3/4", -0.75, 2], ["1/3 = 0,333…", 1 / 3, 2],
      ["2,5 = 5/2", 2.5, 2], ["√4 = 2", 2, 0], ["√2", R2, 3], ["π", PI, 3], ["−√5", -Math.sqrt(5), 3]];
    var ctl = quadro(raiz, "Onde mora cada número?",
      "Escolha um número e veja a que conjuntos ele pertence e onde ele fica na reta real. Lembre: ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ.");
    var num = escolha(ctl, "Número", NUM.map(function (n) { return [n[0], n]; }), "√2", desenha1);
    var fig = figuras(raiz, 2), out1 = saida(raiz);

    raiz.appendChild(el("div", { class: "sim-titulo sim-sub" }, "Monte um intervalo"));
    raiz.appendChild(el("p", { class: "sim-intro" }, "Arraste as extremidades e escolha se cada uma pertence ao intervalo (bolinha cheia) ou não (bolinha vazia)."));
    var ctl2 = el("div", { class: "sim-controles" }); raiz.appendChild(ctl2);
    var ea = slider(ctl2, "extremidade " + I("a"), -5, 5, 0.5, -2, nb, desenha2);
    var eb = slider(ctl2, "extremidade " + I("b"), -5, 5, 0.5, 3, nb, desenha2);
    var fa = chave(ctl2, I("a") + " pertence", true, desenha2);
    var fb = chave(ctl2, I("b") + " pertence", false, desenha2);
    var inf = escolha(ctl2, "Intervalo infinito", [["nenhum", 0], ["−∞ à esquerda", -1], ["+∞ à direita", 1]], 0, desenha2);
    var fig2 = el("div", { class: "sim-fig" }); raiz.appendChild(fig2);
    var out2 = saida(raiz);

    function desenha1() {
      var n = num.v, nivel = n[2];
      var g = Grafico(limpa(fig[0]), { W: 420, H: 300, x: [0, 420], y: [0, 300], semEixos: true });
      var nomes = ["ℕ  naturais", "ℤ  inteiros", "ℚ  racionais", "ℝ  reais"];
      for (var j = 3; j >= 0; j--) {
        var mg = 26 * (3 - j), ativo = j === nivel, cor = ativo ? VERMELHO : AZUL;
        var base = 10 + mg, teto = 290 - mg;
        s("rect", { x: g.X(10 + mg), y: g.Y(teto), width: g.X(410 - mg) - g.X(10 + mg), height: g.Y(base) - g.Y(teto),
          rx: 16, fill: ativo ? "#FBEFF0" : "#fff", stroke: cor, "stroke-width": ativo ? 2.5 : 1.3 }, g.svg.lastChild);
        g.texto(22 + mg, teto - 18, nomes[j], { cor: cor, tam: 15, negrito: ativo });
      }
      // ponto na faixa de baixo do conjunto certo
      var yp = 10 + 26 * (3 - nivel) * 1 + 13;
      g.ponto(190, yp, { r: 7 });
      g.texto(204, yp, "<tspan font-weight='700'>" + n[0] + "</tspan>", { cor: VERMELHO, dy: 5, tam: 16 });

      var r = Grafico(limpa(fig[1]), { W: 420, H: 300, x: [-5.6, 7.6], y: [-1, 1], semEixos: true });
      r.linha([-5.4, 7.4], [0, 0], { cor: "#5B6B7C", esp: 1.6 });
      for (var x = -5; x <= 7; x++) {
        r.linha([x, x], [-0.06, 0.06], { cor: "#5B6B7C", esp: 1.4 });
        r.texto(x, -0.22, nb(x), { ancora: "middle", tam: 13, cor: CINZA });
      }
      r.seta(n[1], 0.62, n[1], 0.1, { cor: VERMELHO, esp: 2 });
      r.texto(n[1], 0.7, n[0], { ancora: "middle", cor: VERMELHO, negrito: true, tam: 16 });
      r.ponto(n[1], 0, { r: 7 });
      r.texto(0.9, 0.92, "na reta real", { ancora: "middle", cor: AZUL, tam: 14 });

      var C = ["ℕ", "ℤ", "ℚ", "ℝ"];
      var exp = ["É um número natural, então pertence a todos os conjuntos.",
        "É inteiro negativo: não é natural, mas é inteiro (e, portanto, racional e real).",
        "Pode ser escrito como fração de inteiros, mas não é inteiro: é racional (e real).",
        "Não pode ser escrito como fração de inteiros: sua representação decimal é infinita e não periódica. É <b>irracional</b>: pertence a ℝ, mas não a ℚ."][nivel];
      out1.innerHTML = "<p><b>Pertence a:</b> " + C.slice(nivel).join(", ") +
        (nivel ? " &nbsp;·&nbsp; <b>não pertence a:</b> " + C.slice(0, nivel).join(", ") : "") + "</p><p>" + exp + "</p>";
    }
    function desenha2() {
      var a = ea.v, b = eb.v, esq = inf.v === -1, dir = inf.v === 1;
      if (!esq && !dir && (a > b || (a === b && !(fa.v && fb.v)))) {
        limpa(fig2); out2.innerHTML = aviso("Para formar um intervalo, a extremidade esquerda precisa ser <b>menor</b> que a direita."); return;
      }
      var g = Grafico(limpa(fig2), { W: 720, H: 110, x: [-6.8, 6.8], y: [-0.8, 0.5], semEixos: true });
      g.linha([-6.6, 6.6], [0, 0], { cor: "#5B6B7C", esp: 1.6 });
      for (var x = -6; x <= 6; x++) { g.linha([x, x], [-0.07, 0.07], { cor: "#5B6B7C", esp: 1.4 }); g.texto(x, -0.4, nb(x), { ancora: "middle", tam: 13, cor: CINZA }); }
      var xa = esq ? -6.6 : a, xb = dir ? 6.6 : b;
      g.linha([xa, xb], [0, 0], { cor: VERMELHO, esp: 7 });
      if (esq) g.seta(-6.0, 0, -6.75, 0, { cor: VERMELHO, esp: 4 }); else g.ponto(a, 0, { r: 8, vazio: !fa.v });
      if (dir) g.seta(6.0, 0, 6.75, 0, { cor: VERMELHO, esp: 4 }); else g.ponto(b, 0, { r: 8, vazio: !fb.v });
      var ab = esq ? "]−∞" : (fa.v ? "[" : "]") + nb(a), fe = dir ? "+∞[" : nb(b) + (fb.v ? "]" : "[");
      var cond = (esq ? "" : nb(a) + (fa.v ? " ≤ " : " < ")) + I("x") + (dir ? "" : (fb.v ? " ≤ " : " < ") + nb(b));
      out2.innerHTML = "<p><b>Notação de intervalo:</b> <span class='sim-mat'>" + ab + " ; " + fe + "</span> &nbsp;&nbsp; <b>Notação de conjunto:</b> <span class='sim-mat'>{" + I("x") + " ∈ ℝ | " + cond + "}</span></p>";
    }
    desenha1(); desenha2();
  };

  // =================================================================
  // MATEMÁTICA 2 — Equação do 1º grau
  // =================================================================
  SIMS.eq1grau = function (raiz) {
    var ctl = quadro(raiz, "Resolvendo " + I("ax") + " + " + I("b") + " = " + I("c"),
      "Mude os coeficientes e acompanhe os passos da resolução. No gráfico, a solução é o ponto em que a reta " + I("y") + " = " + I("ax") + " + " + I("b") + " encontra a reta horizontal " + I("y") + " = " + I("c") + ".");
    var A = slider(ctl, I("a"), -5, 5, 0.5, 2, nb, d), B = slider(ctl, I("b"), -10, 10, 1, 3, nb, d), C = slider(ctl, I("c"), -15, 15, 1, 11, nb, d);
    var out = saida(raiz), fig = figuras(raiz, 1)[0];
    function d() {
      var a = A.v, b = B.v, c = C.v, x = null;
      var eq = nb(a) + I("x") + " " + sinal(b) + " = " + nb(c);
      if (a !== 0) {
        x = (c - b) / a;
        out.innerHTML = tabelaHTML(["Passo", "O que fazemos", "Equação"], [
          ["1", "equação inicial", eq],
          ["2", (b >= 0 ? "tiramos " + nb(b) : "somamos " + nb(-b)) + " dos dois lados", nb(a) + I("x") + " = " + nb(c) + " " + sinal(-b) + " = " + nb(c - b)],
          ["3", "dividimos os dois lados por " + par(a), I("x") + " = " + nb(c - b) + " / " + par(a) + " = <b>" + nb(x, 3) + "</b>"]
        ]) + "<p><b>Verificação:</b> " + nb(a) + " · " + par(+x.toFixed(3)) + " " + sinal(b) + " = " + nb(a * x + b, 3) + " ✓</p>";
      } else {
        out.innerHTML = aviso("Com " + I("a") + " = 0 a equação vira " + nb(b) + " = " + nb(c) + ", que " +
          (b === c ? "é <b>sempre verdadeira</b>: qualquer " + I("x") + " é solução." : "é <b>falsa</b>: nenhum " + I("x") + " resolve a equação."));
      }
      var g = Grafico(limpa(fig), { W: 680, H: 340, x: [-12, 12], y: [-25, 25], rx: "x", ry: "y" });
      g.funcao(function (t) { return a * t + b; }, { cor: AZUL });
      g.funcao(function () { return c; }, { cor: OURO, traco: "8 6" });
      if (x !== null && Math.abs(x) <= 12) {
        g.linha([x, x], [-25, c], { cor: VERMELHO, esp: 1.2, traco: "3 4" });
        g.ponto(x, c); g.texto(x, c, I("x") + " = " + nb(x, 2), { dx: 10, dy: -12, cor: VERMELHO, negrito: true });
      }
      g.legenda([[AZUL, I("y") + " = " + nb(a) + I("x") + " " + sinal(b)], [OURO, I("y") + " = " + nb(c), 1]]);
    }
    d();
  };

  // =================================================================
  // MATEMÁTICA 3 — Equação do 2º grau
  // =================================================================
  SIMS.eq2grau = function (raiz) {
    var ctl = quadro(raiz, "A parábola " + I("y") + " = " + I("ax") + "² + " + I("bx") + " + " + I("c"),
      "Mova os coeficientes e observe o discriminante Δ = " + I("b") + "² − 4" + I("ac") + ", as raízes, o vértice e as relações de Girard.");
    var A = slider(ctl, I("a"), -3, 3, 0.25, 1, nb, d), B = slider(ctl, I("b"), -8, 8, 0.5, -2, nb, d), C = slider(ctl, I("c"), -8, 8, 0.5, -3, nb, d);
    var fig = figuras(raiz, 1)[0], out = saida(raiz);
    function d() {
      var a = A.v, b = B.v, c = C.v;
      if (a === 0) { limpa(fig); out.innerHTML = aviso("Com " + I("a") + " = 0 a equação deixa de ser do 2º grau: o gráfico vira uma reta. Escolha " + I("a") + " ≠ 0."); return; }
      var D = b * b - 4 * a * c, xv = -b / (2 * a), yv = -D / (4 * a);
      var ylo = Math.min(yv, 0) - 4, yhi = Math.max(yv, 0) + 4;
      var g = Grafico(limpa(fig), { W: 680, H: 360, x: [xv - 6, xv + 6], y: [Math.min(ylo, -10), Math.max(yhi, 10)], rx: "x", ry: "y" });
      g.linha([xv, xv], [-1e3, 1e3], { cor: ROXO, esp: 1.2, traco: "6 5" });
      g.funcao(function (x) { return a * x * x + b * x + c; }, { cor: AZUL, esp: 2.8 });
      g.ponto(xv, yv, { quadrado: true, cor: OURO });
      g.texto(xv, yv, "V (" + nb(xv) + " ; " + nb(yv) + ")", { dx: 10, dy: a > 0 ? 22 : -12, cor: OURO, negrito: true });
      var raizes, gir;
      if (D > 0) {
        var r1 = (-b - Math.sqrt(D)) / (2 * a), r2 = (-b + Math.sqrt(D)) / (2 * a), t = Math.min(r1, r2); r2 = Math.max(r1, r2); r1 = t;
        g.ponto(r1, 0); g.ponto(r2, 0);
        raizes = "Duas raízes reais distintas: " + I("x") + "<sub>1</sub> = <b>" + nb(r1, 3) + "</b> e " + I("x") + "<sub>2</sub> = <b>" + nb(r2, 3) + "</b>.";
        gir = "Soma " + I("x") + "<sub>1</sub> + " + I("x") + "<sub>2</sub> = −" + I("b") + "/" + I("a") + " = " + nb(-b / a, 3) + " &nbsp;·&nbsp; Produto " + I("x") + "<sub>1</sub>" + I("x") + "<sub>2</sub> = " + I("c") + "/" + I("a") + " = " + nb(c / a, 3);
      } else if (D === 0) {
        g.ponto(xv, 0);
        raizes = "Uma raiz real dupla: " + I("x") + "<sub>1</sub> = " + I("x") + "<sub>2</sub> = <b>" + nb(xv, 3) + "</b> (a parábola só toca o eixo " + I("x") + ").";
        gir = "Soma = " + nb(-b / a, 3) + " &nbsp;·&nbsp; Produto = " + nb(c / a, 3);
      } else {
        raizes = "Nenhuma raiz real: a parábola não corta o eixo " + I("x") + ".";
        gir = "As relações de Girard continuam valendo para as raízes complexas, que não aparecem no gráfico.";
      }
      out.innerHTML = "<p>Δ = " + I("b") + "² − 4" + I("ac") + " = " + par(b) + "² − 4 · " + par(a) + " · " + par(c) + " = <b>" + nb(D) + "</b> (" + (D > 0 ? "&gt; 0" : D === 0 ? "= 0" : "&lt; 0") + ")</p><p>" + raizes + "</p><p>" + gir + "</p><p>Como " + I("a") + (a > 0 ? " &gt; 0" : " &lt; 0") +
        ", a concavidade é voltada para " + (a > 0 ? "cima" : "baixo") + " e o vértice é ponto de <b>" + (a > 0 ? "mínimo" : "máximo") + "</b>: " + I("y") + "<sub>v</sub> = −Δ/(4" + I("a") + ") = " + nb(yv, 3) + ".</p>";
    }
    d();
  };

  // =================================================================
  // FÍSICA 1 — Velocidade média e instantânea
  // =================================================================
  SIMS.cinematica = function (raiz) {
    var ctl = quadro(raiz, "Da velocidade média à instantânea",
      "A posição é " + I("s") + "(" + I("t") + ") = " + I("s") + "<sub>0</sub> + " + I("v") + "<sub>0</sub>" + I("t") + " + ½" + I("at") + "². A reta vermelha liga dois instantes: sua inclinação é a <b>velocidade média</b>. A reta azul tracejada é a tangente em " + I("t") + "<sub>1</sub>: sua inclinação é a <b>velocidade instantânea</b>. Diminua Δ" + I("t") + " e veja uma se aproximar da outra.");
    var S0 = slider(ctl, I("s") + "<sub>0</sub> (m)", -10, 10, 1, 2, nb, d), V0 = slider(ctl, I("v") + "<sub>0</sub> (m/s)", -6, 6, 0.5, 1, nb, d),
      A = slider(ctl, I("a") + " (m/s²)", -3, 3, 0.25, 1, nb, d), T1 = slider(ctl, I("t") + "<sub>1</sub> (s)", 0, 7, 0.1, 2, function (v) { return nb(v, 1); }, d),
      DT = slider(ctl, "Δ" + I("t") + " (s)", 0.05, 4, 0.05, 3, nb, d);
    var f = figuras(raiz, 2), out = saida(raiz);
    function d() {
      var s0 = S0.v, v0 = V0.v, a = A.v, t1 = T1.v, dt = DT.v, t2 = t1 + dt;
      var s = function (t) { return s0 + v0 * t + 0.5 * a * t * t; };
      var vm = (s(t2) - s(t1)) / dt, vi = v0 + a * t1;
      var ys = [], i; for (i = 0; i <= 100; i++) ys.push(s(i / 10));
      var lo = Math.min(mini(ys), 0), hi = Math.max(maxi(ys), 1), pad = (hi - lo) * 0.08;
      var g = Grafico(limpa(f[0]), { W: 520, H: 340, x: [0, 10], y: [lo - pad, hi + pad], rx: "t (s)", ry: "s (m)" });
      g.funcao(s, { cor: TINTA, esp: 2.6 });
      g.funcao(function (t) { return s(t1) + vm * (t - t1); }, { cor: VERMELHO, esp: 2 });
      g.funcao(function (t) { return s(t1) + vi * (t - t1); }, { cor: AZUL, esp: 2, traco: "8 6" });
      g.ponto(t1, s(t1)); g.ponto(t2, s(t2));
      g.legenda([[VERMELHO, "secante: v<tspan baseline-shift='sub' font-size='10'>m</tspan> = " + br(vm) + " m/s"], [AZUL, "tangente: v(" + br(t1, 1) + ") = " + br(vi) + " m/s", 1]]);
      var vs = [v0, v0 + a * 10], vlo = Math.min(mini(vs), 0), vhi = Math.max(maxi(vs), 0.5), vp = (vhi - vlo) * 0.1;
      var h = Grafico(limpa(f[1]), { W: 520, H: 340, x: [0, 10], y: [vlo - vp, vhi + vp], rx: "t (s)", ry: "v (m/s)" });
      var xs = [], ya = [], yb = []; for (i = 0; i <= 40; i++) { var t = t1 + dt * i / 40; xs.push(t); ya.push(v0 + a * t); yb.push(0); }
      h.preenche(xs, ya, yb, { cor: VERMELHO, op: 0.2 });
      h.funcao(function (t) { return v0 + a * t; }, { cor: OURO, esp: 2.6 });
      h.legenda([[OURO, "v(t)"], [VERMELHO, "área = Δs = " + br(s(t2) - s(t1)) + " m"]]);
      out.innerHTML = "<p>" + I("v") + "<sub>m</sub> = [" + I("s") + "(" + I("t") + "<sub>2</sub>) − " + I("s") + "(" + I("t") + "<sub>1</sub>)] / Δ" + I("t") + " = (" + br(s(t2)) + " − " + par(+s(t1).toFixed(2)) + ") / " + br(dt) + " = <b>" + br(vm) + " m/s</b> &nbsp;·&nbsp; " +
        I("v") + "(" + I("t") + "<sub>1</sub>) = " + I("v") + "<sub>0</sub> + " + I("at") + "<sub>1</sub> = <b>" + br(vi) + " m/s</b></p><p>Diferença entre as duas: <b>" + br(Math.abs(vm - vi), 3) +
        " m/s</b>. No MRUV ela vale exatamente ½" + I("a") + "Δ" + I("t") + ", por isso some quando Δ" + I("t") + " → 0.</p>";
    }
    d();
  };

  // =================================================================
  // FÍSICA 2 — Soma de vetores
  // =================================================================
  SIMS.vetores = function (raiz) {
    var ctl = quadro(raiz, "Somando dois vetores",
      "Escolha o módulo e o ângulo (medido a partir do eixo " + I("x") + ") de cada vetor. Compare as regras do polígono e do paralelogramo e acompanhe as componentes e os produtos escalar e vetorial.");
    var grau = function (v) { return nb(v, 0) + "°"; };
    var MA = slider(ctl, "|<b>a</b>|", 0, 10, 0.5, 4, nb, d), GA = slider(ctl, "ângulo de <b>a</b>", 0, 360, 5, 0, grau, d),
      MB = slider(ctl, "|<b>b</b>|", 0, 10, 0.5, 3, nb, d), GB = slider(ctl, "ângulo de <b>b</b>", 0, 360, 5, 90, grau, d);
    var regra = botoes(ctl, "Regra", ["polígono", "paralelogramo"], "polígono", d);
    var comp = chave(ctl, "mostrar componentes de <b>R</b>", true, d);
    var lado = el("div", { class: "sim-lado" }); raiz.appendChild(lado);
    var fig = el("div", { class: "sim-fig" }), out = el("div", { class: "sim-saida" }); lado.appendChild(fig); lado.appendChild(out);
    function d() {
      var ra = GA.v * Math.PI / 180, rb = GB.v * Math.PI / 180;
      var A = [MA.v * Math.cos(ra), MA.v * Math.sin(ra)], B = [MB.v * Math.cos(rb), MB.v * Math.sin(rb)], R = [A[0] + B[0], A[1] + B[1]];
      var mR = Math.hypot(R[0], R[1]), thR = ((Math.atan2(R[1], R[0]) * 180 / Math.PI) + 360) % 360;
      var alfa = ((GB.v - GA.v) % 360 + 360) % 360, dot = A[0] * B[0] + A[1] * B[1], cross = A[0] * B[1] - A[1] * B[0];
      var L = Math.max(4, MA.v + MB.v) * 1.12;
      var g = Grafico(limpa(fig), { W: 440, H: 440, x: [-L, L], y: [-L, L], igual: true, rx: "x", ry: "y" });
      if (regra.v === "paralelogramo") {
        g.linha([A[0], R[0]], [A[1], R[1]], { cor: CINZA, esp: 1.4, traco: "6 5" });
        g.linha([B[0], R[0]], [B[1], R[1]], { cor: CINZA, esp: 1.4, traco: "6 5" });
      }
      if (comp.v && mR > 1e-9) {
        g.linha([R[0], R[0]], [0, R[1]], { cor: "#1E1E1E", esp: 1.2, traco: "3 4" });
        g.linha([0, R[0]], [R[1], R[1]], { cor: "#1E1E1E", esp: 1.2, traco: "3 4" });
        g.linha([0, R[0]], [0, 0], { cor: "#1E1E1E", esp: 6, op: 0.25 });
        g.linha([0, 0], [0, R[1]], { cor: "#1E1E1E", esp: 6, op: 0.25 });
      }
      g.seta(0, 0, A[0], A[1], { cor: AZUL });
      g.texto(A[0] / 2, A[1] / 2, "<tspan font-weight='700'>a</tspan>", { cor: AZUL, dx: 8, dy: -8, tam: 17 });
      var bx = regra.v === "polígono" ? A : [0, 0];
      g.seta(bx[0], bx[1], bx[0] + B[0], bx[1] + B[1], { cor: VERMELHO });
      g.texto(bx[0] + B[0] / 2, bx[1] + B[1] / 2, "<tspan font-weight='700'>b</tspan>", { cor: VERMELHO, dx: 8, dy: -8, tam: 17 });
      if (mR > 1e-9) { g.seta(0, 0, R[0], R[1], { cor: "#1E1E1E", esp: 3.4 }); g.texto(R[0] * 0.55, R[1] * 0.55, "<tspan font-weight='700'>R</tspan>", { cor: "#1E1E1E", dx: -18, dy: 18, tam: 17 }); }
      var v = function (u) { return "(" + br(u[0]) + " ; " + br(u[1]) + ")"; };
      var lc = MA.v * MA.v + MB.v * MB.v + 2 * MA.v * MB.v * Math.cos(alfa * Math.PI / 180);
      out.innerHTML = tabelaHTML(["", "componentes", "módulo"], [["<b>a</b>", v(A), br(MA.v)], ["<b>b</b>", v(B), br(MB.v)], ["<b>R</b> = <b>a</b> + <b>b</b>", v(R), "<b>" + br(mR) + "</b>"]]) +
        "<p><b>Lei dos cossenos:</b> |<b>R</b>|² = " + I("a") + "² + " + I("b") + "² + 2" + I("ab") + " cos α, com α = " + nb(alfa, 0) + "°: √" + br(lc) + " = " + br(mR) + " ✓</p>" +
        "<p><b>Direção de R:</b> " + br(thR, 1) + "° com o eixo " + I("x") + ".</p>" +
        "<p><b>Produto escalar:</b> <b>a</b>·<b>b</b> = " + I("a") + "<sub>x</sub>" + I("b") + "<sub>x</sub> + " + I("a") + "<sub>y</sub>" + I("b") + "<sub>y</sub> = <b>" + br(dot) + "</b>" + (Math.abs(dot) < 1e-9 && MA.v * MB.v > 0 ? " (vetores perpendiculares!)" : "") + "</p>" +
        "<p><b>Produto vetorial:</b> <b>a</b> × <b>b</b> = (" + br(cross) + ") <b>k̂</b>; seu módulo, " + I("ab") + "|sen α| = " + br(Math.abs(cross)) + ", é a área do paralelogramo.</p>";
    }
    d();
  };

  // =================================================================
  // FÍSICA 3 — Lançamentos
  // =================================================================
  SIMS.lancamentos = function (raiz) {
    var ctl = quadro(raiz, "Simulador de lançamentos",
      "Escolha a velocidade inicial " + I("v") + "<sub>0</sub>, o ângulo θ, a altura de partida e o lugar do lançamento. A curva tracejada usa o ângulo complementar 90° − θ: do chão, ela tem o <b>mesmo alcance</b>.");
    var V0 = slider(ctl, I("v") + "<sub>0</sub> (m/s)", 1, 40, 1, 20, nb, d), TH = slider(ctl, "θ", 0, 90, 1, 35, function (v) { return v + "°"; }, d),
      H0 = slider(ctl, "altura inicial " + I("h") + "<sub>0</sub> (m)", 0, 40, 1, 0, nb, d),
      G = escolha(ctl, "Onde", [["Terra (9,8 m/s²)", 9.8], ["Lua (1,6 m/s²)", 1.6], ["Marte (3,7 m/s²)", 3.7], ["Júpiter (24,8 m/s²)", 24.8]], 9.8, d);
    var bt = el("button", { type: "button", class: "sim-acao" }, "▶ Lançar"); ctl.appendChild(bt);
    var fig = figuras(raiz, 1)[0], out = saida(raiz), g, bola, anim;
    function traj(th) {
      var r = th * Math.PI / 180, v0 = V0.v, gg = G.v, h0 = H0.v, vx = v0 * Math.cos(r), vy = v0 * Math.sin(r);
      return { vx: vx, vy: vy, T: (vy + Math.sqrt(vy * vy + 2 * gg * h0)) / gg, y: function (t) { return h0 + vy * t - 0.5 * gg * t * t; } };
    }
    function d() {
      cancelAnimationFrame(anim);
      var gg = G.v, h0 = H0.v, a = traj(TH.v), c = traj(90 - TH.v);
      var ts = a.vy / gg, H = h0 + a.vy * a.vy / (2 * gg), A = a.vx * a.T;
      var Hc = h0 + c.vy * c.vy / (2 * gg), Ac = c.vx * c.T;
      g = Grafico(limpa(fig), { W: 720, H: 340, x: [0, Math.max(A, Ac, 1) * 1.08], y: [0, Math.max(H, Hc, 1) * 1.18], rx: "x (m)", ry: "y (m)" });
      var curva = function (p, st) { var xs = [], ys = []; for (var i = 0; i <= 200; i++) { var t = p.T * i / 200; xs.push(p.vx * t); ys.push(p.y(t)); } g.linha(xs, ys, st); };
      if (h0 > 0) g.linha([0, 0], [0, h0], { cor: "#5B6B7C", esp: 6, op: 0.5 });
      curva(c, { cor: CINZA, esp: 1.8, traco: "7 6" });
      curva(a, { cor: AZUL, esp: 3 });
      g.ponto(a.vx * ts, H, { cor: OURO }); g.texto(a.vx * ts, H, "H = " + br(H, 1) + " m", { dx: 8, dy: -10, cor: OURO, negrito: true });
      g.ponto(A, 0); g.texto(A, 0, "A = " + br(A, 1) + " m", { dx: -8, dy: -12, ancora: "end", cor: VERMELHO, negrito: true });
      g.legenda([[AZUL, "θ = " + TH.v + "°"], [CINZA, "ângulo complementar (" + (90 - TH.v) + "°)", 1]]);
      bola = s("circle", { cx: g.X(0), cy: g.Y(h0), r: 8, fill: VERMELHO, opacity: 0 }, g.grupo());
      out.innerHTML = "<p>" + I("v") + "<sub>0x</sub> = " + I("v") + "<sub>0</sub> cos θ = " + br(a.vx) + " m/s &nbsp;·&nbsp; " + I("v") + "<sub>0y</sub> = " + I("v") + "<sub>0</sub> sen θ = " + br(a.vy) + " m/s</p>" +
        "<p>Tempo de subida " + I("t") + "<sub>s</sub> = " + I("v") + "<sub>0y</sub>/" + I("g") + " = " + br(ts) + " s &nbsp;·&nbsp; altura máxima <b>" + I("H") + " = " + br(H) + " m</b> &nbsp;·&nbsp; tempo de voo = " + br(a.T) + " s &nbsp;·&nbsp; alcance <b>" + I("A") + " = " + br(A) + " m</b></p>" +
        (h0 === 0 ? "<p>Do chão, " + I("A") + " = " + I("v") + "<sub>0</sub>² sen 2θ / " + I("g") + " = " + br(A) + " m. O alcance máximo, " + br(V0.v * V0.v / gg, 1) + " m, acontece em θ = 45°.</p>" : "");
    }
    bt.addEventListener("click", function () {
      cancelAnimationFrame(anim);
      var a = traj(TH.v), dur = Math.min(4000, Math.max(1200, a.T * 600)), t0 = null;
      bola.setAttribute("opacity", 1);
      (function passo(ts) {
        if (t0 === null) t0 = ts;
        var f = Math.min(1, (ts - t0) / dur), t = a.T * f;
        bola.setAttribute("cx", g.X(a.vx * t)); bola.setAttribute("cy", g.Y(a.y(t)));
        if (f < 1) anim = requestAnimationFrame(passo);
      })(performance.now());
    });
    d();
  };

  // =================================================================
  // EXPERIMENTO 1 — Pêndulo
  // =================================================================
  SIMS.pendulo = function (raiz) {
    var ctl = quadro(raiz, "1. Previsão: o período do pêndulo",
      "Para pequenas oscilações, " + I("T") + " = 2π√(" + I("L") + "/" + I("g") + "): o período depende só do comprimento e da gravidade, e não da massa. O pêndulo ao lado oscila no período calculado.");
    var L = slider(ctl, "comprimento " + I("L") + " (m)", 0.1, 2, 0.05, 0.7, nb, d),
      G = escolha(ctl, "Onde", [["Terra (9,8 m/s²)", 9.8], ["Lua (1,6 m/s²)", 1.6], ["Marte (3,7 m/s²)", 3.7]], 9.8, d);
    var lado = el("div", { class: "sim-lado pend" }); raiz.appendChild(lado);
    var fa = el("div", { class: "sim-fig anima" }), fg = el("div", { class: "sim-fig" }); lado.appendChild(fa); lado.appendChild(fg);
    var out = saida(raiz);
    // pêndulo animado
    var svg = s("svg", { viewBox: "0 0 220 300", class: "sim-svg" }, fa);
    s("rect", { x: 40, y: 10, width: 140, height: 8, rx: 3, fill: "#5B6B7C" }, svg);
    var fio = s("line", { x1: 110, y1: 18, x2: 110, y2: 200, stroke: TINTA, "stroke-width": 2 }, svg);
    var massa = s("circle", { cx: 110, cy: 200, r: 13, fill: VERMELHO }, svg);
    var rel = s("text", { x: 110, y: 292, "text-anchor": "middle", class: "sim-anot", "font-size": 14, fill: TINTA }, svg);
    var T = 1, comp = 1, t0 = performance.now(), vis = true;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) requestAnimationFrame(anima); }).observe(fa);
    function anima(ts) {
      if (!vis) return;
      var th = 0.28 * Math.cos(2 * Math.PI * ((ts - t0) / 1000) / T), px = 110 + comp * Math.sin(th), py = 18 + comp * Math.cos(th);
      fio.setAttribute("x2", px); fio.setAttribute("y2", py); massa.setAttribute("cx", px); massa.setAttribute("cy", py);
      requestAnimationFrame(anima);
    }
    function d() {
      var l = L.v, gg = G.v; T = 2 * Math.PI * Math.sqrt(l / gg); comp = 40 + l * 115;
      rel.textContent = "T = " + br(T) + " s";
      var g = Grafico(limpa(fg), { W: 520, H: 300, x: [0, 2.1], y: [0, 2 * Math.PI * Math.sqrt(2.1 / gg) * 1.1], rx: "L (m)", ry: "T (s)" });
      g.funcao(function (x) { return 2 * Math.PI * Math.sqrt(Math.max(x, 0) / gg); }, { cor: AZUL, de: 0.02 });
      g.ponto(l, T);
      out.innerHTML = "<p>" + I("T") + " = 2π√(" + br(l) + " / " + br(gg, 1) + ") = <b>" + br(T) + " s</b> &nbsp;·&nbsp; 10 oscilações levam cerca de <b>" + br(10 * T, 1) + " s</b> &nbsp;·&nbsp; frequência " + I("f") + " = 1/" + I("T") + " = " + br(1 / T) + " Hz</p>";
    }
    raiz.appendChild(el("div", { class: "sim-titulo sim-sub" }, "2. Os dados da turma: medindo " + I("g")));
    raiz.appendChild(el("p", { class: "sim-intro" }, "Em cada linha, digite o comprimento " + I("L") + " (em metros) e os tempos de <b>10 oscilações</b> (em segundos), separados por espaço. Vírgula ou ponto servem para os decimais. O gráfico de " + I("T") + "² contra " + I("L") + " deve ser uma reta pela origem, com inclinação 4π²/" + I("g") + "."));
    var c2 = el("div", { class: "sim-controles uma" }); raiz.appendChild(c2);
    var dados = caixaTexto(c2, "L (m) &nbsp; t₁₀ (s) &nbsp; t₁₀ (s) &nbsp; t₁₀ (s)", "0,30  11,1  11,0  11,2\n0,50  14,3  14,1  14,2\n0,70  16,8  16,9  16,7\n1,00  20,1  20,0  20,2\n1,20  22,0  22,1  21,9", 6, d2);
    var lado2 = el("div", { class: "sim-lado" }); raiz.appendChild(lado2);
    var tab = el("div", { class: "sim-saida" }), fg2 = el("div", { class: "sim-fig" }); lado2.appendChild(tab); lado2.appendChild(fg2);
    var out2 = saida(raiz);
    function d2() {
      var t = lerTabela(dados.v), Ls = [], Ts = [];
      t.linhas.forEach(function (p) { if (p.length >= 2) { Ls.push(p[0]); var m = 0; for (var i = 1; i < p.length; i++) m += p[i]; Ts.push(m / (p.length - 1) / 10); } });
      if (Ls.length < 2) { limpa(tab); limpa(fg2); out2.innerHTML = aviso("Digite pelo menos duas linhas de medidas."); return; }
      var T2 = Ts.map(function (x) { return x * x; }), aj = ajusteOrigem(Ls, T2), gexp = 4 * Math.PI * Math.PI / aj.k;
      tab.innerHTML = tabelaHTML([I("L") + " (m)", I("T") + " (s)", I("T") + "² (s²)"], Ls.map(function (l, i) { return [br(l), br(Ts[i], 3), br(T2[i], 3)]; }));
      var g = Grafico(limpa(fg2), { W: 480, H: 300, x: [0, maxi(Ls) * 1.12], y: [0, maxi(T2) * 1.15], rx: "L (m)", ry: "T² (s²)" });
      g.funcao(function (x) { return aj.k * x; }, { cor: AZUL });
      Ls.forEach(function (l, i) { g.ponto(l, T2[i], { r: 6 }); });
      g.legenda([[AZUL, "ajuste: T² = " + br(aj.k, 3) + " L"]]);
      out2.innerHTML = "<p><b>Inclinação:</b> " + I("k") + " = " + br(aj.k, 3) + " s²/m &nbsp;→&nbsp; " + I("g") + "<sub>exp</sub> = 4π²/" + I("k") + " = <b>" + br(gexp) + " m/s²</b> &nbsp;·&nbsp; desvio em relação a 9,8 m/s²: <b>" + br(Math.abs(gexp - 9.8) / 9.8 * 100, 1) + "%</b>" +
        (t.ruins.length ? "<br>Linha(s) ignorada(s) por não serem números: " + t.ruins.join(", ") + "." : "") + "</p>";
    }
    d(); d2(); requestAnimationFrame(anima);
  };

  // =================================================================
  // EXPERIMENTO 2 — Garrafa e balão (Charles e Gay-Lussac)
  // =================================================================
  SIMS.gas = function (raiz) {
    var ctl = quadro(raiz, "1. Previsão: quanto o ar dilata?",
      "A pressão constante, " + I("V") + "<sub>1</sub>/" + I("T") + "<sub>1</sub> = " + I("V") + "<sub>2</sub>/" + I("T") + "<sub>2</sub>, com as temperaturas <b>em kelvin</b> (" + I("T") + " = θ + 273). O aumento de volume do ar da garrafa é o que enche o balão.");
    var V1 = slider(ctl, "volume da garrafa " + I("V") + "<sub>1</sub> (L)", 0.5, 3, 0.1, 2, function (v) { return br(v, 1); }, d),
      T1 = slider(ctl, "temperatura ambiente θ<sub>1</sub> (°C)", 10, 35, 1, 25, nb, d),
      T2 = slider(ctl, "temperatura do banho θ<sub>2</sub> (°C)", -10, 90, 1, 70, nb, d);
    var fig = figuras(raiz, 1)[0], out = saida(raiz);
    function d() {
      var v1 = V1.v, k1 = T1.v + 273, k2 = T2.v + 273, v2 = v1 * k2 / k1, dv = v2 - v1;
      var f = function (th) { return v1 * (th + 273) / k1; };
      var g = Grafico(limpa(fig), { W: 720, H: 320, x: [-290, 110], y: [0, f(100) * 1.15], rx: "θ (°C)", ry: "V (L)" });
      g.funcao(f, { cor: CINZA, esp: 1.6, traco: "7 6", de: -273, ate: 100 });
      g.funcao(f, { cor: AZUL, esp: 3, de: -10, ate: 100 });
      g.ponto(T1.v, v1, { cor: AZUL }); g.ponto(T2.v, v2);
      g.texto(T2.v, v2, "V₂ = " + br(v2, 3) + " L", { dx: -10, dy: -14, ancora: "end", cor: VERMELHO, negrito: true });
      g.ponto(-273, 0, { cor: TINTA, r: 5 }); g.texto(-273, 0, "−273 °C", { dx: 8, dy: -10 });
      g.legenda([[AZUL, "V ∝ T"], [CINZA, "prolongamento da reta", 1]]);
      var bal;
      if (dv >= 0) { var r = Math.cbrt(3 * dv * 1000 / (4 * Math.PI)); bal = "Esse ar a mais vai para o balão: cerca de <b>" + br(dv * 1000, 0) + " cm³</b>, uma esfera de raio ≈ " + br(r, 1) + " cm (circunferência ≈ " + br(2 * Math.PI * r, 0) + " cm)."; }
      else bal = "O ar <b>contrai</b> " + br(-dv * 1000, 0) + " cm³: o balão é puxado para dentro da garrafa.";
      out.innerHTML = "<p>" + I("T") + "<sub>1</sub> = " + T1.v + " + 273 = " + k1 + " K &nbsp;·&nbsp; " + I("T") + "<sub>2</sub> = " + nb(T2.v) + " + 273 = " + k2 + " K</p><p>" +
        I("V") + "<sub>2</sub> = " + I("V") + "<sub>1</sub> · " + I("T") + "<sub>2</sub>/" + I("T") + "<sub>1</sub> = " + br(v1, 1) + " · " + k2 + "/" + k1 + " = <b>" + br(v2, 3) + " L</b> &nbsp;·&nbsp; Δ" + I("V") + " = " + br(dv, 3) + " L</p><p>" + bal + "</p>";
    }
    raiz.appendChild(el("div", { class: "sim-titulo sim-sub" }, "2. Os dados da turma: estimando o zero absoluto"));
    raiz.appendChild(el("p", { class: "sim-intro" }, "Em cada linha, digite a temperatura θ (°C) e o volume medido " + I("V") + " (sempre na mesma unidade). A reta ajustada é prolongada até " + I("V") + " = 0: onde ela corta o eixo é a estimativa da turma para o zero absoluto."));
    var c2 = el("div", { class: "sim-controles uma" }); raiz.appendChild(c2);
    var dados = caixaTexto(c2, "θ (°C) &nbsp; V", "5   1,86\n25  2,00\n45  2,13\n70  2,31", 5, d2);
    var fig2 = el("div", { class: "sim-fig" }); raiz.appendChild(fig2); var out2 = saida(raiz);
    function d2() {
      var t = lerTabela(dados.v), th = [], V = [];
      t.linhas.forEach(function (p) { if (p.length >= 2) { th.push(p[0]); V.push(p[1]); } });
      if (th.length < 2) { limpa(fig2); out2.innerHTML = aviso("Digite pelo menos duas medidas."); return; }
      var aj = ajusteReta(th, V), z = -aj.b / aj.a;
      var xmin = isFinite(z) ? Math.min(z, -300) - 15 : -300;
      var g = Grafico(limpa(fig2), { W: 720, H: 300, x: [xmin, maxi(th) + 15], y: [Math.min(0, mini(V)), maxi(V) * 1.15], rx: "θ (°C)", ry: "V" });
      g.funcao(function (x) { return aj.a * x + aj.b; }, { cor: CINZA, traco: "7 6", esp: 1.6 });
      th.forEach(function (x, i) { g.ponto(x, V[i], { r: 6 }); });
      if (isFinite(z)) { g.ponto(z, 0, { cor: AZUL }); g.texto(z, 0, br(z, 0) + " °C", { dx: 8, dy: -10, cor: AZUL, negrito: true }); }
      out2.innerHTML = "<p>Reta ajustada: " + I("V") + " = " + br(aj.a, 5) + " θ + " + br(aj.b, 3) + " &nbsp;→&nbsp; " + I("V") + " = 0 em <b>θ ≈ " + br(z, 0) + " °C</b> (valor aceito: −273 °C).</p>";
    }
    d(); d2();
  };

  // =================================================================
  // EXPERIMENTO 3 — Eletroímã
  // =================================================================
  SIMS.eletroima = function (raiz) {
    var ctl = quadro(raiz, "1. Previsão: o campo de uma bobina",
      "No interior de um solenoide longo, " + I("B") + " = μ<sub>0</sub>" + I("N") + I("i") + "/ℓ, com μ<sub>0</sub> = 4π × 10<sup>−7</sup> T·m/A. Dobrando o número de voltas " + I("N") + " (ou a corrente " + I("i") + "), o campo dobra.");
    var N = slider(ctl, "número de voltas " + I("N"), 5, 100, 5, 20, nb, d), Ic = slider(ctl, "corrente " + I("i") + " (A)", 0.1, 2, 0.1, 0.5, function (v) { return br(v, 1); }, d),
      Lc = slider(ctl, "comprimento da bobina ℓ (cm)", 1, 10, 0.5, 4, function (v) { return br(v, 1); }, d);
    var fig = figuras(raiz, 1)[0], out = saida(raiz), mu = 4 * Math.PI * 1e-7;
    function d() {
      var l = Lc.v / 100, B = mu * N.v / l * Ic.v, f = function (n) { return mu * n / l * Ic.v * 1e3; };
      var g = Grafico(limpa(fig), { W: 720, H: 300, x: [0, 100], y: [0, f(100) * 1.1], rx: "N (voltas)", ry: "B (mT)" });
      g.funcao(f, { cor: AZUL, esp: 2.6 }); g.ponto(N.v, B * 1e3);
      out.innerHTML = "<p>" + I("B") + " = 4π × 10<sup>−7</sup> · " + N.v + " / " + br(l, 3) + " · " + br(Ic.v, 1) + " = <b>" + br(B * 1e3, 3) + " mT</b> = " + br(B * 1e6, 0) + " μT (sem o prego).</p>" +
        "<p>O núcleo de ferro (o prego) concentra as linhas de campo e aumenta muito esse valor, mas a <b>proporcionalidade com " + I("N") + " continua</b>: " + I("B") + "<sub>N</sub>/" + I("B") + "<sub>20</sub> = " + I("N") + "/20.</p>";
    }
    raiz.appendChild(el("div", { class: "sim-titulo sim-sub" }, "2. Os dados da turma: o campo cresce com " + I("N") + "?"));
    raiz.appendChild(el("p", { class: "sim-intro" }, "Em cada linha, digite o número de voltas " + I("N") + " e a leitura do magnetômetro do celular <b>já descontado o campo de fundo</b> (em μT), com a distância fixa. Se " + I("B") + " ∝ " + I("N") + ", os pontos caem numa reta pela origem."));
    var c2 = el("div", { class: "sim-controles uma" }); raiz.appendChild(c2);
    var dados = caixaTexto(c2, "N &nbsp; B (μT)", "10  62\n20  118\n30  185\n40  240", 5, d2);
    var fig2 = el("div", { class: "sim-fig" }); raiz.appendChild(fig2); var out2 = saida(raiz);
    function d2() {
      var t = lerTabela(dados.v), n = [], B = [];
      t.linhas.forEach(function (p) { if (p.length >= 2) { n.push(p[0]); B.push(p[1]); } });
      if (n.length < 2) { limpa(fig2); out2.innerHTML = aviso("Digite pelo menos duas medidas."); return; }
      var aj = ajusteOrigem(n, B);
      var g = Grafico(limpa(fig2), { W: 720, H: 300, x: [0, maxi(n) * 1.12], y: [0, maxi(B) * 1.15], rx: "N", ry: "B (μT)" });
      g.funcao(function (x) { return aj.k * x; }, { cor: AZUL });
      n.forEach(function (x, i) { g.ponto(x, B[i], { r: 6 }); });
      g.legenda([[AZUL, "B = " + br(aj.k, 2) + " N"]]);
      var prev = "", i20 = n.indexOf(20);
      if (i20 >= 0) prev = "<p><b>Previsão pela razão " + I("N") + "/20:</b> " + n.map(function (x, i) { return x === 20 ? null : I("N") + " = " + nb(x) + ": previsto " + br(B[i20] * x / 20, 0) + " μT, medido " + nb(B[i]) + " μT"; }).filter(Boolean).join(" &nbsp;·&nbsp; ") + "</p>";
      out2.innerHTML = "<p>Inclinação: <b>" + br(aj.k, 2) + " μT por volta</b> &nbsp;·&nbsp; qualidade do ajuste pela origem " + I("R") + "² = " + br(aj.r2, 3) + " (quanto mais perto de 1, mais proporcional).</p>" + prev;
    }
    d(); d2();
  };

  // =================================================================
  // EXPERIMENTO 4 — Câmara escura
  // =================================================================
  SIMS.camara = function (raiz) {
    var ctl0 = quadro(raiz, "Câmara escura de orifício",
      "Os raios que passam pelo furo formam dois triângulos semelhantes: " + I("i") + "/" + I("o") + " = " + I("p") + "′/" + I("p") + ". Use a primeira aba para <b>prever</b> o tamanho da imagem e a segunda para <b>medir</b> um objeto distante, como um prédio ou uma árvore.");
    var abas = botoes(ctl0, "", ["Prever a imagem", "Medir um objeto distante"], "Prever a imagem", troca);
    var fixa = raiz.dataset.parte; if (fixa) { abas.el.style.display = "none"; ctl0.style.display = "none"; }
    raiz.dataset.parte = "";
    var pA = el("div", {}), pB = el("div", {}); raiz.appendChild(pA); raiz.appendChild(pB);
    var c1 = el("div", { class: "sim-controles" }); pA.appendChild(c1);
    var O = slider(c1, "altura do objeto " + I("o") + " (m)", 0.1, 30, 0.1, 1.7, function (v) { return br(v, 1); }, d),
      P = slider(c1, "distância objeto–furo " + I("p") + " (m)", 0.5, 100, 0.5, 5, function (v) { return br(v, 1); }, d),
      PP = slider(c1, "profundidade da caixa " + I("p") + "′ (cm)", 10, 60, 1, 30, nb, d),
      Dd = slider(c1, "diâmetro do furo " + I("d") + " (mm)", 0.5, 5, 0.5, 1, function (v) { return br(v, 1); }, d);
    var fig = el("div", { class: "sim-fig" }); pA.appendChild(fig); var out = saida(pA);
    var c2 = el("div", { class: "sim-controles" }); pB.appendChild(c2);
    pB.insertBefore(el("p", { class: "sim-intro" }, "Aponte a câmara para o objeto, meça a imagem na tela e a distância até ele (passos, trena ou mapa)."), c2);
    var Im = numero(c2, "imagem medida na tela " + I("i") + " (cm)", 2.4, 0.1, d2), P2 = numero(c2, "distância até o objeto " + I("p") + " (m)", 40, 1, d2), PP2 = numero(c2, "profundidade da caixa " + I("p") + "′ (cm)", 30, 1, d2);
    var out2 = saida(pB);
    function troca() { var a = fixa ? fixa === "1" : abas.v === "Prever a imagem"; pA.style.display = a ? "" : "none"; pB.style.display = a ? "none" : ""; }
    function d() {
      var o = O.v, p = P.v, pp = PP.v / 100, i = o * pp / p, D = Dd.v * (p + pp) / p;
      var g = Grafico(limpa(fig), { W: 720, H: 280, x: [-1.8, 1.15], y: [-1.55, 1.3], semEixos: true });
      var xo = -1, xs = 0.55, ho = 0.85, hi = ho * xs / -xo;
      g.preenche([xo, 0], [ho, 0], [-ho, 0], { cor: AZUL, op: 0.08 });
      g.preenche([0, xs], [0, hi], [0, -hi], { cor: VERMELHO, op: 0.1 });
      g.linha([xo, xs], [ho, -hi], { cor: VERMELHO, esp: 1.4 }); g.linha([xo, xs], [-ho, hi], { cor: AZUL, esp: 1.4 });
      g.seta(xo, -ho, xo, ho, { cor: OURO, esp: 4 }); g.seta(xs, hi, xs, -hi, { cor: OURO, esp: 4 });
      g.linha([0, 0], [0.07, 1.1], { cor: TINTA, esp: 5 }); g.linha([0, 0], [-0.07, -1.1], { cor: TINTA, esp: 5 });
      g.linha([xs, xs], [-1.1, 1.1], { cor: TINTA, esp: 1.2, traco: "5 5" });
      g.texto(xo, 0, I("o") + " = " + br(o, 1) + " m", { dx: -10, dy: 5, ancora: "end" });
      g.texto(xs, 0, I("i") + " = " + br(i * 100, 2) + " cm", { dx: 10, dy: 5, cor: VERMELHO, negrito: true });
      g.texto(xo / 2, -1.33, I("p") + " = " + br(p, 1) + " m", { ancora: "middle" }); g.texto(xs / 2, -1.33, I("p") + "′ = " + PP.v + " cm", { ancora: "middle" });
      g.texto(0, 1.17, "furo", { ancora: "middle", tam: 13 }); g.texto(xs, 1.17, "tela", { ancora: "middle", tam: 13 });
      g.texto(-0.25, -1.52, "(desenho fora de escala)", { ancora: "middle", tam: 11, cor: CINZA });
      out.innerHTML = "<p>" + I("i") + " = " + I("o") + " · " + I("p") + "′/" + I("p") + " = " + br(o, 1) + " · " + br(pp, 2) + "/" + br(p, 1) + " = " + br(i, 4) + " m = <b>" + br(i * 100, 2) + " cm</b> (imagem <b>invertida</b>).</p>" +
        "<p>Cada ponto do objeto vira uma mancha de diâmetro " + I("D") + " = " + I("d") + "(" + I("p") + " + " + I("p") + "′)/" + I("p") + " ≈ " + br(D, 2) + " mm: furo maior, imagem mais clara porém mais <b>borrada</b>.</p>";
    }
    function d2() {
      var o2 = Im.v / 100 * P2.v / (PP2.v / 100);
      out2.innerHTML = isFinite(o2) && o2 > 0 ? "<p>" + I("o") + " = " + I("i") + " · " + I("p") + "/" + I("p") + "′ = " + br(Im.v / 100, 3) + " · " + nb(P2.v) + "/" + br(PP2.v / 100, 2) + " = <b>" + br(o2, 1) + " m</b> de altura.</p>" : aviso("Preencha os três valores com números positivos.");
    }
    d(); d2(); troca();
  };

  // =================================================================
  // utilidades de animação
  // =================================================================
  function animacao(no, passo) {
    // chama passo(dt_s, t_s) a cada quadro enquanto ativa e visível
    var ativo = false, vis = true, t0 = null, ult = null, tt = 0;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis && ativo) requestAnimationFrame(q); }).observe(no);
    function q(ts) {
      if (!ativo || !vis) { ult = null; return; }
      if (ult === null) ult = ts;
      var dt = Math.min(0.05, (ts - ult) / 1000); ult = ts; tt += dt;
      if (passo(dt, tt) === false) { ativo = false; return; }
      requestAnimationFrame(q);
    }
    return {
      liga: function () { if (!ativo) { ativo = true; ult = null; requestAnimationFrame(q); } },
      desliga: function () { ativo = false; },
      zera: function () { tt = 0; },
      get ativo() { return ativo; }
    };
  }
  function botaoAcao(pai, txt, fn) { var b = el("button", { type: "button", class: "sim-acao" }, txt); pai.appendChild(b); b.addEventListener("click", fn); return b; }
  function mdc(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }

  // =================================================================
  // MATEMÁTICA — de fração a decimal
  // =================================================================
  SIMS["fracao-decimal"] = function (raiz) {
    var ctl = quadro(raiz, "De fração a número decimal",
      "Digite uma fração. A divisão de " + I("p") + " por " + I("q") + " ou termina, ou começa a repetir os mesmos restos, e então os algarismos se repetem para sempre: é a <b>dízima periódica</b>.");
    var P = numero(ctl, "numerador " + I("p"), 7, 1, d), Q = numero(ctl, "denominador " + I("q"), 12, 1, d);
    var out = saida(raiz);
    function d() {
      var p = Math.round(P.v), q = Math.round(Q.v);
      if (!isFinite(p) || !isFinite(q) || q === 0) { out.innerHTML = aviso("Use números inteiros, com denominador diferente de zero."); return; }
      if (Math.abs(p) > 1e9 || Math.abs(q) > 100000) { out.innerHTML = aviso("Use um denominador de até 100 000."); return; }
      var neg = (p < 0) !== (q < 0); p = Math.abs(p); q = Math.abs(q);
      var g = mdc(p, q), ps = p / g, qs = q / g;
      var inteiro = Math.floor(p / q), r = p % q, dig = [], visto = {}, restos = [];
      while (r !== 0 && !(r in visto) && dig.length < 120) { visto[r] = dig.length; restos.push(r); r *= 10; dig.push(Math.floor(r / q)); r %= q; }
      var txt, tipo;
      if (r === 0) { txt = inteiro + (dig.length ? "," + dig.join("") : ""); tipo = "decimal <b>exato</b>"; }
      else if (r in visto) {
        var k = visto[r];
        txt = inteiro + "," + dig.slice(0, k).join("") + "<span class='sim-periodo'>" + dig.slice(k).join("") + "</span>";
        tipo = "dízima <b>periódica</b>: o período tem " + (dig.length - k) + " algarismo" + (dig.length - k > 1 ? "s" : "");
      } else { txt = inteiro + "," + dig.join("") + "…"; tipo = "período longo demais para mostrar inteiro"; }
      var f = qs, fat = [];
      [2, 3, 5, 7, 11, 13].forEach(function (pr) { while (f % pr === 0) { fat.push(pr); f /= pr; } });
      if (f > 1) fat.push(f);
      var so25 = fat.every(function (x) { return x === 2 || x === 5; });
      out.innerHTML = "<p class='sim-grande'>" + (neg ? "−" : "") + p + "/" + q + " = <b>" + (neg ? "−" : "") + txt + "</b></p><p>Resultado: " + tipo + ".</p>" +
        "<p>Simplificada, a fração é " + (neg ? "−" : "") + ps + "/" + qs + ". " + (qs === 1 ? "É um número inteiro." :
        "O denominador se decompõe em " + fat.join(" · ") + (so25 ? ": só fatores 2 e 5, por isso a divisão <b>termina</b>." : ": aparece um fator diferente de 2 e de 5, por isso a divisão <b>nunca termina</b> e se repete.")) + "</p>" +
        (restos.length ? "<p class='sim-nota'>Restos da divisão: " + restos.slice(0, 24).join(", ") + (restos.length > 24 ? "…" : "") + (r !== 0 && r in visto ? " → o resto " + r + " volta a aparecer, e tudo se repete." : "") + "</p>" : "");
    }
    d();
  };

  // =================================================================
  // MATEMÁTICA — aproximando √2
  // =================================================================
  SIMS.raiz2 = function (raiz) {
    var ctl = quadro(raiz, "Caçando √2",
      "Procure um número cujo quadrado seja exatamente 2. Você vai chegar cada vez mais perto, mas nenhum decimal finito (e nenhuma fração) acerta em cheio.");
    var X = slider(ctl, "seu palpite " + I("x"), 1.3, 1.5, 0.0001, 1.4, function (v) { return br(v, 4); }, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var x = X.v, q = x * x;
      var g = Grafico(limpa(fig), { W: 720, H: 150, x: [1.3, 1.5], y: [-1, 1], semEixos: true });
      g.linha([1.3, 1.5], [0, 0], { cor: "#5B6B7C", esp: 1.5 });
      for (var k = 1.30; k <= 1.5001; k += 0.02) { g.linha([k, k], [-0.08, 0.08], { cor: "#5B6B7C", esp: 1 }); g.texto(k, -0.45, br(k, 2), { ancora: "middle", tam: 12, cor: CINZA }); }
      g.linha([Math.SQRT2, Math.SQRT2], [-0.25, 0.6], { cor: VERDE, esp: 2, traco: "4 4" }); g.texto(Math.SQRT2, 0.75, "√2", { ancora: "middle", cor: VERDE, negrito: true });
      g.ponto(x, 0, { r: 7, cor: q > 2 ? VERMELHO : AZUL });
      var linhas = [], v = 1;
      for (var n = 0; n <= 6; n++) { v = Math.floor(Math.SQRT2 * Math.pow(10, n)) / Math.pow(10, n); var w = v + Math.pow(10, -n);
        linhas.push([n + " casa" + (n === 1 ? "" : "s"), br(v, n) + "² = " + br(v * v, 2 * n), br(w, n) + "² = " + br(w * w, 2 * n)]); }
      out.innerHTML = "<p class='sim-grande'>" + I("x") + "² = " + br(x, 4) + "² = <b>" + br(q, 8) + "</b> " + (Math.abs(q - 2) < 5e-9 ? "≈ 2" : q > 2 ? "&gt; 2 (passou)" : "&lt; 2 (faltou)") + "</p>" +
        tabelaHTML(["precisão", "por baixo (quadrado &lt; 2)", "por cima (quadrado &gt; 2)"], linhas) +
        "<p>Cada casa a mais aperta √2 entre dois decimais, mas os quadrados nunca dão 2: √2 = 1,41421356… é <b>irracional</b>.</p>";
    }
    d();
  };

  // =================================================================
  // MATEMÁTICA — a balança
  // =================================================================
  SIMS.balanca = function (raiz) {
    var ctl = quadro(raiz, "A balança de " + I("ax") + " + " + I("b") + " = " + I("c"),
      "À esquerda há " + I("a") + " caixas de peso desconhecido " + I("x") + " e " + I("b") + " pesinhos de 1; à direita, " + I("c") + " pesinhos. Teste valores de " + I("x") + " até a balança ficar em equilíbrio.");
    var A = slider(ctl, I("a") + " (caixas)", 1, 5, 1, 3, nb, d), B = slider(ctl, I("b") + " (pesinhos à esquerda)", 0, 10, 1, 4, nb, d),
      C = slider(ctl, I("c") + " (pesinhos à direita)", 0, 30, 1, 19, nb, d), X = slider(ctl, "palpite para " + I("x"), -2, 10, 0.5, 2, nb, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function pilha(svg, cx, cy, n, cor, rot) {
      for (var i = 0; i < n; i++) { var col = i % 5, lin = Math.floor(i / 5);
        s("rect", { x: cx - 50 + col * 20, y: cy - 16 - lin * 18, width: 16, height: 16, rx: 3, fill: cor, stroke: "#fff" }, svg);
        if (rot) { var t = s("text", { x: cx - 42 + col * 20, y: cy - 4 - lin * 18, "text-anchor": "middle", "font-size": 11, fill: "#fff", "font-style": "italic" }, svg); t.textContent = rot; } }
    }
    function d() {
      var a = A.v, b = B.v, c = C.v, x = X.v, esq = a * x + b, dif = esq - c, ang = Math.max(-14, Math.min(14, -dif * 2));
      var svg = s("svg", { viewBox: "0 0 720 300", class: "sim-svg" }, limpa(fig));
      s("path", { d: "M360 120 L330 270 L390 270 Z", fill: "#5B6B7C" }, svg);
      var g = s("g", { transform: "rotate(" + ang + " 360 120)" }, svg);
      s("rect", { x: 110, y: 114, width: 500, height: 10, rx: 4, fill: TINTA }, g);
      [[150, true], [570, false]].forEach(function (p) {
        var gx = s("g", { transform: "rotate(" + (-ang) + " " + p[0] + " 120)" }, g);
        s("line", { x1: p[0], y1: 120, x2: p[0] - 60, y2: 210, stroke: CINZA }, gx); s("line", { x1: p[0], y1: 120, x2: p[0] + 60, y2: 210, stroke: CINZA }, gx);
        s("rect", { x: p[0] - 70, y: 208, width: 140, height: 8, rx: 3, fill: TINTA }, gx);
        if (p[1]) { pilha(gx, p[0] - 5, 208, a, AZUL, "x"); var gb = s("g", { transform: "translate(0," + (-18 * Math.ceil(a / 5)) + ")" }, gx); pilha(gb, p[0] - 5, 208, b, OURO); }
        else pilha(gx, p[0] - 5, 208, c, OURO);
      });
      s("circle", { cx: 360, cy: 120, r: 7, fill: VERMELHO }, svg);
      var t1 = s("text", { x: 150, y: 290, "text-anchor": "middle", class: "sim-anot", "font-size": 15, fill: TINTA }, svg); t1.textContent = "esquerda: " + nb(a) + "·" + nb(x) + " + " + nb(b) + " = " + nb(esq);
      var t2 = s("text", { x: 570, y: 290, "text-anchor": "middle", class: "sim-anot", "font-size": 15, fill: TINTA }, svg); t2.textContent = "direita: " + nb(c);
      var sol = (c - b) / a;
      out.innerHTML = Math.abs(dif) < 1e-9 ? "<p class='sim-grande'>⚖ <b>Equilíbrio!</b> " + I("x") + " = " + nb(x) + " resolve " + nb(a) + I("x") + " + " + nb(b) + " = " + nb(c) + ".</p>" :
        "<p>A balança pende para a " + (dif > 0 ? "<b>esquerda</b>: o palpite está grande demais." : "<b>direita</b>: o palpite está pequeno demais.") + "</p>" +
        "<p class='sim-nota'>Pense como na balança: tirar " + nb(b) + " pesinhos dos dois lados e depois dividir cada lado em " + nb(a) + " partes iguais leva direto a " + I("x") + " = (" + nb(c) + " − " + nb(b) + ")/" + nb(a) + (Number.isInteger(sol * 2) ? "." : " (que não é múltiplo de 0,5: o equilíbrio exato fica entre dois palpites).") + "</p>";
    }
    d();
  };

  // =================================================================
  // MATEMÁTICA — equação modular
  // =================================================================
  SIMS.modular = function (raiz) {
    var ctl = quadro(raiz, "Resolvendo |" + I("ax") + " + " + I("b") + "| = " + I("c"),
      "O gráfico de " + I("y") + " = |" + I("ax") + " + " + I("b") + "| tem forma de V. As soluções são os pontos em que ele encontra a reta " + I("y") + " = " + I("c") + ": duas, uma ou nenhuma.");
    var A = slider(ctl, I("a"), -3, 3, 0.5, 2, nb, d), B = slider(ctl, I("b"), -6, 6, 1, -3, nb, d), C = slider(ctl, I("c"), -2, 8, 0.5, 5, nb, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var a = A.v, b = B.v, c = C.v;
      var g = Grafico(limpa(fig), { W: 720, H: 320, x: [-8, 8], y: [-3, 12], rx: "x", ry: "y" });
      g.funcao(function (x) { return Math.abs(a * x + b); }, { cor: AZUL, esp: 2.8 });
      g.funcao(function () { return c; }, { cor: OURO, traco: "8 6" });
      var txt;
      if (a === 0) txt = "Com " + I("a") + " = 0, a equação vira |" + nb(b) + "| = " + nb(c) + ": " + (Math.abs(b) === c ? "vale para todo " + I("x") + "." : "não tem solução.");
      else if (c < 0) txt = "Um módulo nunca é negativo: |…| = " + nb(c) + " <b>não tem solução</b>.";
      else if (c === 0) { var x0 = -b / a; g.ponto(x0, 0); txt = "Só " + I("ax") + " + " + I("b") + " = 0: <b>uma solução</b>, " + I("x") + " = " + nb(x0, 3) + "."; }
      else { var x1 = (c - b) / a, x2 = (-c - b) / a; g.ponto(x1, c); g.ponto(x2, c);
        txt = "Dois casos: " + nb(a) + I("x") + " " + sinal(b) + " = " + nb(c) + " ⇒ " + I("x") + " = <b>" + nb(x1, 3) + "</b> &nbsp;ou&nbsp; " + nb(a) + I("x") + " " + sinal(b) + " = −" + nb(c) + " ⇒ " + I("x") + " = <b>" + nb(x2, 3) + "</b>."; }
      out.innerHTML = "<p>" + txt + "</p>";
    }
    d();
  };

  // =================================================================
  // MATEMÁTICA — completando quadrados
  // =================================================================
  SIMS.quadrado = function (raiz) {
    var ctl = quadro(raiz, "Completando o quadrado com áreas",
      I("x") + "² + " + I("bx") + " é um quadrado de lado " + I("x") + " mais um retângulo " + I("b") + " × " + I("x") + ". Cortando o retângulo ao meio e encostando as metades no quadrado, quase formamos um quadrado maior: falta só o cantinho (" + I("b") + "/2)².");
    var X = slider(ctl, I("x"), 1, 6, 0.5, 4, nb, d), B = slider(ctl, I("b"), 0, 6, 0.5, 3, nb, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var x = X.v, b = B.v, h = b / 2, k = 300 / (6 + 3 + 0.5);
      var svg = s("svg", { viewBox: "0 0 720 330", class: "sim-svg" }, limpa(fig));
      var o = [360 - (x + h) * k / 2, 20];
      function ret(x0, y0, w, hh, cor, txt, tr) {
        s("rect", { x: o[0] + x0 * k, y: o[1] + y0 * k, width: w * k, height: hh * k, fill: cor, "fill-opacity": tr ? 0 : 0.85, stroke: tr ? OURO : "#fff", "stroke-width": tr ? 2.5 : 2, "stroke-dasharray": tr ? "7 5" : "" }, svg);
        if (w * k > 30 && hh * k > 22) { var t = s("text", { x: o[0] + (x0 + w / 2) * k, y: o[1] + (y0 + hh / 2) * k + 5, "text-anchor": "middle", "font-size": 15, fill: tr ? OURO : "#fff", class: "sim-anot", "font-weight": 700 }, svg); t.textContent = txt; }
      }
      ret(0, 0, x, x, AZUL, "x²"); ret(x, 0, h, x, VERMELHO, "(b/2)·x"); ret(0, x, x, h, VERMELHO, "(b/2)·x"); if (h > 0) ret(x, x, h, h, OURO, "(b/2)²", true);
            out.innerHTML = "<p class='sim-grande'>" + I("x") + "² + " + nb(b) + I("x") + " = (" + I("x") + " + " + nb(h) + ")² − " + nb(h * h, 4) + "</p><p>Com " + I("x") + " = " + nb(x) + ": " + br(x * x + b * x, 2) + " = " + br((x + h) * (x + h), 2) + " − " + br(h * h, 2) + " ✓</p>";
    }
    d();
  };

  // =================================================================
  // MATEMÁTICA — relações de Girard
  // =================================================================
  SIMS.girard = function (raiz) {
    var ctl = quadro(raiz, "Das raízes para a equação",
      "Escolha as duas raízes. A soma " + I("S") + " e o produto " + I("P") + " montam a equação " + I("x") + "² − " + I("Sx") + " + " + I("P") + " = 0, e a parábola passa exatamente por elas.");
    var R1 = slider(ctl, I("x") + "<sub>1</sub>", -5, 5, 0.5, -1, nb, d), R2 = slider(ctl, I("x") + "<sub>2</sub>", -5, 5, 0.5, 3, nb, d), A = slider(ctl, "coeficiente " + I("a"), -2, 2, 0.5, 1, nb, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var r1 = R1.v, r2 = R2.v, a = A.v === 0 ? 0.5 : A.v, S = r1 + r2, P = r1 * r2, b = -a * S, c = a * P;
      var xv = S / 2, yv = a * (xv - r1) * (xv - r2);
      var g = Grafico(limpa(fig), { W: 720, H: 320, x: [-7, 7], y: [Math.min(-6, yv - 2), Math.max(8, yv + 2)], rx: "x", ry: "y" });
      g.funcao(function (x) { return a * (x - r1) * (x - r2); }, { cor: AZUL, esp: 2.8 });
      g.ponto(r1, 0); g.ponto(r2, 0);
      out.innerHTML = "<p>" + I("S") + " = " + nb(r1) + " + " + par(r2) + " = <b>" + nb(S) + "</b> &nbsp;·&nbsp; " + I("P") + " = " + nb(r1) + " · " + par(r2) + " = <b>" + nb(P) + "</b></p>" +
        "<p class='sim-grande'>" + (a === 1 ? "" : nb(a) + "(" + I("x") + "² − " + par(S) + I("x") + " + " + par(P) + ") = ") + (a === 1 ? "" : nb(a)) + I("x") + "² " + sinal(b) + I("x") + " " + sinal(c) + " = 0</p>" +
        "<p>Conferindo: −" + I("b") + "/" + I("a") + " = " + nb(-b / a) + " = " + I("S") + " &nbsp;e&nbsp; " + I("c") + "/" + I("a") + " = " + nb(c / a) + " = " + I("P") + " ✓" + (A.v === 0 ? " (com " + I("a") + " = 0 não há equação do 2º grau; usei " + I("a") + " = 0,5)" : "") + "</p>";
    }
    d();
  };

  // =================================================================
  // FÍSICA — distância percorrida × deslocamento
  // =================================================================
  SIMS.deslocamento = function (raiz) {
    var ctl = quadro(raiz, "Distância percorrida ou deslocamento?",
      "Um carrinho anda 6 m para a frente, volta 8 m e para. Mova o tempo (ou aperte ▶) e compare o quanto ele andou com o quanto ele está longe da partida.");
    var T = slider(ctl, I("t") + " (s)", 0, 8, 0.1, 4.5, function (v) { return br(v, 1); }, d);
    var bt = botaoAcao(ctl, "▶ Animar", function () { if (an.ativo) { an.desliga(); bt.textContent = "▶ Animar"; } else { if (T.v >= 8) T.v = 0; an.liga(); bt.textContent = "❚❚ Pausar"; } });
    var f = figuras(raiz, 1)[0], out = saida(raiz);
    function sP(t) { return t <= 3 ? 2 * t : t <= 7 ? 6 - 2 * (t - 3) : -2; }
    function dP(t) { return t <= 3 ? 2 * t : t <= 7 ? 6 + 2 * (t - 3) : 14; }
    var an = animacao(raiz, function (dt) { var t = Math.min(8, T.v + dt); T.v = t; d(); if (t >= 8) { bt.textContent = "▶ Animar"; return false; } });
    function d() {
      var t = T.v, x = sP(t);
      var g = Grafico(limpa(f), { W: 720, H: 330, x: [-3.5, 7.5], y: [-0.6, 3.2], semEixos: true });
      g.linha([-3.3, 7.3], [2, 2], { cor: "#5B6B7C", esp: 1.5 });
      for (var k = -3; k <= 7; k++) { g.linha([k, k], [1.93, 2.07], { cor: "#5B6B7C", esp: 1 }); g.texto(k, 1.62, nb(k), { ancora: "middle", tam: 12, cor: CINZA }); }
      g.texto(7.3, 2.25, "s (m)", { ancora: "end", tam: 13, cor: CINZA });
      g.ponto(0, 2, { cor: TINTA, r: 5 }); g.texto(0, 2.4, "partida", { ancora: "middle", tam: 12 });
      var car = g.grupo(); s("rect", { x: g.X(x) - 18, y: g.Y(2) - 26, width: 36, height: 18, rx: 5, fill: VERMELHO }, car);
      s("circle", { cx: g.X(x) - 10, cy: g.Y(2) - 6, r: 5, fill: TINTA }, car); s("circle", { cx: g.X(x) + 10, cy: g.Y(2) - 6, r: 5, fill: TINTA }, car);
      if (Math.abs(x) > 0.05) g.seta(0, 0.95, x, 0.95, { cor: AZUL, esp: 3.5 });
      g.texto(x / 2, 1.1, "Δs = " + br(x, 1) + " m", { ancora: "middle", cor: AZUL, negrito: true, tam: 14 });
      // caminho percorrido, em "fita"
      var xs = [], ys = []; for (var u = 0; u <= t + 1e-9; u += 0.05) { xs.push(sP(u)); ys.push(0.45 - u * 0.045); }
      g.linha(xs, ys, { cor: OURO, esp: 3 }); g.texto(-3.3, 0.1, "caminho feito", { tam: 12, cor: OURO });
      out.innerHTML = "<p>Distância percorrida: <b>" + br(dP(t), 1) + " m</b> &nbsp;·&nbsp; deslocamento: <b>Δ" + I("s") + " = " + br(x, 1) + " m</b>" + (t > 3 ? " &nbsp;(" + (x >= 0 ? "ainda à frente da partida" : "atrás da partida") + ")" : "") + "</p>" +
        "<p class='sim-nota'>A distância só cresce; o deslocamento compara apenas o ponto final com o inicial e pode diminuir, zerar (em " + I("t") + " = 6 s) ou ficar negativo.</p>";
    }
    d();
  };

  // =================================================================
  // FÍSICA — MRU: encontro de dois móveis
  // =================================================================
  SIMS.mru = function (raiz) {
    var ctl = quadro(raiz, "Encontro de dois móveis em MRU",
      "Cada móvel segue " + I("s") + " = " + I("s") + "<sub>0</sub> + " + I("vt") + ", uma reta no gráfico " + I("s") + " × " + I("t") + ". Eles se encontram onde as retas se cruzam.");
    var SA = slider(ctl, I("s") + "<sub>0A</sub> (m)", -50, 50, 5, 0, nb, d), VA = slider(ctl, I("v") + "<sub>A</sub> (m/s)", -10, 10, 1, 6, nb, d),
      SB = slider(ctl, I("s") + "<sub>0B</sub> (m)", -50, 100, 5, 80, nb, d), VB = slider(ctl, I("v") + "<sub>B</sub> (m/s)", -10, 10, 1, -4, nb, d);
    var bt = botaoAcao(ctl, "▶ Animar", function () { if (an.ativo) { an.desliga(); bt.textContent = "▶ Animar"; } else { if (tA >= 20) tA = 0; an.liga(); bt.textContent = "❚❚ Pausar"; } });
    var fp = el("div", { class: "sim-fig" }), fg = el("div", { class: "sim-fig" }); raiz.appendChild(fp); raiz.appendChild(fg); var out = saida(raiz);
    var tA = 0, pista, ca, cb;
    var an = animacao(raiz, function (dt) { tA = Math.min(20, tA + dt * 4); move(); if (tA >= 20) { bt.textContent = "▶ Animar"; return false; } });
    function move() {
      var xa = SA.v + VA.v * tA, xb = SB.v + VB.v * tA;
      ca.setAttribute("cx", pista.X(Math.max(-100, Math.min(200, xa)))); cb.setAttribute("cx", pista.X(Math.max(-100, Math.min(200, xb))));
      pista.relogio.textContent = "t = " + br(tA, 1) + " s";
    }
    function d() {
      var sa = SA.v, va = VA.v, sb = SB.v, vb = VB.v;
      pista = Grafico(limpa(fp), { W: 720, H: 90, x: [-100, 200], y: [-1, 1], semEixos: true });
      pista.linha([-100, 200], [0, 0], { cor: "#5B6B7C", esp: 2 });
      for (var k = -100; k <= 200; k += 50) { pista.linha([k, k], [-0.12, 0.12], { cor: "#5B6B7C", esp: 1 }); pista.texto(k, -0.7, nb(k) + " m", { ancora: "middle", tam: 12, cor: CINZA }); }
      ca = pista.ponto(sa, 0, { cor: AZUL, r: 9 }); cb = pista.ponto(sb, 0, { cor: VERMELHO, r: 9 });
      pista.relogio = pista.texto(-95, 0.55, "", { tam: 13 });
      var g = Grafico(limpa(fg), { W: 720, H: 320, x: [0, 20], y: [-100, 200], rx: "t (s)", ry: "s (m)" });
      g.funcao(function (t) { return sa + va * t; }, { cor: AZUL, esp: 2.6 }); g.funcao(function (t) { return sb + vb * t; }, { cor: VERMELHO, esp: 2.6 });
      g.legenda([[AZUL, "A: s = " + nb(sa) + " " + sinal(va) + "t"], [VERMELHO, "B: s = " + nb(sb) + " " + sinal(vb) + "t"]]);
      var txt;
      if (va === vb) txt = sa === sb ? "Mesma posição e mesma velocidade: andam juntos o tempo todo." : "Mesma velocidade e partidas diferentes: as retas são paralelas e <b>nunca se encontram</b>.";
      else { var te = (sb - sa) / (va - vb), se = sa + va * te;
        if (te < 0) txt = "As retas se cruzariam em " + I("t") + " = " + br(te, 2) + " s, no passado: daqui para a frente eles <b>se afastam</b>.";
        else { g.ponto(te, se); g.texto(te, se, "encontro", { dx: 10, dy: -12, cor: VERMELHO, negrito: true });
          txt = I("s") + "<sub>A</sub> = " + I("s") + "<sub>B</sub> ⇒ " + nb(sa) + " " + sinal(va) + I("t") + " = " + nb(sb) + " " + sinal(vb) + I("t") + " ⇒ <b>" + I("t") + " = " + br(te, 2) + " s</b>, na posição <b>" + br(se, 1) + " m</b>."; } }
      out.innerHTML = "<p>" + txt + "</p>"; move();
    }
    d();
  };

  // =================================================================
  // FÍSICA — queda livre
  // =================================================================
  SIMS.queda = function (raiz) {
    var ctl = quadro(raiz, "Queda livre",
      "Solte a bola e veja as posições a cada 0,1 s (como numa foto estroboscópica): os espaçamentos crescem porque a velocidade aumenta " + I("g") + " a cada segundo.");
    var H = slider(ctl, "altura " + I("h") + " (m)", 5, 80, 1, 20, nb, d), G = escolha(ctl, "Onde", [["Terra (9,8 m/s²)", 9.8], ["Lua (1,6 m/s²)", 1.6], ["Marte (3,7 m/s²)", 3.7], ["Júpiter (24,8 m/s²)", 24.8]], 9.8, d);
    var bt = botaoAcao(ctl, "▶ Soltar", function () { tq = 0; an.zera(); an.liga(); });
    var lado = el("div", { class: "sim-lado pend" }); raiz.appendChild(lado);
    var fa = el("div", { class: "sim-fig anima" }), fg = el("div", { class: "sim-fig" }); lado.appendChild(fa); lado.appendChild(fg); var out = saida(raiz);
    var tq = 0, bola, ga, T;
    var an = animacao(raiz, function (dt) { tq = Math.min(T, tq + dt); var y = H.v - 0.5 * G.v * tq * tq; bola.setAttribute("cy", ga.Y(Math.max(0, y))); if (tq >= T) return false; });
    function d() {
      var h = H.v, g = G.v; T = Math.sqrt(2 * h / g);
      ga = Grafico(limpa(fa), { W: 220, H: 420, x: [-1, 1], y: [-0.03 * h, h * 1.05], semEixos: true });
      ga.linha([-0.9, 0.9], [0, 0], { cor: TINTA, esp: 3 });
      for (var t = 0; t <= T + 1e-9; t += 0.1) { var y = h - 0.5 * g * t * t; ga.ponto(-0.35, y, { r: 4, cor: CINZA }); }
      bola = ga.ponto(0.3, h, { r: 10 });
      ga.texto(0.95, h, br(h, 0) + " m", { ancora: "end", tam: 13 });
      var gr = Grafico(limpa(fg), { W: 520, H: 360, x: [0, T * 1.05], y: [0, g * T * 1.1], rx: "t (s)", ry: "v (m/s)" });
      gr.funcao(function (t) { return g * t; }, { cor: VERMELHO, esp: 2.6, ate: T }); gr.ponto(T, g * T);
      gr.texto(T, g * T, br(g * T, 1) + " m/s", { dx: -8, dy: -10, ancora: "end", cor: VERMELHO, negrito: true });
      out.innerHTML = "<p>Tempo de queda " + I("t") + " = √(2" + I("h") + "/" + I("g") + ") = <b>" + br(T, 2) + " s</b> &nbsp;·&nbsp; velocidade ao chegar " + I("v") + " = √(2" + I("gh") + ") = <b>" + br(g * T, 1) + " m/s</b> (" + br(g * T * 3.6, 0) + " km/h)</p>" +
        "<p class='sim-nota'>Sem resistência do ar, a massa não entra nas contas: uma pedra e uma pena caem juntas no vácuo.</p>";
    }
    d();
  };

  // =================================================================
  // FÍSICA — lendo os gráficos do MRUV
  // =================================================================
  SIMS["mruv-graficos"] = function (raiz) {
    var ctl = quadro(raiz, "Os três gráficos do movimento, lado a lado",
      "Mude " + I("s") + "<sub>0</sub>, " + I("v") + "<sub>0</sub> e " + I("a") + " e acompanhe os gráficos de posição, velocidade e aceleração. O instante marcado mostra como eles conversam entre si.");
    var S0 = slider(ctl, I("s") + "<sub>0</sub> (m)", -20, 20, 1, 0, nb, d), V0 = slider(ctl, I("v") + "<sub>0</sub> (m/s)", -10, 10, 0.5, 8, nb, d),
      A = slider(ctl, I("a") + " (m/s²)", -4, 4, 0.5, -2, nb, d), T = slider(ctl, "instante " + I("t") + " (s)", 0, 10, 0.1, 3, function (v) { return br(v, 1); }, d);
    var f = el("div", { class: "sim-figuras tres" }); raiz.appendChild(f); var fs = [el("div", { class: "sim-fig" }), el("div", { class: "sim-fig" }), el("div", { class: "sim-fig" })]; fs.forEach(function (x) { f.appendChild(x); });
    var out = saida(raiz);
    function d() {
      var s0 = S0.v, v0 = V0.v, a = A.v, t = T.v, sF = function (u) { return s0 + v0 * u + 0.5 * a * u * u; }, vF = function (u) { return v0 + a * u; };
      var ss = []; for (var u = 0; u <= 10; u += 0.1) ss.push(sF(u));
      var lo = Math.min(mini(ss), 0), hi = Math.max(maxi(ss), 1), p = (hi - lo) * 0.1;
      var g1 = Grafico(limpa(fs[0]), { W: 360, H: 260, x: [0, 10], y: [lo - p, hi + p], rx: "t (s)", ry: "s (m)" }); g1.funcao(sF, { cor: AZUL, esp: 2.6 }); g1.ponto(t, sF(t));
      g1.funcao(function (u) { return sF(t) + vF(t) * (u - t); }, { cor: VERMELHO, esp: 1.4, traco: "6 5", de: Math.max(0, t - 2), ate: Math.min(10, t + 2) });
      var vv = [vF(0), vF(10)], vlo = Math.min(mini(vv), 0) - 1, vhi = Math.max(maxi(vv), 0) + 1;
      var g2 = Grafico(limpa(fs[1]), { W: 360, H: 260, x: [0, 10], y: [vlo, vhi], rx: "t (s)", ry: "v (m/s)" });
      var xs = [], ya = [], yb = []; for (u = 0; u <= t + 1e-9; u += 0.05) { xs.push(u); ya.push(vF(u)); yb.push(0); }
      g2.preenche(xs, ya, yb, { cor: AZUL, op: 0.15 }); g2.funcao(vF, { cor: OURO, esp: 2.6 }); g2.ponto(t, vF(t));
      var g3 = Grafico(limpa(fs[2]), { W: 360, H: 260, x: [0, 10], y: [Math.min(a, 0) - 1, Math.max(a, 0) + 1], rx: "t (s)", ry: "a (m/s²)" }); g3.funcao(function () { return a; }, { cor: ROXO, esp: 2.6 }); g3.ponto(t, a);
      var inv = a !== 0 ? -v0 / a : null;
      out.innerHTML = "<p>Em " + I("t") + " = " + br(t, 1) + " s: " + I("s") + " = <b>" + br(sF(t)) + " m</b>, " + I("v") + " = <b>" + br(vF(t)) + " m/s</b>, " + I("a") + " = <b>" + br(a, 1) + " m/s²</b>.</p>" +
        "<p class='sim-nota'>A inclinação da reta tracejada no gráfico de " + I("s") + " é a velocidade; a área azul sob o gráfico de " + I("v") + " é o deslocamento até " + I("t") + " (" + br(sF(t) - s0) + " m); a inclinação do gráfico de " + I("v") + " é a aceleração." +
        (inv !== null && inv > 0 && inv < 10 ? " Em " + I("t") + " = " + br(inv, 1) + " s a velocidade zera: é o vértice da parábola de " + I("s") + ", onde o móvel inverte o sentido." : "") + "</p>";
    }
    d();
  };

  // =================================================================
  // VETORES — soma (polígono e paralelogramo)
  // =================================================================
  function desenhaVet(g, o, v, cor, rot, st) { g.seta(o[0], o[1], o[0] + v[0], o[1] + v[1], Object.assign({ cor: cor }, st || {})); if (rot) g.texto(o[0] + v[0] / 2, o[1] + v[1] / 2, "<tspan font-weight='700'>" + rot + "</tspan>", { cor: cor, dx: 8, dy: -8, tam: 17 }); }
  function polar(m, gr) { var r = gr * Math.PI / 180; return [m * Math.cos(r), m * Math.sin(r)]; }
  var grau = function (v) { return nb(v, 0) + "°"; };

  SIMS["soma-vetores"] = function (raiz) {
    var ctl = quadro(raiz, "Somando dois vetores",
      "Escolha módulo e ângulo de cada vetor (medido a partir do eixo " + I("x") + ") e compare as duas regras. O módulo da resultante sai da lei dos cossenos.");
    var MA = slider(ctl, "|<b>a</b>|", 0, 10, 0.5, 4, nb, d), GA = slider(ctl, "ângulo de <b>a</b>", 0, 360, 5, 0, grau, d),
      MB = slider(ctl, "|<b>b</b>|", 0, 10, 0.5, 3, nb, d), GB = slider(ctl, "ângulo de <b>b</b>", 0, 360, 5, 60, grau, d);
    var regra = botoes(ctl, "Regra", ["polígono", "paralelogramo"], "polígono", d);
    var lado = el("div", { class: "sim-lado" }); raiz.appendChild(lado);
    var fig = el("div", { class: "sim-fig" }), out = el("div", { class: "sim-saida" }); lado.appendChild(fig); lado.appendChild(out);
    function d() {
      var A = polar(MA.v, GA.v), B = polar(MB.v, GB.v), R = [A[0] + B[0], A[1] + B[1]], mR = Math.hypot(R[0], R[1]);
      var th = ((GB.v - GA.v) % 360 + 360) % 360; if (th > 180) th = 360 - th;
      var L = Math.max(4, MA.v + MB.v) * 1.12, g = Grafico(limpa(fig), { W: 440, H: 440, x: [-L, L], y: [-L, L], igual: true, rx: "x", ry: "y" });
      if (regra.v === "paralelogramo") { g.linha([A[0], R[0]], [A[1], R[1]], { cor: CINZA, esp: 1.4, traco: "6 5" }); g.linha([B[0], R[0]], [B[1], R[1]], { cor: CINZA, esp: 1.4, traco: "6 5" }); }
      desenhaVet(g, [0, 0], A, AZUL, "a"); desenhaVet(g, regra.v === "polígono" ? A : [0, 0], B, VERMELHO, "b");
      if (mR > 1e-9) desenhaVet(g, [0, 0], R, "#1E1E1E", "", { esp: 3.4 });
      out.innerHTML = "<p>Ângulo entre os vetores (com a mesma origem): θ = " + nb(th, 0) + "°</p>" +
        "<p>|<b>R</b>|² = " + I("a") + "² + " + I("b") + "² + 2" + I("ab") + " cos θ = " + br(MA.v * MA.v) + " + " + br(MB.v * MB.v) + " + 2 · " + br(MA.v * MB.v) + " · " + br(Math.cos(th * Math.PI / 180), 3) + "</p>" +
        "<p class='sim-grande'>|<b>R</b>| = <b>" + br(mR) + "</b></p>" +
        "<p class='sim-nota'>Casos extremos: θ = 0° dá " + I("a") + " + " + I("b") + " = " + br(MA.v + MB.v) + "; θ = 180° dá |" + I("a") + " − " + I("b") + "| = " + br(Math.abs(MA.v - MB.v)) + ". Qualquer outro ângulo fica entre os dois.</p>";
    }
    d();
  };

  SIMS.multiplicacao = function (raiz) {
    var ctl = quadro(raiz, "Multiplicando um vetor por um número",
      "O número " + I("k") + " estica ou encolhe o vetor; se for negativo, também inverte o sentido. A direção nunca muda.");
    var M = slider(ctl, "|<b>a</b>|", 0.5, 5, 0.5, 2, nb, d), G = slider(ctl, "ângulo de <b>a</b>", 0, 360, 5, 30, grau, d), K = slider(ctl, I("k"), -3, 3, 0.25, 1.5, nb, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var A = polar(M.v, G.v), k = K.v, KA = [k * A[0], k * A[1]], L = Math.max(4, 3 * M.v) * 1.1;
      var g = Grafico(limpa(fig), { W: 720, H: 380, x: [-L, L], y: [-L * 0.55, L * 0.55], igual: true, rx: "x", ry: "y" });
      g.linha([-L * 3 * Math.cos(G.v * Math.PI / 180), L * 3 * Math.cos(G.v * Math.PI / 180)], [-L * 3 * Math.sin(G.v * Math.PI / 180), L * 3 * Math.sin(G.v * Math.PI / 180)], { cor: CINZA, esp: 1, traco: "4 5" });
      if (k !== 0) desenhaVet(g, [0, 0], KA, VERMELHO, "", { esp: 6 });
      desenhaVet(g, [0, 0], A, AZUL, "a");
      if (k !== 0) g.texto(KA[0], KA[1], (k < 0 ? "(" + nb(k) + ")" : nb(k)) + "<tspan font-weight='700'>a</tspan>", { cor: VERMELHO, dx: 10, dy: 18, tam: 16 });
      out.innerHTML = "<p>|" + I("k") + "<b>a</b>| = |" + I("k") + "| · |<b>a</b>| = " + nb(Math.abs(k)) + " · " + nb(M.v) + " = <b>" + nb(Math.abs(k) * M.v) + "</b></p><p>" +
        (k > 1 ? "Com " + I("k") + " &gt; 1, o vetor é <b>esticado</b> e mantém o sentido." : k === 1 ? "Com " + I("k") + " = 1, nada muda." : k > 0 ? "Com 0 &lt; " + I("k") + " &lt; 1, o vetor <b>encolhe</b> e mantém o sentido." : k === 0 ? "Com " + I("k") + " = 0, sobra o <b>vetor nulo</b>." : k === -1 ? "Com " + I("k") + " = −1, obtemos o <b>oposto</b> de <b>a</b>: mesmo módulo, sentido contrário. É ele que usamos em <b>a</b> − <b>b</b> = <b>a</b> + (−<b>b</b>)." : "Com " + I("k") + " &lt; 0, o vetor <b>inverte o sentido</b> e tem o módulo multiplicado por |" + I("k") + "|.") + "</p>";
    }
    d();
  };

  SIMS.componentes = function (raiz) {
    var ctl = quadro(raiz, "Decompondo um vetor",
      "Gire o vetor por todos os quadrantes. As componentes " + I("a") + "<sub>x</sub> = " + I("a") + " cos θ e " + I("a") + "<sub>y</sub> = " + I("a") + " sen θ trocam de sinal sozinhas; o módulo continua o mesmo.");
    var M = slider(ctl, "módulo " + I("a"), 1, 10, 0.5, 5, nb, d), G = slider(ctl, "ângulo θ", 0, 360, 1, 143, grau, d);
    var lado = el("div", { class: "sim-lado" }); raiz.appendChild(lado);
    var fig = el("div", { class: "sim-fig" }), out = el("div", { class: "sim-saida" }); lado.appendChild(fig); lado.appendChild(out);
    function d() {
      var a = M.v, th = G.v, A = polar(a, th), L = 11;
      var g = Grafico(limpa(fig), { W: 440, H: 440, x: [-L, L], y: [-L, L], igual: true, rx: "x", ry: "y" });
      g.linha([A[0], A[0]], [0, A[1]], { cor: TINTA, esp: 1.2, traco: "4 4" }); g.linha([0, A[0]], [A[1], A[1]], { cor: TINTA, esp: 1.2, traco: "4 4" });
      if (Math.abs(A[0]) > 0.05) g.seta(0, 0, A[0], 0, { cor: VERMELHO, esp: 3.4 });
      if (Math.abs(A[1]) > 0.05) g.seta(0, 0, 0, A[1], { cor: ROXO, esp: 3.4 });
      g.seta(0, 0, A[0], A[1], { cor: AZUL, esp: 3 });
      var xs = [], ys = []; for (var u = 0; u <= th; u += 2) { xs.push(1.6 * Math.cos(u * Math.PI / 180)); ys.push(1.6 * Math.sin(u * Math.PI / 180)); }
      g.linha(xs, ys, { cor: TINTA, esp: 1.2 });
      var q = th % 360 === 0 || th === 90 || th === 180 || th === 270 ? "sobre um eixo" : th < 90 ? "1º quadrante" : th < 180 ? "2º quadrante" : th < 270 ? "3º quadrante" : "4º quadrante";
      var ref = Math.atan(Math.abs(A[1]) / Math.max(1e-12, Math.abs(A[0]))) * 180 / Math.PI;
      out.innerHTML = "<p><b>" + q + "</b></p><p><span style='color:" + VERMELHO + "'>" + I("a") + "<sub>x</sub></span> = " + nb(a) + " · cos " + nb(th, 0) + "° = <b>" + br(A[0]) + "</b></p>" +
        "<p><span style='color:" + ROXO + "'>" + I("a") + "<sub>y</sub></span> = " + nb(a) + " · sen " + nb(th, 0) + "° = <b>" + br(A[1]) + "</b></p>" +
        "<p>Volta: √(" + br(A[0]) + "² + " + br(A[1]) + "²) = " + br(Math.hypot(A[0], A[1])) + " ✓</p>" +
        "<p class='sim-nota'>A calculadora daria arctg(" + br(A[1]) + "/" + br(A[0]) + ") = " + br(Math.atan(A[1] / A[0]) * 180 / Math.PI, 1) + "°. O ângulo de referência é α = " + br(ref, 1) + "°, e os sinais (" + (A[0] >= 0 ? "+" : "−") + ", " + (A[1] >= 0 ? "+" : "−") + ") dizem em que quadrante ele mora.</p>";
    }
    d();
  };

  SIMS["produto-escalar"] = function (raiz) {
    var ctl = quadro(raiz, "Produto escalar e projeção",
      "<b>a</b>·<b>b</b> = " + I("ab") + " cos θ mede o quanto os vetores estão alinhados. A sombra de <b>b</b> sobre a reta de <b>a</b> é a projeção, verde quando concorda com <b>a</b> e vermelha quando discorda.");
    var MA = slider(ctl, "|<b>a</b>|", 1, 6, 0.5, 5, nb, d), MB = slider(ctl, "|<b>b</b>|", 1, 6, 0.5, 4, nb, d), TH = slider(ctl, "ângulo θ entre eles", 0, 180, 1, 50, grau, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var a = MA.v, b = MB.v, th = TH.v, c = Math.cos(th * Math.PI / 180), B = polar(b, th), proj = b * c, dot = a * b * c;
      var g = Grafico(limpa(fig), { W: 720, H: 330, x: [-6.5, 7], y: [-1.2, 6.5], igual: true });
      g.linha([-7, 7], [0, 0], { cor: CINZA, esp: 1, traco: "4 5" });
      g.linha([B[0], B[0]], [0, B[1]], { cor: TINTA, esp: 1.2, traco: "4 4" });
      var cor = Math.abs(proj) < 1e-9 ? CINZA : proj > 0 ? VERDE : VERMELHO;
      if (Math.abs(proj) > 0.03) g.seta(0, 0, proj, 0, { cor: cor, esp: 7 });
      desenhaVet(g, [0, 0], [a, 0], AZUL, "a"); desenhaVet(g, [0, 0], B, OURO, "b");
      g.texto(proj / 2, 0, "b cos θ = " + br(proj), { dy: 26, ancora: "middle", cor: cor, negrito: true });
      out.innerHTML = "<p class='sim-grande'><b>a</b>·<b>b</b> = " + nb(a) + " · " + nb(b) + " · cos " + nb(th, 0) + "° = <b>" + br(dot) + "</b></p><p>" +
        (Math.abs(c) < 1e-9 ? "θ = 90°: os vetores são <b>perpendiculares</b> e o produto é zero." : c > 0 ? "θ &lt; 90°: produto <b>positivo</b>, os vetores \"concordam\"." : "θ &gt; 90°: produto <b>negativo</b>, os vetores \"discordam\".") + "</p>" +
        "<p class='sim-nota'>Se <b>a</b> fosse uma força e <b>b</b> um deslocamento, esse número seria o trabalho realizado.</p>";
    }
    d();
  };

  SIMS["produto-vetorial"] = function (raiz) {
    var ctl = quadro(raiz, "Produto vetorial e área",
      "|<b>a</b> × <b>b</b>| = " + I("ab") + "|sen θ| é a área do paralelogramo formado pelos dois vetores. O resultado sai da folha (⊙) quando o giro de <b>a</b> para <b>b</b> é anti-horário, e entra (⊗) quando é horário.");
    var MA = slider(ctl, "|<b>a</b>|", 1, 6, 0.5, 4, nb, d), MB = slider(ctl, "|<b>b</b>|", 1, 6, 0.5, 3, nb, d), TH = slider(ctl, "ângulo de <b>a</b> para <b>b</b>", -180, 180, 5, 60, grau, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var a = MA.v, b = MB.v, th = TH.v, sn = Math.sin(th * Math.PI / 180), B = polar(b, th), cr = a * b * sn;
      var g = Grafico(limpa(fig), { W: 720, H: 360, x: [-6.5, 10.5], y: [-6.2, 6.2], igual: true });
      var pg = g.grupo(); s("path", { d: "M" + g.X(0) + " " + g.Y(0) + "L" + g.X(a) + " " + g.Y(0) + "L" + g.X(a + B[0]) + " " + g.Y(B[1]) + "L" + g.X(B[0]) + " " + g.Y(B[1]) + "Z", fill: "#F7E9EA", stroke: CINZA, "stroke-dasharray": "5 4" }, pg);
      desenhaVet(g, [0, 0], [a, 0], AZUL, "a"); desenhaVet(g, [0, 0], B, VERMELHO, "b");
      var xs = [], ys = []; for (var i = 0; i <= 30; i++) { var u = th * i / 30 * Math.PI / 180; xs.push(1.2 * Math.cos(u)); ys.push(1.2 * Math.sin(u)); }
      g.linha(xs, ys, { cor: OURO, esp: 2, cima: true });
      var cx = 8.2, cy = 0;
      if (Math.abs(sn) > 1e-9) { s("circle", { cx: g.X(cx), cy: g.Y(cy), r: 26, fill: "#fff", stroke: TINTA, "stroke-width": 2.5 }, g.grupo());
        if (sn > 0) s("circle", { cx: g.X(cx), cy: g.Y(cy), r: 6, fill: TINTA }, g.grupo());
        else { var gg = g.grupo(); s("line", { x1: g.X(cx) - 17, y1: g.Y(cy) - 17, x2: g.X(cx) + 17, y2: g.Y(cy) + 17, stroke: TINTA, "stroke-width": 2.5 }, gg); s("line", { x1: g.X(cx) - 17, y1: g.Y(cy) + 17, x2: g.X(cx) + 17, y2: g.Y(cy) - 17, stroke: TINTA, "stroke-width": 2.5 }, gg); }
        g.texto(cx, -1.6, sn > 0 ? "sai da folha" : "entra na folha", { ancora: "middle", tam: 13 }); }
      out.innerHTML = "<p class='sim-grande'>|<b>a</b> × <b>b</b>| = " + nb(a) + " · " + nb(b) + " · |sen " + nb(th, 0) + "°| = <b>" + br(Math.abs(cr)) + "</b> (área do paralelogramo)</p><p>" +
        (Math.abs(sn) < 1e-9 ? "Vetores paralelos: área zero, produto vetorial <b>nulo</b>." : "<b>a</b> × <b>b</b> = (" + br(cr) + ") <b>k̂</b>: " + (sn > 0 ? "aponta para fora da folha." : "aponta para dentro da folha.") + " Trocando a ordem, <b>b</b> × <b>a</b> = (" + br(-cr) + ") <b>k̂</b>.") + "</p>";
    }
    d();
  };

  SIMS.rio = function (raiz) {
    var ctl = quadro(raiz, "Atravessando o rio",
      "O barco aponta para a outra margem, mas a correnteza o arrasta. A velocidade em relação à margem é a soma vetorial das duas. Incline o barco contra a correnteza para chegar bem em frente.");
    var L = slider(ctl, "largura do rio (m)", 20, 200, 10, 60, nb, d), VB = slider(ctl, "barco em relação à água (m/s)", 1, 8, 0.5, 5, nb, d),
      VC = slider(ctl, "correnteza (m/s)", 0, 6, 0.5, 3, nb, d), AL = slider(ctl, "inclinação contra a correnteza", -60, 80, 1, 0, grau, d);
    var bt = botaoAcao(ctl, "▶ Atravessar", function () { tr = 0; an.zera(); an.liga(); });
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    var tr = 0, barco, g, T, vx, vy;
    var an = animacao(raiz, function (dt) { tr = Math.min(T, tr + dt * T / 3); barco.setAttribute("transform", "translate(" + (g.X(vx * tr) - g.X(0)) + "," + (g.Y(vy * tr) - g.Y(0)) + ")"); if (tr >= T) return false; });
    function d() {
      var l = L.v, vb = VB.v, vc = VC.v, al = AL.v * Math.PI / 180;
      vy = vb * Math.cos(al); vx = vc - vb * Math.sin(al); T = l / vy; var dx = vx * T;
      var W = Math.max(l * 1.6, Math.abs(dx) * 1.3 + l * 0.4);
      g = Grafico(limpa(fig), { W: 720, H: 360, x: [-W / 2, W / 2], y: [-l * 0.15, l * 1.15], igual: true, semEixos: true });
      var agua = s("rect", { x: g.X(-W), y: g.Y(l), width: g.X(W) - g.X(-W), height: g.Y(0) - g.Y(l), fill: "#E8F0FB" }); g.svg.insertBefore(agua, g.svg.children[1]);
      g.linha([-W, W], [0, 0], { cor: VERDE, esp: 3 }); g.linha([-W, W], [l, l], { cor: VERDE, esp: 3 });
      g.linha([0, dx], [0, l], { cor: TINTA, esp: 1.4, traco: "6 5" });
      g.linha([0, 0], [0, l], { cor: CINZA, esp: 1, traco: "3 4" });
      var k = l * 0.35 / Math.max(vb, vc, 1);
      g.seta(0, 0, -vb * Math.sin(al) * k, vb * Math.cos(al) * k, { cor: AZUL }); g.seta(-vb * Math.sin(al) * k, vb * Math.cos(al) * k, vx * k, vy * k, { cor: VERMELHO });
      g.seta(0, 0, vx * k, vy * k, { cor: "#1E1E1E", esp: 3.4 });
      g.ponto(dx, l, { cor: TINTA, r: 5 }); g.texto(dx, l, Math.abs(dx) < 0.5 ? "bem em frente!" : "chega " + br(Math.abs(dx), 0) + " m " + (dx > 0 ? "rio abaixo" : "rio acima"), { dy: -12, ancora: "middle", negrito: true });
      g.texto(W / 2 * 0.95, l / 2, "correnteza →", { ancora: "end", cor: VERMELHO, tam: 13 });
      barco = g.grupo(); s("path", { d: "M" + g.X(0) + " " + (g.Y(0) - 14) + "l7 10v14h-14v-14z", fill: "#F7E9EA", stroke: TINTA, "stroke-width": 1.5, transform: "rotate(" + (-AL.v) + " " + g.X(0) + " " + g.Y(0) + ")" }, barco);
      var vr = Math.hypot(vx, vy), ideal = vc <= vb ? Math.asin(vc / vb) * 180 / Math.PI : null;
      out.innerHTML = "<p>Velocidade em relação à margem: <b>" + br(vr) + " m/s</b> &nbsp;·&nbsp; tempo de travessia " + I("t") + " = " + I("L") + "/" + I("v") + "<sub>⊥</sub> = " + nb(l) + "/" + br(vy) + " = <b>" + br(T, 1) + " s</b></p>" +
        "<p class='sim-nota'>" + (ideal !== null ? "Para chegar bem em frente, incline o barco " + br(ideal, 1) + "° (sen α = " + I("v") + "<sub>c</sub>/" + I("v") + "<sub>b</sub>). A travessia mais <b>rápida</b>, porém, é apontando direto para a outra margem (0°)." : "A correnteza é mais rápida que o barco: é impossível chegar bem em frente.") + "</p>";
    }
    d();
  };

  // =================================================================
  // LANÇAMENTOS — vertical, horizontal e alcance × ângulo
  // =================================================================
  SIMS.vertical = function (raiz) {
    var ctl = quadro(raiz, "Lançamento vertical",
      "A bola sobe perdendo " + I("g") + " de velocidade a cada segundo, para no ponto mais alto e desce ganhando a mesma quantidade. Nos gráficos, " + I("y") + "(" + I("t") + ") é uma parábola e " + I("v") + "(" + I("t") + ") uma reta que corta o zero no topo.");
    var V0 = slider(ctl, I("v") + "<sub>0</sub> (m/s)", 2, 30, 1, 15, nb, d), H0 = slider(ctl, "altura inicial (m)", 0, 20, 1, 0, nb, d);
    var bt = botaoAcao(ctl, "▶ Lançar", function () { tt = 0; an.zera(); an.liga(); });
    var lado = el("div", { class: "sim-lado pend" }); raiz.appendChild(lado);
    var fa = el("div", { class: "sim-fig anima" }), fg = el("div", { class: "sim-figuras" }); lado.appendChild(fa); lado.appendChild(fg);
    var f1 = el("div", { class: "sim-fig" }), f2 = el("div", { class: "sim-fig" }); fg.appendChild(f1); fg.appendChild(f2); var out = saida(raiz);
    var tt = 0, T, bola, ga, g1m, g2m, G1, G2;
    var an = animacao(raiz, function (dt) {
      tt = Math.min(T, tt + dt); var y = H0.v + V0.v * tt - 4.9 * tt * tt, v = V0.v - 9.8 * tt;
      bola.setAttribute("cy", ga.Y(y)); g1m.setAttribute("cx", G1.X(tt)); g1m.setAttribute("cy", G1.Y(y)); g2m.setAttribute("cx", G2.X(tt)); g2m.setAttribute("cy", G2.Y(v));
      if (tt >= T) return false; });
    function d() {
      var v0 = V0.v, h0 = H0.v, g = 9.8, ts = v0 / g, H = h0 + v0 * v0 / (2 * g); T = (v0 + Math.sqrt(v0 * v0 + 2 * g * h0)) / g;
      ga = Grafico(limpa(fa), { W: 200, H: 420, x: [-1, 1], y: [-0.03 * H, H * 1.08], semEixos: true });
      ga.linha([-0.9, 0.9], [0, 0], { cor: TINTA, esp: 3 }); ga.linha([-0.5, 0.5], [H, H], { cor: OURO, esp: 1.2, traco: "4 4" });
      ga.texto(0.9, H, "H = " + br(H, 1) + " m", { ancora: "end", dy: -6, tam: 12, cor: OURO });
      bola = ga.ponto(0, h0, { r: 10 });
      G1 = Grafico(limpa(f1), { W: 520, H: 210, x: [0, T * 1.05], y: [0, H * 1.12], rx: "t (s)", ry: "y (m)" });
      G1.funcao(function (t) { return h0 + v0 * t - 4.9 * t * t; }, { cor: AZUL, esp: 2.6, ate: T }); g1m = G1.ponto(0, h0, { r: 5 });
      G2 = Grafico(limpa(f2), { W: 520, H: 210, x: [0, T * 1.05], y: [v0 - g * T - 2, v0 + 2], rx: "t (s)", ry: "v (m/s)" });
      G2.funcao(function (t) { return v0 - g * t; }, { cor: OURO, esp: 2.6, ate: T }); G2.ponto(ts, 0, { cor: TINTA, r: 4 }); g2m = G2.ponto(0, v0, { r: 5 });
      out.innerHTML = "<p>Subida: " + I("t") + "<sub>s</sub> = " + I("v") + "<sub>0</sub>/" + I("g") + " = <b>" + br(ts) + " s</b> &nbsp;·&nbsp; altura máxima " + I("H") + " = " + I("h") + "<sub>0</sub> + " + I("v") + "<sub>0</sub>²/(2" + I("g") + ") = <b>" + br(H) + " m</b> &nbsp;·&nbsp; tempo total = <b>" + br(T) + " s</b></p>" +
        (h0 === 0 ? "<p class='sim-nota'>Saindo do chão, a descida leva o mesmo tempo que a subida e a bola volta com a mesma rapidez " + I("v") + "<sub>0</sub>.</p>" : "");
    }
    d();
  };

  SIMS.horizontal = function (raiz) {
    var ctl = quadro(raiz, "Lançamento horizontal × queda livre",
      "Duas bolas saem juntas da mesma altura: uma é solta, a outra lançada na horizontal. As \"fotos\" a cada 0,1 s mostram que elas estão sempre na mesma altura: o movimento horizontal não interfere no vertical.");
    var V0 = slider(ctl, I("v") + "<sub>0</sub> horizontal (m/s)", 0, 20, 1, 8, nb, d), H = slider(ctl, "altura (m)", 2, 40, 1, 12, nb, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var v0 = V0.v, h = H.v, T = Math.sqrt(2 * h / 9.8), A = v0 * T;
      var g = Grafico(limpa(fig), { W: 720, H: 360, x: [-2, Math.max(A, 8) * 1.1 + 1], y: [0, h * 1.12], igual: true, rx: "x (m)", ry: "y (m)" });
      g.funcao(function (x) { return v0 > 0 ? h - 4.9 * (x / v0) * (x / v0) : NaN; }, { cor: AZUL, esp: 1.4, traco: "5 4", de: 0, ate: A });
      var dt = T > 1.6 ? 0.2 : 0.1;
      for (var t = 0; t <= T + 1e-9; t += dt) { var y = h - 4.9 * t * t;
        g.linha([0, v0 * t], [y, y], { cor: CINZA, esp: 0.8, traco: "2 4" }); g.ponto(0, y, { r: 5, cor: VERMELHO }); g.ponto(v0 * t, y, { r: 5, cor: AZUL }); }
      g.legenda([[VERMELHO, "solta (queda livre)"], [AZUL, "lançada na horizontal"]]);
      out.innerHTML = "<p>As duas chegam ao chão em " + I("t") + " = √(2" + I("h") + "/" + I("g") + ") = <b>" + br(T, 2) + " s</b>, seja qual for " + I("v") + "<sub>0</sub>. Nesse tempo, a lançada avança " + I("A") + " = " + I("v") + "<sub>0</sub>" + I("t") + " = <b>" + br(A, 1) + " m</b>.</p><p class='sim-nota'>Fotos a cada " + br(dt, 1) + " s. Na horizontal os espaçamentos são iguais (MRU); na vertical crescem (MRUV).</p>";
    }
    d();
  };

  SIMS["alcance-angulo"] = function (raiz) {
    var ctl = quadro(raiz, "Qual ângulo vai mais longe?",
      "A curva mostra o alcance para cada ângulo de lançamento. Saindo do chão, o máximo é em 45° e ângulos complementares empatam. Suba o ponto de partida e veja o melhor ângulo ficar <b>menor</b> que 45°.");
    var V0 = slider(ctl, I("v") + "<sub>0</sub> (m/s)", 5, 30, 1, 15, nb, d), H0 = slider(ctl, "altura de partida (m)", 0, 40, 1, 0, nb, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    function d() {
      var v0 = V0.v, h0 = H0.v, g = 9.8;
      var A = function (th) { var r = th * Math.PI / 180, vx = v0 * Math.cos(r), vy = v0 * Math.sin(r); return vx * (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g; };
      var best = 0, bA = 0; for (var t = 0; t <= 90; t += 0.1) { var a = A(t); if (a > bA) { bA = a; best = t; } }
      var gr = Grafico(limpa(fig), { W: 720, H: 320, x: [0, 90], y: [0, bA * 1.15], rx: "θ (graus)", ry: "alcance (m)" });
      gr.funcao(A, { cor: AZUL, esp: 2.8 }); gr.linha([45, 45], [0, bA * 1.15], { cor: CINZA, esp: 1, traco: "4 4" });
      gr.ponto(best, bA); gr.texto(best, bA, "máximo: " + br(best, 1) + "°", { dy: -12, ancora: "middle", cor: VERMELHO, negrito: true });
      gr.ponto(30, A(30), { cor: OURO, r: 5 }); gr.ponto(60, A(60), { cor: OURO, r: 5 });
      out.innerHTML = "<p>Melhor ângulo: <b>" + br(best, 1) + "°</b>, com alcance de <b>" + br(bA, 1) + " m</b>. Em 30° e 60° (pontos amarelos): " + br(A(30), 1) + " m e " + br(A(60), 1) + " m" + (h0 === 0 ? ", iguais." : ", já diferentes.") + "</p>" +
        (h0 > 0 ? "<p class='sim-nota'>Partindo do alto, a bola ganha tempo de voo \"de graça\" na descida; vale a pena gastar mais velocidade na horizontal, por isso o ângulo ótimo cai abaixo de 45°. É o que fazem os arremessadores de peso.</p>" : "");
    }
    d();
  };

  // =================================================================
  // EXPERIMENTOS — MHS, partículas de gás e bússolas ao redor do ímã
  // =================================================================
  SIMS.mhs = function (raiz) {
    var ctl = quadro(raiz, "Movimento harmônico simples",
      "Um corpo preso a uma mola oscila em torno do equilíbrio: " + I("x") + "(" + I("t") + ") = " + I("A") + " cos(2π" + I("t") + "/" + I("T") + "). A amplitude diz até onde ele vai; o período, quanto tempo leva uma ida e volta completa.");
    var A = slider(ctl, "amplitude " + I("A") + " (cm)", 1, 10, 0.5, 6, nb, d), T = slider(ctl, "período " + I("T") + " (s)", 0.5, 4, 0.1, 2, function (v) { return br(v, 1); }, d);
    var bt = botaoAcao(ctl, "❚❚ Pausar", function () { if (an.ativo) { an.desliga(); bt.textContent = "▶ Continuar"; } else { an.liga(); bt.textContent = "❚❚ Pausar"; } });
    var fa = el("div", { class: "sim-fig" }), fg = el("div", { class: "sim-fig" }); raiz.appendChild(fa); raiz.appendChild(fg); var out = saida(raiz);
    var ga, gg, corpo, mola, marca, tt = 0;
    function molaPath(xe) { var x0 = ga.X(-12), x1 = ga.X(xe) - 22, n = 14, p = "M" + x0 + " " + ga.Y(0); for (var i = 1; i < n; i++) p += "L" + (x0 + (x1 - x0) * i / n) + " " + (ga.Y(0) + (i % 2 ? -12 : 12)); return p + "L" + x1 + " " + ga.Y(0); }
    var an = animacao(raiz, function (dt, t) { tt = t; var x = A.v * Math.cos(2 * Math.PI * t / T.v);
      corpo.setAttribute("x", ga.X(x) - 22); mola.setAttribute("d", molaPath(x)); var tm = t % (2 * T.v); marca.setAttribute("cx", gg.X(tm)); marca.setAttribute("cy", gg.Y(x)); });
    function d() {
      var a = A.v, p = T.v;
      ga = Grafico(limpa(fa), { W: 720, H: 110, x: [-13, 13], y: [-1, 1], semEixos: true });
      ga.linha([-12.5, -12.5], [-0.8, 0.8], { cor: TINTA, esp: 5 }); ga.linha([-12.5, 13], [-0.42, -0.42], { cor: CINZA, esp: 1 });
      ga.linha([0, 0], [-0.6, 0.9], { cor: VERDE, esp: 1.2, traco: "3 3" }); ga.texto(0, 0.95, "equilíbrio", { ancora: "middle", tam: 12, cor: VERDE });
      ga.linha([-a, -a], [-0.6, 0.6], { cor: OURO, esp: 1, traco: "2 3" }); ga.linha([a, a], [-0.6, 0.6], { cor: OURO, esp: 1, traco: "2 3" });
      mola = s("path", { d: "", fill: "none", stroke: TINTA, "stroke-width": 2 }, ga.grupo());
      corpo = s("rect", { x: 0, y: ga.Y(0) - 18, width: 44, height: 36, rx: 5, fill: VERMELHO }, ga.grupo());
      gg = Grafico(limpa(fg), { W: 720, H: 260, x: [0, 2 * p], y: [-11, 11], rx: "t (s)", ry: "x (cm)" });
      gg.funcao(function (t) { return a * Math.cos(2 * Math.PI * t / p); }, { cor: AZUL, esp: 2.6 });
      marca = gg.ponto(0, a, { r: 6 });
      var x = a * Math.cos(2 * Math.PI * tt / p); corpo.setAttribute("x", ga.X(x) - 22); mola.setAttribute("d", molaPath(x));
      out.innerHTML = "<p>Frequência " + I("f") + " = 1/" + I("T") + " = <b>" + br(1 / p) + " Hz</b> &nbsp;·&nbsp; frequência angular ω = 2π/" + I("T") + " = <b>" + br(2 * Math.PI / p) + " rad/s</b> &nbsp;·&nbsp; velocidade máxima (no equilíbrio) " + I("v") + "<sub>máx</sub> = " + I("A") + "ω = <b>" + br(a * 2 * Math.PI / p, 1) + " cm/s</b></p>" +
        "<p class='sim-nota'>Mudar a amplitude não muda o período. É essa propriedade que faz o pêndulo marcar o tempo.</p>";
    }
    d(); an.liga();
  };

  SIMS.particulas = function (raiz) {
    var ctl = quadro(raiz, "O gás visto por dentro",
      "Cada bolinha é uma partícula do ar. Esquentar é deixá-las mais rápidas. Com a pressão constante (o êmbolo livre, como o balão), elas empurram mais forte e o volume cresce na proporção da temperatura <b>em kelvin</b>.");
    var TC = slider(ctl, "temperatura (°C)", -100, 200, 5, 25, nb, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    var N = 45, P = [], svg, emb, caixa, larg = 0, pts = [];
    for (var i = 0; i < N; i++) { var ang = Math.random() * 2 * Math.PI; P.push({ x: 40 + Math.random() * 200, y: 30 + Math.random() * 200, dx: Math.cos(ang), dy: Math.sin(ang) }); }
    svg = s("svg", { viewBox: "0 0 720 280", class: "sim-svg" }, fig);
    caixa = s("path", { d: "", fill: "#F5F7FA", stroke: TINTA, "stroke-width": 3 }, svg);
    emb = s("rect", { x: 0, y: 22, width: 12, height: 216, fill: "#5B6B7C" }, svg);
    var hast = s("rect", { x: 0, y: 124, width: 200, height: 12, fill: "#8A96A3" }, svg);
    P.forEach(function (p) { pts.push(s("circle", { r: 5, fill: AZUL }, svg)); });
    var rot = s("text", { x: 30, y: 268, class: "sim-anot", "font-size": 14, fill: TINTA }, svg);
    var an = animacao(raiz, function (dt) {
      var K = TC.v + 273, vel = 70 * Math.sqrt(K / 298);
      var alvo = 30 + 250 * K / 298; larg += (alvo - larg) * Math.min(1, dt * 3);
      emb.setAttribute("x", 20 + larg); hast.setAttribute("x", 32 + larg); caixa.setAttribute("d", "M" + (20 + larg) + " 20H20V240H" + (20 + larg));
      P.forEach(function (p, i) { p.x += p.dx * vel * dt; p.y += p.dy * vel * dt;
        if (p.x < 26) { p.x = 26; p.dx = Math.abs(p.dx); } if (p.x > 14 + larg) { p.x = 14 + larg; p.dx = -Math.abs(p.dx); }
        if (p.y < 26) { p.y = 26; p.dy = Math.abs(p.dy); } if (p.y > 234) { p.y = 234; p.dy = -Math.abs(p.dy); }
        pts[i].setAttribute("cx", p.x); pts[i].setAttribute("cy", p.y); });
    });
    function d() {
      var K = TC.v + 273, cor = K < 250 ? AZUL : K < 350 ? ROXO : VERMELHO;
      pts.forEach(function (c) { c.setAttribute("fill", cor); });
      rot.textContent = "T = " + K + " K";
      out.innerHTML = "<p>" + I("T") + " = " + nb(TC.v) + " + 273 = <b>" + K + " K</b> &nbsp;·&nbsp; rapidez média das partículas ∝ √" + I("T") + ": <b>" + br(Math.sqrt(K / 298) * 100, 0) + "%</b> da que têm a 25 °C &nbsp;·&nbsp; volume: <b>" + br(K / 298 * 100, 0) + "%</b> do volume a 25 °C</p>" +
        "<p class='sim-nota'>No zero absoluto (−273 °C), as partículas parariam e o volume do gás ideal iria a zero: é por isso que a escala kelvin começa ali.</p>";
    }
    larg = 30 + 250 * (TC.v + 273) / 298; d(); an.liga();
  };

  SIMS.bussola = function (raiz) {
    var ctl = quadro(raiz, "Bússolas ao redor de um ímã",
      "Cada agulha aponta na direção do campo magnético naquele ponto, com a ponta vermelha indicando o norte da agulha. Passe o mouse (ou o dedo) sobre a figura para levar uma bússola grande com você.");
    var inv = chave(ctl, "inverter os polos do ímã", false, d);
    var lin = chave(ctl, "mostrar linhas de campo", true, d);
    var fig = el("div", { class: "sim-fig" }); raiz.appendChild(fig); var out = saida(raiz);
    var W = 720, H = 400, cx = 360, cy = 200, dd = 70, svg, grande;
    function campo(x, y) { var sg = inv.v ? -1 : 1, nx = cx + sg * dd, sx = cx - sg * dd; // polo N em nx, S em sx
      var ax = x - nx, ay = y - ny(), bx = x - sx, by = y - cy, ra = Math.pow(ax * ax + ay * ay, 1.5) + 1e-6, rb = Math.pow(bx * bx + by * by, 1.5) + 1e-6;
      return [ax / ra - bx / rb, ay / ra - by / rb]; }
    function ny() { return cy; }
    function agulha(g, x, y, tam) { var B = campo(x, y), m = Math.hypot(B[0], B[1]); if (m === 0) return; var ux = B[0] / m, uy = B[1] / m, px = -uy, py = ux;
      s("path", { d: "M" + (x + ux * tam) + " " + (y + uy * tam) + "L" + (x + px * tam * 0.28) + " " + (y + py * tam * 0.28) + "L" + (x - px * tam * 0.28) + " " + (y - py * tam * 0.28) + "Z", fill: VERMELHO }, g);
      s("path", { d: "M" + (x - ux * tam) + " " + (y - uy * tam) + "L" + (x + px * tam * 0.28) + " " + (y + py * tam * 0.28) + "L" + (x - px * tam * 0.28) + " " + (y - py * tam * 0.28) + "Z", fill: "#C4CED9" }, g); }
    function d() {
      svg = s("svg", { viewBox: "0 0 " + W + " " + H, class: "sim-svg", style: "touch-action:none;overflow:hidden" }, limpa(fig));
      s("rect", { x: 0, y: 0, width: W, height: H, fill: "#FBFCFD" }, svg);
      if (lin.v) { var gl = s("g", {}, svg), sg = inv.v ? -1 : 1;
        for (var k = 0; k < 16; k++) { var a0 = (k + 0.5) / 16 * 2 * Math.PI, x = cx + sg * dd + 10 * Math.cos(a0), y = cy + 10 * Math.sin(a0), p = "M" + x + " " + y;
          for (var n = 0; n < 900; n++) { var B = campo(x, y), m = Math.hypot(B[0], B[1]); if (!m) break; x += 3 * B[0] / m; y += 3 * B[1] / m; p += "L" + x.toFixed(1) + " " + y.toFixed(1);
            if (x < -50 || x > W + 50 || y < -50 || y > H + 50 || Math.hypot(x - (cx - sg * dd), y - cy) < 12) break; }
          s("path", { d: p, fill: "none", stroke: "#C9D3DE", "stroke-width": 1.2 }, gl); } }
      var ga = s("g", {}, svg);
      for (var i = 0; i < 12; i++) for (var j = 0; j < 7; j++) { var X = 40 + i * 58, Y = 30 + j * 57; if (Math.abs(X - cx) < 115 && Math.abs(Y - cy) < 35) continue; agulha(ga, X, Y, 13); }
      var sg2 = inv.v ? -1 : 1;
      s("rect", { x: cx - 100, y: cy - 22, width: 100, height: 44, fill: sg2 > 0 ? "#3A5FE0" : "#A51D1D" }, svg); s("rect", { x: cx, y: cy - 22, width: 100, height: 44, fill: sg2 > 0 ? "#A51D1D" : "#3A5FE0" }, svg);
      var tN = s("text", { x: cx + sg2 * 50, y: cy + 8, "text-anchor": "middle", "font-size": 22, "font-weight": 700, fill: "#fff" }, svg); tN.textContent = "N";
      var tS = s("text", { x: cx - sg2 * 50, y: cy + 8, "text-anchor": "middle", "font-size": 22, "font-weight": 700, fill: "#fff" }, svg); tS.textContent = "S";
      grande = s("g", { opacity: 0 }, svg);
      svg.addEventListener("pointermove", function (e) { var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
        while (grande.firstChild) grande.removeChild(grande.firstChild);
        if (Math.abs(x - cx) < 105 && Math.abs(y - cy) < 28) { grande.setAttribute("opacity", 0); return; }
        s("circle", { cx: x, cy: y, r: 30, fill: "#fff", stroke: TINTA, "stroke-width": 2.5 }, grande); agulha(grande, x, y, 24); grande.setAttribute("opacity", 1); });
      svg.addEventListener("pointerleave", function () { grande.setAttribute("opacity", 0); });
      out.innerHTML = "<p class='sim-nota'>Fora do ímã, as linhas de campo saem do polo <b>norte</b> e entram no polo <b>sul</b>. Repare: o norte da agulha é atraído pelo sul do ímã. A Terra é um grande ímã cujo polo sul magnético fica perto do polo norte geográfico, e é por isso que a bússola aponta para o norte.</p>";
    }
    d();
  };

  // =================================================================
  // inicialização: só monta cada simulação quando ela chega perto da tela
  // =================================================================
  // data-parte="1" ou "2": mostra só a primeira ou a segunda parte de uma simulação dividida
  function parte(no) {
    var p = no.dataset.parte; if (!p) return;
    var filhos = [].slice.call(no.children), corte = filhos.findIndex(function (c) { return c.classList.contains("sim-sub"); });
    if (corte < 0) return;
    filhos.forEach(function (c, i) { if ((p === "1" && i >= corte) || (p === "2" && i < corte)) c.style.display = "none"; });
    if (p === "2") filhos[corte].classList.remove("sim-sub");
    no.querySelectorAll(".sim-titulo").forEach(function (t) { t.innerHTML = t.innerHTML.replace(/^\d\.\s*/, ""); });
  }
  function monta(no) {
    if (no.dataset.montado) return;
    no.dataset.montado = "1";
    var f = SIMS[no.dataset.sim];
    if (!f) { no.innerHTML = aviso("Simulação “" + no.dataset.sim + "” não encontrada."); return; }
    try { f(no); parte(no); } catch (e) { no.innerHTML = aviso("Não foi possível abrir a simulação."); if (window.console) console.error(e); }
  }
  function inicia() {
    var nos = document.querySelectorAll(".sim[data-sim]");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { monta(e.target); io.unobserve(e.target); } });
      }, { rootMargin: "400px" });
      nos.forEach(function (n) { io.observe(n); });
    } else nos.forEach(monta);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia); else inicia();
})();
