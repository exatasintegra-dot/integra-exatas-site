import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Eletroímã: campo e número de voltas · Integra Exatas")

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
    ### 1. Previsão: o campo de uma bobina
    No interior de um solenoide longo, $B = \mu_0\,\dfrac{N}{\ell}\,i$, com $\mu_0 = 4\pi\times10^{-7}$ T·m/A. Dobrando o número de voltas $N$ (ou a corrente $i$), o campo dobra.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    e_N = mo.ui.slider(5, 100, step=5, value=20, label="número de voltas $N$", show_value=True)
    e_i = mo.ui.slider(0.1, 2.0, step=0.1, value=0.5, label="corrente $i$ (A)", show_value=True)
    e_l = mo.ui.slider(1, 10, step=0.5, value=4, label="comprimento da bobina $\\ell$ (cm)", show_value=True)
    mo.hstack([e_N, e_i, e_l], justify="start", gap=2, wrap=True)
    return e_N, e_i, e_l


@app.cell(hide_code=True)
def _(AZUL, VERMELHO, br, e_N, e_i, e_l, mo, np, plt, virgula):
    _mu0 = 4 * np.pi * 1e-7
    _l = e_l.value / 100
    _B = _mu0 * e_N.value / _l * e_i.value
    _Ns = np.arange(0, 105, 5)
    _fig, _ax = plt.subplots(figsize=(8.6, 3.4))
    _ax.plot(_Ns, _mu0 * _Ns / _l * e_i.value * 1e3, color=AZUL, lw=2.2)
    _ax.plot(e_N.value, _B * 1e3, "o", ms=10, color=VERMELHO, zorder=5)
    _ax.set_xlabel("$N$ (voltas)"); _ax.set_ylabel("$B$ (mT)"); _ax.set_xlim(0, 100); _ax.set_ylim(0, None); virgula(_ax)
    _fig.tight_layout()
    _out = mo.vstack([mo.as_html(_fig), mo.md(f"""
    $B = 4\\pi\\times10^{{-7}}\\cdot\\dfrac{{{e_N.value}}}{{{br(_l, 3)}}}\\cdot{br(e_i.value, 1)} = {br(_B * 1e3, 3)}$ mT $= {br(_B * 1e6, 0)}\\ \\mu$T (sem o prego).  
    O núcleo de ferro (o prego) concentra as linhas de campo e aumenta muito esse valor, mas a **proporcionalidade com $N$ continua**: $\\dfrac{{B_N}}{{B_{{20}}}} = \\dfrac{{N}}{{20}}$.
    """)])
    plt.close(_fig)
    _out
    return


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    ### 2. Os dados da turma: o campo cresce com $N$?
    Em cada linha, digite o número de voltas $N$ e a leitura do magnetômetro do celular **já descontado o campo de fundo** (em µT), com a distância fixa. Se $B \propto N$, os pontos caem numa reta pela origem.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    dados_ima = mo.ui.text_area(value="10  62\n20  118\n30  185\n40  240", label="N   B (µT)", rows=6, full_width=True)
    dados_ima
    return (dados_ima,)


@app.cell(hide_code=True)
def _(AZUL, VERMELHO, br, dados_ima, mo, np, plt, virgula):
    _N, _B = [], []
    for _lin in dados_ima.value.strip().splitlines():
        _p = _lin.replace(";", " ").split()
        try:
            if len(_p) >= 2: _N.append(float(_p[0].replace(",", "."))); _B.append(float(_p[1].replace(",", ".")))
        except ValueError:
            pass
    if len(_N) < 2:
        _out = mo.callout(mo.md("Digite pelo menos duas medidas."), kind="warn")
    else:
        _N, _B = np.array(_N), np.array(_B)
        _k = float(np.sum(_N * _B) / np.sum(_N**2))
        _res = _B - _k * _N
        _r2 = 1 - np.sum(_res**2) / np.sum((_B - _B.mean())**2) if len(_B) > 2 else 1.0
        _fig, _ax = plt.subplots(figsize=(8.6, 3.4))
        _xx = np.linspace(0, _N.max() * 1.1, 50)
        _ax.plot(_xx, _k * _xx, color=AZUL, lw=2, label=f"$B = {br(_k, 2)}\\,N$")
        _ax.plot(_N, _B, "o", ms=8, color=VERMELHO, zorder=5, label="medidas")
        _ax.set_xlim(0, None); _ax.set_ylim(0, None); _ax.set_xlabel("$N$"); _ax.set_ylabel("$B$ (µT)"); _ax.legend(loc="upper left"); virgula(_ax)
        _fig.tight_layout()
        _prev = ""
        if 20 in _N:
            _b20 = _B[list(_N).index(20)]
            _prev = "  \n**Previsão pela razão $N/20$:** " + " · ".join(f"N = {int(n)}: previsto {br(_b20 * n / 20, 0)} µT, medido {br(b, 0)} µT" for n, b in zip(_N, _B) if n != 20)
        _out = mo.vstack([mo.as_html(_fig), mo.md(f"Inclinação: **{br(_k, 2)} µT por volta** &nbsp;·&nbsp; qualidade do ajuste pela origem $R^2 = {br(_r2, 3)}$ (quanto mais perto de 1, mais proporcional).{_prev}")])
        plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
