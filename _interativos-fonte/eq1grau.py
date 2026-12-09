import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Equação do 1º grau: a balança · Integra Exatas")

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
    ### Resolvendo $ax + b = c$
    Mude os coeficientes e acompanhe os passos da resolução. No gráfico, a solução é o ponto em que a reta $y = ax + b$ encontra a reta horizontal $y = c$.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    coef_a = mo.ui.slider(-5, 5, step=0.5, value=2, label="$a$", show_value=True)
    coef_b = mo.ui.slider(-10, 10, step=1, value=3, label="$b$", show_value=True)
    coef_c = mo.ui.slider(-15, 15, step=1, value=11, label="$c$", show_value=True)
    mo.hstack([coef_a, coef_b, coef_c], justify="start", gap=2, wrap=True)
    return coef_a, coef_b, coef_c


@app.cell(hide_code=True)
def _(AZUL, OURO, VERMELHO, br, coef_a, coef_b, coef_c, mo, np, plt, virgula):
    _a, _b, _c = coef_a.value, coef_b.value, coef_c.value
    def _n(v):
        s = br(v, 2).rstrip("0").rstrip(",")
        return s.replace("-", "−")
    def _sinal(v): return f"+ {_n(v)}" if v >= 0 else f"− {_n(-v)}"
    _eq = f"{_n(_a)}x {_sinal(_b)} = {_n(_c)}"
    if _a != 0:
        _x = (_c - _b) / _a
        _passos = mo.md(f"""
    | Passo | O que fazemos | Equação |
    |:--|:--|:--|
    | 1 | equação inicial | ${_eq}$ |
    | 2 | tiramos ${_n(_b)}$ dos dois lados | ${_n(_a)}x = {_n(_c)} {_sinal(-_b)} = {_n(_c - _b)}$ |
    | 3 | dividimos os dois lados por ${_n(_a)}$ | $x = \\dfrac{{{_n(_c - _b)}}}{{{_n(_a)}}} = {_n(_x)}$ |

    **Verificação:** ${_n(_a)} \\cdot ({_n(_x)}) {_sinal(_b)} = {_n(_a * _x + _b)}$ ✓
    """)
    else:
        _x = None
        _passos = mo.callout(mo.md(f"Com $a = 0$, a equação vira ${_n(_b)} = {_n(_c)}$, que " +
            ("é **sempre verdadeira**: qualquer $x$ é solução (infinitas soluções)." if _b == _c else "é **falsa**: nenhum $x$ resolve a equação (sem solução).")), kind="info")
    _xs = np.linspace(-12, 12, 200)
    _fig, _ax = plt.subplots(figsize=(8.5, 3.9))
    _ax.plot(_xs, _a * _xs + _b, color=AZUL, lw=2.2, label=f"$y = {_n(_a)}x {_sinal(_b)}$")
    _ax.axhline(_c, color=OURO, lw=2, ls="--", label=f"$y = {_n(_c)}$")
    if _x is not None and -12 <= _x <= 12:
        _ax.plot(_x, _c, "o", ms=10, color=VERMELHO, zorder=5)
        _ax.axvline(_x, color=VERMELHO, lw=1, ls=":")
        _ax.annotate(f"$x = {_n(_x)}$", (_x, _c), (12, 12), textcoords="offset points", color=VERMELHO, fontsize=12)
    _ax.set_xlim(-12, 12); _ax.set_ylim(-25, 25); _ax.axhline(0, color="#5B6B7C", lw=0.8); _ax.axvline(0, color="#5B6B7C", lw=0.8)
    _ax.set_xlabel("$x$"); _ax.set_ylabel("$y$"); _ax.legend(loc="upper left"); virgula(_ax)
    _fig.tight_layout()
    _out = mo.vstack([_passos, mo.as_html(_fig)])
    plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
