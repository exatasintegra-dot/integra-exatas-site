import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Equação do 2º grau: a parábola · Integra Exatas")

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
    ### A parábola $y = ax^2 + bx + c$
    Mova os coeficientes e observe o discriminante $\Delta = b^2 - 4ac$, as raízes, o vértice e as relações de Girard.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    p_a = mo.ui.slider(-3, 3, step=0.25, value=1, label="$a$", show_value=True)
    p_b = mo.ui.slider(-8, 8, step=0.5, value=-2, label="$b$", show_value=True)
    p_c = mo.ui.slider(-8, 8, step=0.5, value=-3, label="$c$", show_value=True)
    mo.hstack([p_a, p_b, p_c], justify="start", gap=2, wrap=True)
    return p_a, p_b, p_c


@app.cell(hide_code=True)
def _(AZUL, OURO, ROXO, VERDE, VERMELHO, br, mo, np, p_a, p_b, p_c, plt, virgula):
    _a, _b, _c = p_a.value, p_b.value, p_c.value
    def _n(v, k=2):
        s = br(v, k)
        if "," in s: s = s.rstrip("0").rstrip(",")
        return s.replace("-", "−")
    if _a == 0:
        _out = mo.callout(mo.md("Com $a = 0$ a equação deixa de ser do 2º grau: o gráfico vira uma reta. Escolha $a \\neq 0$."), kind="warn")
    else:
        _D = _b**2 - 4 * _a * _c
        _xv, _yv = -_b / (2 * _a), -_D / (4 * _a)
        _xs = np.linspace(_xv - 6, _xv + 6, 400)
        _fig, _ax = plt.subplots(figsize=(8.5, 4.2))
        _ax.plot(_xs, _a * _xs**2 + _b * _xs + _c, color=AZUL, lw=2.3)
        _ax.axvline(_xv, color=ROXO, lw=1, ls="--", label="eixo de simetria")
        _ax.plot(_xv, _yv, "s", ms=9, color=OURO, zorder=5, label=f"vértice $({_n(_xv)};\\,{_n(_yv)})$")
        if _D > 0:
            _r1, _r2 = sorted([(-_b - np.sqrt(_D)) / (2 * _a), (-_b + np.sqrt(_D)) / (2 * _a)])
            _ax.plot([_r1, _r2], [0, 0], "o", ms=10, color=VERMELHO, zorder=5, label=f"raízes ${_n(_r1)}$ e ${_n(_r2)}$")
            _raizes = f"Duas raízes reais distintas: $x_1 = {_n(_r1)}$ e $x_2 = {_n(_r2)}$."
            _girard = f"Soma $x_1 + x_2 = -\\dfrac{{b}}{{a}} = {_n(-_b / _a)}$ &nbsp;·&nbsp; Produto $x_1 x_2 = \\dfrac{{c}}{{a}} = {_n(_c / _a)}$"
        elif _D == 0:
            _ax.plot([_xv], [0], "o", ms=10, color=VERMELHO, zorder=5, label=f"raiz dupla ${_n(_xv)}$")
            _raizes = f"Uma raiz real dupla: $x_1 = x_2 = {_n(_xv)}$ (a parábola só toca o eixo $x$)."
            _girard = f"Soma $= {_n(-_b / _a)}$ &nbsp;·&nbsp; Produto $= {_n(_c / _a)}$"
        else:
            _raizes = "Nenhuma raiz real: a parábola não corta o eixo $x$."
            _girard = "As relações de Girard continuam valendo para as raízes complexas, que não aparecem no gráfico."
        _ax.axhline(0, color="#5B6B7C", lw=0.9); _ax.axvline(0, color="#5B6B7C", lw=0.6)
        _ylo, _yhi = min(_yv, 0) - 4, max(_yv, 0) + 4
        _ax.set_ylim(min(_ylo, -10), max(_yhi, 10)); _ax.set_xlim(_xs[0], _xs[-1])
        _ax.set_xlabel("$x$"); _ax.set_ylabel("$y$"); _ax.legend(loc="best", fontsize=9.5); virgula(_ax)
        _fig.tight_layout()
        _tipo = "mínimo" if _a > 0 else "máximo"
        _sinal = "> 0" if _D > 0 else ("= 0" if _D == 0 else "< 0")
        _out = mo.vstack([mo.as_html(_fig), mo.md(f"""
    $\\Delta = b^2 - 4ac = ({_n(_b)})^2 - 4\\cdot({_n(_a)})\\cdot({_n(_c)}) = {_n(_D)}\;\;({_sinal})$  
    {_raizes}  
    {_girard}  
    Como $a {'>' if _a > 0 else '<'} 0$, a concavidade é voltada para {'cima' if _a > 0 else 'baixo'} e o vértice é ponto de **{_tipo}**: $y_v = -\\dfrac{{\\Delta}}{{4a}} = {_n(_yv)}$.
    """)])
        plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
