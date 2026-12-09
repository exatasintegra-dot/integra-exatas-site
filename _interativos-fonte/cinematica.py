import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Velocidade média e instantânea · Integra Exatas")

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
    ### Da velocidade média à instantânea
    O gráfico mostra a posição $s(t) = s_0 + v_0 t + \tfrac{1}{2} a t^2$. A reta vermelha liga dois instantes (sua inclinação é a **velocidade média**); a reta azul tracejada é a tangente em $t_1$ (sua inclinação é a **velocidade instantânea**). Diminua $\Delta t$ e veja uma se aproximar da outra.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    k_s0 = mo.ui.slider(-10, 10, step=1, value=2, label="$s_0$ (m)", show_value=True)
    k_v0 = mo.ui.slider(-6, 6, step=0.5, value=1, label="$v_0$ (m/s)", show_value=True)
    k_a = mo.ui.slider(-3, 3, step=0.25, value=1, label="$a$ (m/s²)", show_value=True)
    k_t1 = mo.ui.slider(0, 7, step=0.1, value=2, label="$t_1$ (s)", show_value=True)
    k_dt = mo.ui.slider(0.05, 4, step=0.05, value=3, label="$\\Delta t$ (s)", show_value=True)
    mo.vstack([mo.hstack([k_s0, k_v0, k_a], justify="start", gap=2, wrap=True), mo.hstack([k_t1, k_dt], justify="start", gap=2, wrap=True)])
    return k_a, k_dt, k_s0, k_t1, k_v0


@app.cell(hide_code=True)
def _(AZUL, OURO, VERMELHO, br, k_a, k_dt, k_s0, k_t1, k_v0, mo, np, plt, virgula):
    _s0, _v0, _a, _t1, _dt = k_s0.value, k_v0.value, k_a.value, k_t1.value, k_dt.value
    _s = lambda t: _s0 + _v0 * t + 0.5 * _a * t**2
    _t2 = _t1 + _dt
    _vm = (_s(_t2) - _s(_t1)) / _dt
    _vi = _v0 + _a * _t1
    _t = np.linspace(0, 10, 300)
    _fig, (_ax, _ax2) = plt.subplots(1, 2, figsize=(9.6, 3.9), gridspec_kw={"width_ratios": [1.35, 1]})
    _ax.plot(_t, _s(_t), color="#25364B", lw=2.2, label="$s(t)$")
    _tt = np.array([_t1 - 2, _t2 + 2])
    _ax.plot(_tt, _s(_t1) + _vm * (_tt - _t1), color=VERMELHO, lw=1.8, label=f"secante: $v_m = {br(_vm)}$ m/s")
    _ax.plot(_tt, _s(_t1) + _vi * (_tt - _t1), color=AZUL, lw=1.8, ls="--", label=f"tangente: $v({br(_t1, 1)}) = {br(_vi)}$ m/s")
    _ax.plot([_t1, _t2], [_s(_t1), _s(_t2)], "o", color=VERMELHO, ms=7, zorder=5)
    _ax.set_xlim(0, 10); _ax.set_xlabel("$t$ (s)"); _ax.set_ylabel("$s$ (m)"); _ax.legend(fontsize=9, loc="upper left"); virgula(_ax)
    # v(t) e a área = deslocamento
    _ax2.plot(_t, _v0 + _a * _t, color=OURO, lw=2.2, label="$v(t)$")
    _ts = np.linspace(_t1, _t2, 50)
    _ax2.fill_between(_ts, 0, _v0 + _a * _ts, color=VERMELHO, alpha=0.18, label=f"área $= \\Delta s = {br(_s(_t2) - _s(_t1))}$ m")
    _ax2.axhline(0, color="#5B6B7C", lw=0.8)
    _ax2.set_xlim(0, 10); _ax2.set_xlabel("$t$ (s)"); _ax2.set_ylabel("$v$ (m/s)"); _ax2.legend(fontsize=9, loc="upper left"); virgula(_ax2)
    _fig.tight_layout()
    _dif = abs(_vm - _vi)
    _out = mo.vstack([mo.as_html(_fig), mo.md(f"""
    $v_m = \\dfrac{{s(t_2) - s(t_1)}}{{t_2 - t_1}} = \\dfrac{{{br(_s(_t2))} - ({br(_s(_t1))})}}{{{br(_dt)}}} = {br(_vm)}$ m/s &nbsp;&nbsp;·&nbsp;&nbsp; $v(t_1) = v_0 + a\\,t_1 = {br(_vi)}$ m/s  
    Diferença entre as duas: **{br(_dif, 3)} m/s**. No MRUV ela vale exatamente $\\tfrac12 a\\,\\Delta t$, por isso some quando $\\Delta t \\to 0$.
    """)])
    plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
