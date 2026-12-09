import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Conjuntos numéricos e intervalos · Integra Exatas")

@app.cell(hide_code=True)
def _():
    import marimo as mo
    import re as _re
    import numpy as np
    import matplotlib
    import matplotlib.ticker
    import matplotlib.pyplot as plt

    AZUL, VERMELHO, OURO, VERDE, ROXO, CINZA = "#173B68", "#B52C3A", "#C8962E", "#2E7D4F", "#6B4FA0", "#8A96A3"
    plt.rcParams.update({
        "figure.dpi": 110, "font.size": 11, "axes.titlesize": 12, "axes.labelsize": 11,
        "axes.edgecolor": "#5B6B7C", "axes.linewidth": 0.8, "axes.grid": True,
        "grid.color": "#E3E8EE", "grid.linewidth": 0.8, "axes.spines.top": False,
        "axes.spines.right": False, "legend.frameon": False, "figure.facecolor": "white",
        "axes.formatter.use_locale": False,
    })

    def br(x, n=2):
        """número com vírgula decimal"""
        s = f"{x:,.{n}f}".replace(",", "X").replace(".", ",").replace("X", ".")
        return s

    def virgula(ax):
        """eixos com vírgula decimal"""
        fmt = matplotlib.ticker.FuncFormatter(lambda v, _p: f"{v:g}".replace(".", ",").replace("-", "−"))
        ax.xaxis.set_major_formatter(fmt); ax.yaxis.set_major_formatter(fmt)
    if not getattr(mo, "_virgula_ok", False):
        _md_orig = mo.md
        def _md_virgula(texto):
            # dentro de $...$, 0,30 vira 0{,}30 (sem o espaço que o LaTeX põe depois da vírgula)
            return _md_orig(_re.sub(r"\$[^$]+\$", lambda m: _re.sub(r"(\d),(\d)", r"\1{,}\2", m.group(0)), texto))
        mo.md = _md_virgula
        mo._virgula_ok = True
        import matplotlib.text as _mtext
        _set_orig = _mtext.Text.set_text
        def _set_virgula(self, s):
            if isinstance(s, str) and "$" in s:
                s = _re.sub(r"\$[^$]+\$", lambda m: _re.sub(r"(\d),(\d)", r"\1{,}\2", m.group(0)), s)
            return _set_orig(self, s)
        _mtext.Text.set_text = _set_virgula
    return AZUL, CINZA, OURO, ROXO, VERDE, VERMELHO, br, mo, np, plt, virgula


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    ### Onde mora cada número?
    Escolha um número e veja a que conjuntos ele pertence e onde ele fica na reta real. Lembre: $\mathbb N \subset \mathbb Z \subset \mathbb Q \subset \mathbb R$.
    """)
    return


@app.cell(hide_code=True)
def _(mo, np):
    NUMEROS = {
        "7": (7.0, 0), "0": (0.0, 0), "−4": (-4.0, 1), "−3/4": (-0.75, 2),
        "0,333… (= 1/3)": (1 / 3, 2), "2,5 (= 5/2)": (2.5, 2), "√4 (= 2)": (2.0, 0),
        "√2": (float(np.sqrt(2)), 3), "π": (float(np.pi), 3), "−√5": (float(-np.sqrt(5)), 3),
    }
    escolha = mo.ui.dropdown(options=list(NUMEROS), value="√2", label="Número")
    escolha
    return NUMEROS, escolha


@app.cell(hide_code=True)
def _(AZUL, CINZA, NUMEROS, VERMELHO, escolha, mo, plt):
    from matplotlib.patches import FancyBboxPatch
    _valor, _nivel = NUMEROS[escolha.value]
    _fig, (_ax, _ax2) = plt.subplots(1, 2, figsize=(9.2, 3.6), gridspec_kw={"width_ratios": [1.15, 1]})
    _nomes = [r"$\mathbb{N}$  naturais", r"$\mathbb{Z}$  inteiros", r"$\mathbb{Q}$  racionais", r"$\mathbb{R}$  reais"]
    def _caixa(j):  # j = 0 (ℕ, a de dentro) ... 3 (ℝ, a de fora)
        m = 0.62 * (3 - j)
        return m, 0.62 * (3 - j), 7 - 2 * m, (5.2 - 0.52 * (3 - j)) - 0.62 * (3 - j)
    for _j in range(3, -1, -1):
        _x0, _y0, _w, _h = _caixa(_j)
        _ativo = _j == _nivel
        _cor = VERMELHO if _ativo else AZUL
        _ax.add_patch(FancyBboxPatch((_x0, _y0), _w, _h, boxstyle="round,pad=0.02,rounding_size=0.3",
                                     fc="#FBEFF0" if _ativo else "white", ec=_cor, lw=2 if _ativo else 1.1))
        _ax.text(_x0 + 0.2, _y0 + _h - 0.26, _nomes[_j], fontsize=10.5, color=_cor, va="center")
    _yp = _caixa(_nivel)[1] + 0.31
    _ax.plot(3.5, _yp, "o", ms=10, color=VERMELHO, zorder=5)
    _ax.text(3.75, _yp, escolha.value, va="center", fontsize=11, color=VERMELHO, weight="bold")
    _ax.set_xlim(-0.2, 7.2); _ax.set_ylim(-0.2, 5.3); _ax.axis("off")
    # reta real
    _ax2.axhline(0, color="#5B6B7C", lw=1.2)
    for _x in range(-5, 8):
        _ax2.plot([_x, _x], [-0.06, 0.06], color="#5B6B7C", lw=1)
        _ax2.text(_x, -0.2, str(_x).replace("-", "−"), ha="center", va="top", fontsize=9, color=CINZA)
    _ax2.plot(_valor, 0, "o", ms=11, color=VERMELHO, zorder=5)
    _ax2.annotate(escolha.value, (_valor, 0.08), (_valor, 0.45), ha="center", fontsize=11, color=VERMELHO, weight="bold",
                  arrowprops=dict(arrowstyle="-|>", color=VERMELHO, lw=1))
    _ax2.set_xlim(-5.5, 7.5); _ax2.set_ylim(-0.6, 0.8); _ax2.axis("off"); _ax2.set_title("Na reta real", color=AZUL)
    _fig.tight_layout()
    _pertence = ["ℕ", "ℤ", "ℚ", "ℝ"][_nivel:]
    _nao = ["ℕ", "ℤ", "ℚ", "ℝ"][:_nivel]
    _explica = {0: "É um número natural, então pertence a todos os conjuntos.",
                1: "É inteiro negativo: não é natural, mas é inteiro (e, portanto, racional e real).",
                2: "Pode ser escrito como fração de inteiros, mas não é inteiro: é racional (e real).",
                3: "Não pode ser escrito como fração de inteiros: sua representação decimal é infinita e não periódica. É **irracional** (pertence a ℝ, mas não a ℚ)."}
    _out = mo.vstack([mo.as_html(_fig), mo.md(f"**Pertence a:** {', '.join(_pertence)}" + (f" &nbsp;·&nbsp; **não pertence a:** {', '.join(_nao)}" if _nao else "") + f"  \n{_explica[_nivel]}")])
    plt.close(_fig)
    _out
    return


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    ### Monte um intervalo
    Ajuste as extremidades e escolha se cada uma pertence ou não ao intervalo (bolinha cheia ou vazia).
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    ext_a = mo.ui.slider(-5, 5, step=0.5, value=-2, label="Extremidade esquerda $a$", show_value=True)
    ext_b = mo.ui.slider(-5, 5, step=0.5, value=3, label="Extremidade direita $b$", show_value=True)
    fecha_a = mo.ui.switch(value=True, label="$a$ pertence ao intervalo")
    fecha_b = mo.ui.switch(value=False, label="$b$ pertence ao intervalo")
    infinito = mo.ui.dropdown(["nenhum", "−∞ à esquerda", "+∞ à direita"], value="nenhum", label="Intervalo infinito")
    mo.vstack([mo.hstack([ext_a, fecha_a], justify="start", gap=2, wrap=True), mo.hstack([ext_b, fecha_b], justify="start", gap=2, wrap=True), infinito])
    return ext_a, ext_b, fecha_a, fecha_b, infinito


@app.cell(hide_code=True)
def _(AZUL, CINZA, VERMELHO, br, ext_a, ext_b, fecha_a, fecha_b, infinito, mo, plt):
    _a, _b = ext_a.value, ext_b.value
    _esq_inf = infinito.value.startswith("−∞")
    _dir_inf = infinito.value.startswith("+∞")
    def _n(v): return br(v, 1).replace(",0", "").replace("-", "−")
    if not _esq_inf and not _dir_inf and _a >= _b and not (_a == _b and fecha_a.value and fecha_b.value):
        _out = mo.callout(mo.md("Para formar um intervalo, a extremidade esquerda precisa ser **menor** que a direita."), kind="warn")
    else:
        _fig, _ax = plt.subplots(figsize=(9.2, 1.7))
        _ax.axhline(0, color="#5B6B7C", lw=1.2)
        for _x in range(-6, 7):
            _ax.plot([_x, _x], [-0.06, 0.06], color="#5B6B7C", lw=1)
            _ax.text(_x, -0.22, str(_x).replace("-", "−"), ha="center", va="top", fontsize=9, color=CINZA)
        _x0 = -6.3 if _esq_inf else _a
        _x1 = 6.3 if _dir_inf else _b
        _ax.plot([_x0, _x1], [0, 0], color=VERMELHO, lw=5, solid_capstyle="butt", zorder=3)
        if _esq_inf: _ax.annotate("", (-6.5, 0), (-5.8, 0), arrowprops=dict(arrowstyle="-|>", color=VERMELHO, lw=2.5))
        else: _ax.plot(_a, 0, "o", ms=11, mfc=(VERMELHO if fecha_a.value else "white"), mec=VERMELHO, mew=2, zorder=4)
        if _dir_inf: _ax.annotate("", (6.5, 0), (5.8, 0), arrowprops=dict(arrowstyle="-|>", color=VERMELHO, lw=2.5))
        else: _ax.plot(_b, 0, "o", ms=11, mfc=(VERMELHO if fecha_b.value else "white"), mec=VERMELHO, mew=2, zorder=4)
        _ax.set_xlim(-6.7, 6.7); _ax.set_ylim(-0.55, 0.35); _ax.axis("off")
        _fig.tight_layout()
        _ae = r"]-\infty" if _esq_inf else ("[" if fecha_a.value else "]") + _n(_a)
        _bd = r"+\infty[" if _dir_inf else _n(_b) + ("]" if fecha_b.value else "[")
        _cond = []
        if not _esq_inf: _cond.append(_n(_a) + (r"\le" if fecha_a.value else "<"))
        _cond.append("x")
        if not _dir_inf: _cond.append((r"\le" if fecha_b.value else "<") + _n(_b))
        _out = mo.vstack([mo.as_html(_fig), mo.md(f"**Notação de intervalo:** $\\;{_ae}\\,;\\,{_bd}$ &nbsp;&nbsp;&nbsp; **Notação de conjunto:** $\\;\\{{x \\in \\mathbb{{R}} \\mid {' '.join(_cond)}\\}}$")])
        plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
