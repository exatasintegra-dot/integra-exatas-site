import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Pêndulo: previsão e medida de g · Integra Exatas")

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
    ### 1. Previsão: o período do pêndulo
    Para pequenas oscilações, $T = 2\pi\sqrt{L/g}$: o período depende só do comprimento $L$ e da gravidade $g$, e não da massa.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    p_L = mo.ui.slider(0.1, 2.0, step=0.05, value=0.7, label="comprimento $L$ (m)", show_value=True)
    p_g = mo.ui.dropdown({"Terra (9,8 m/s²)": 9.8, "Lua (1,6 m/s²)": 1.6, "Marte (3,7 m/s²)": 3.7}, value="Terra (9,8 m/s²)", label="Onde")
    mo.hstack([p_L, p_g], justify="start", gap=2, wrap=True)
    return p_L, p_g


@app.cell(hide_code=True)
def _(AZUL, VERMELHO, br, mo, np, p_L, p_g, plt, virgula):
    _L, _g = p_L.value, p_g.value
    _T = 2 * np.pi * np.sqrt(_L / _g)
    _Ls = np.linspace(0.05, 2.1, 200)
    _fig, _ax = plt.subplots(figsize=(8.6, 3.4))
    _ax.plot(_Ls, 2 * np.pi * np.sqrt(_Ls / _g), color=AZUL, lw=2.2)
    _ax.plot(_L, _T, "o", ms=10, color=VERMELHO, zorder=5)
    _ax.set_xlabel("$L$ (m)"); _ax.set_ylabel("$T$ (s)"); virgula(_ax)
    _fig.tight_layout()
    _out = mo.vstack([mo.as_html(_fig), mo.md(f"$T = 2\\pi\\sqrt{{\\dfrac{{{br(_L)}}}{{{br(_g, 1)}}}}} = {br(_T)}$ s &nbsp;·&nbsp; 10 oscilações levam cerca de **{br(10 * _T, 1)} s** &nbsp;·&nbsp; frequência $f = 1/T = {br(1 / _T)}$ Hz")])
    plt.close(_fig)
    _out
    return


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    ### 2. Os dados da turma: medindo $g$
    Em cada linha, digite o comprimento $L$ (em metros) e os tempos de **10 oscilações** medidos (em segundos), separados por espaço. Use vírgula ou ponto para os decimais. O gráfico de $T^2$ contra $L$ deve ser uma reta pela origem, com inclinação $4\pi^2/g$.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    dados = mo.ui.text_area(value="0,30  11,1  11,0  11,2\n0,50  14,3  14,1  14,2\n0,70  16,8  16,9  16,7\n1,00  20,1  20,0  20,2\n1,20  22,0  22,1  21,9",
                            label="L (m)   t₁₀ (s)   t₁₀ (s)   t₁₀ (s)", rows=7, full_width=True)
    dados
    return (dados,)


@app.cell(hide_code=True)
def _(AZUL, VERMELHO, br, dados, mo, np, plt, virgula):
    _L, _T = [], []
    _erros = []
    for _i, _lin in enumerate(dados.value.strip().splitlines(), 1):
        _nums = [x for x in _lin.replace(";", " ").replace("\t", " ").split() if x]
        try:
            _vals = [float(x.replace(",", ".")) for x in _nums]
        except ValueError:
            _erros.append(_i); continue
        if len(_vals) >= 2:
            _L.append(_vals[0]); _T.append(np.mean(_vals[1:]) / 10)
    if len(_L) < 2:
        _out = mo.callout(mo.md("Digite pelo menos duas linhas de medidas."), kind="warn")
    else:
        _L, _T = np.array(_L), np.array(_T)
        _T2 = _T**2
        _k = float(np.sum(_L * _T2) / np.sum(_L**2))   # reta pela origem: T² = k L
        _gexp = 4 * np.pi**2 / _k
        _desvio = abs(_gexp - 9.8) / 9.8 * 100
        _fig, _ax = plt.subplots(figsize=(8.6, 3.6))
        _ax.plot(_L, _T2, "o", ms=8, color=VERMELHO, zorder=5, label="medidas")
        _xx = np.linspace(0, _L.max() * 1.1, 50)
        _ax.plot(_xx, _k * _xx, color=AZUL, lw=2, label=f"ajuste: $T^2 = {br(_k, 3)}\\,L$")
        _ax.set_xlim(0, None); _ax.set_ylim(0, None)
        _ax.set_xlabel("$L$ (m)"); _ax.set_ylabel("$T^2$ (s²)"); _ax.legend(loc="upper left"); virgula(_ax)
        _fig.tight_layout()
        _tab = "| $L$ (m) | $T$ (s) | $T^2$ (s²) |\n|:-:|:-:|:-:|\n" + "\n".join(f"| {br(a)} | {br(b, 3)} | {br(c, 3)} |" for a, b, c in zip(_L, _T, _T2))
        _aviso = f"  \n⚠ Linha(s) ignorada(s) por não serem números: {', '.join(map(str, _erros))}." if _erros else ""
        _out = mo.vstack([mo.hstack([mo.md(_tab), mo.as_html(_fig)], widths=[0.6, 1.4], align="center", wrap=True), mo.md(
            f"**Inclinação:** $k = {br(_k, 3)}$ s²/m &nbsp;→&nbsp; $g_{{\\text{{exp}}}} = \\dfrac{{4\\pi^2}}{{k}} = {br(_gexp)}$ m/s² &nbsp;·&nbsp; desvio em relação a $9{{,}}8$ m/s²: **{br(_desvio, 1)}%**{_aviso}")])
        plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
