import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Garrafa e balão: lei de Charles e Gay-Lussac · Integra Exatas")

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
    ### 1. Previsão: quanto o ar dilata?
    A pressão constante, $\dfrac{V_1}{T_1} = \dfrac{V_2}{T_2}$, com as temperaturas **em kelvin** ($T = \theta + 273$). O aumento de volume do ar da garrafa é o que enche o balão.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    g_V1 = mo.ui.slider(0.5, 3.0, step=0.1, value=2.0, label="volume da garrafa $V_1$ (L)", show_value=True)
    g_t1 = mo.ui.slider(10, 35, step=1, value=25, label="temperatura ambiente $\\theta_1$ (°C)", show_value=True)
    g_t2 = mo.ui.slider(-10, 90, step=1, value=70, label="temperatura do banho $\\theta_2$ (°C)", show_value=True)
    mo.vstack([g_V1, mo.hstack([g_t1, g_t2], justify="start", gap=2, wrap=True)])
    return g_V1, g_t1, g_t2


@app.cell(hide_code=True)
def _(AZUL, CINZA, VERMELHO, br, g_V1, g_t1, g_t2, mo, np, plt, virgula):
    _V1, _T1, _T2 = g_V1.value, g_t1.value + 273, g_t2.value + 273
    _V2 = _V1 * _T2 / _T1
    _dV = _V2 - _V1
    _th = np.linspace(-273, 100, 200)
    _fig, _ax = plt.subplots(figsize=(8.6, 3.6))
    _ax.plot(_th, _V1 * (_th + 273) / _T1, color=CINZA, lw=1.4, ls="--", label="prolongamento da reta")
    _thm = np.linspace(-10, 100, 50)
    _ax.plot(_thm, _V1 * (_thm + 273) / _T1, color=AZUL, lw=2.4, label="$V \\propto T$")
    _ax.plot(g_t1.value, _V1, "o", ms=9, color=AZUL, zorder=5)
    _ax.plot(g_t2.value, _V2, "o", ms=10, color=VERMELHO, zorder=5)
    _ax.annotate(f"$V_2 = {br(_V2, 3)}$ L", (g_t2.value, _V2), (-10, 12), textcoords="offset points", ha="right", color=VERMELHO)
    _ax.plot(-273, 0, "ko", ms=6); _ax.annotate("$-273$ °C", (-273, 0), (6, 8), textcoords="offset points")
    _ax.set_xlim(-290, 110); _ax.set_ylim(0, None)
    _ax.set_xlabel("$\\theta$ (°C)"); _ax.set_ylabel("$V$ (L)"); _ax.legend(loc="upper left", fontsize=9.5); virgula(_ax)
    _fig.tight_layout()
    if _dV >= 0:
        _r = (3 * _dV * 1000 / (4 * np.pi)) ** (1 / 3)
        _balao = f"Esse ar a mais vai para o balão: cerca de **{br(_dV * 1000, 0)} cm³**, o que corresponde a uma esfera de raio ≈ {br(_r, 1)} cm (circunferência ≈ {br(2 * np.pi * _r, 0)} cm)."
    else:
        _balao = f"O ar **contrai** {br(-_dV * 1000, 0)} cm³: o balão é puxado para dentro da garrafa."
    _out = mo.vstack([mo.as_html(_fig), mo.md(f"""
    $T_1 = {g_t1.value} + 273 = {_T1}$ K &nbsp;·&nbsp; $T_2 = {g_t2.value} + 273 = {_T2}$ K  
    $V_2 = V_1\\,\\dfrac{{T_2}}{{T_1}} = {br(_V1, 1)} \\cdot \\dfrac{{{_T2}}}{{{_T1}}} = {br(_V2, 3)}$ L &nbsp;·&nbsp; $\\Delta V = {br(_dV, 3)}$ L  
    {_balao}
    """)])
    plt.close(_fig)
    _out
    return


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    ### 2. Os dados da turma: estimando o zero absoluto
    Em cada linha, digite a temperatura $\theta$ (°C) e o volume medido $V$ (L ou cm³, sempre na mesma unidade). A reta ajustada é prolongada até $V = 0$: onde ela corta o eixo é a estimativa da turma para o zero absoluto.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    dados_gas = mo.ui.text_area(value="5   1,86\n25  2,00\n45  2,13\n70  2,31", label="θ (°C)   V", rows=6, full_width=True)
    dados_gas
    return (dados_gas,)


@app.cell(hide_code=True)
def _(AZUL, CINZA, VERMELHO, br, dados_gas, mo, np, plt, virgula):
    _th, _V = [], []
    for _lin in dados_gas.value.strip().splitlines():
        _p = _lin.replace(";", " ").split()
        try:
            if len(_p) >= 2: _th.append(float(_p[0].replace(",", "."))); _V.append(float(_p[1].replace(",", ".")))
        except ValueError:
            pass
    if len(_th) < 2:
        _out = mo.callout(mo.md("Digite pelo menos duas medidas."), kind="warn")
    else:
        _th, _V = np.array(_th), np.array(_V)
        _m, _b = np.polyfit(_th, _V, 1)
        _zero = -_b / _m if _m != 0 else float("nan")
        _fig, _ax = plt.subplots(figsize=(8.6, 3.4))
        _xx = np.linspace(min(_zero, -300) if np.isfinite(_zero) else -300, _th.max() + 10, 100)
        _ax.plot(_xx, _m * _xx + _b, color=CINZA, ls="--", lw=1.4)
        _ax.plot(_th, _V, "o", ms=8, color=VERMELHO, zorder=5, label="medidas")
        if np.isfinite(_zero):
            _ax.plot(_zero, 0, "o", ms=8, color=AZUL, zorder=5)
            _ax.annotate(f"{br(_zero, 0)} °C", (_zero, 0), (6, 10), textcoords="offset points", color=AZUL)
        _ax.axhline(0, color="#5B6B7C", lw=0.8); _ax.set_ylim(min(0, _V.min()) - 0.05 * _V.max(), _V.max() * 1.15)
        _ax.set_xlabel("$\\theta$ (°C)"); _ax.set_ylabel("$V$"); virgula(_ax)
        _fig.tight_layout()
        _out = mo.vstack([mo.as_html(_fig), mo.md(f"Reta ajustada: $V = {br(_m, 5)}\\,\\theta + {br(_b, 3)}$ &nbsp;→&nbsp; $V = 0$ em **$\\theta \\approx {br(_zero, 0)}$ °C** (valor aceito: $-273$ °C).")])
        plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
