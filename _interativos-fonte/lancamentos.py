import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Lançamento oblíquo · Integra Exatas")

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
    ### Simulador de lançamentos
    Escolha a velocidade inicial $v_0$, o ângulo $\theta$, a altura de partida e o lugar do lançamento. A curva tracejada mostra o lançamento com o ângulo complementar $90^\circ - \theta$: do chão, ele tem o **mesmo alcance**.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    l_v0 = mo.ui.slider(1, 40, step=1, value=20, label="$v_0$ (m/s)", show_value=True)
    l_th = mo.ui.slider(0, 90, step=1, value=35, label="$\\theta$ (°)", show_value=True)
    l_h0 = mo.ui.slider(0, 40, step=1, value=0, label="altura inicial $h_0$ (m)", show_value=True)
    l_g = mo.ui.dropdown({"Terra (9,8 m/s²)": 9.8, "Lua (1,6 m/s²)": 1.6, "Marte (3,7 m/s²)": 3.7, "Júpiter (24,8 m/s²)": 24.8}, value="Terra (9,8 m/s²)", label="Onde")
    mo.vstack([mo.hstack([l_v0, l_th], justify="start", gap=2, wrap=True), mo.hstack([l_h0, l_g], justify="start", gap=2, wrap=True)])
    return l_g, l_h0, l_th, l_v0


@app.cell(hide_code=True)
def _(AZUL, CINZA, OURO, VERMELHO, br, l_g, l_h0, l_th, l_v0, mo, np, plt, virgula):
    _g, _v0, _h0 = l_g.value, l_v0.value, l_h0.value
    def _traj(th):
        r = np.radians(th); vx, vy = _v0 * np.cos(r), _v0 * np.sin(r)
        T = (vy + np.sqrt(vy**2 + 2 * _g * _h0)) / _g
        t = np.linspace(0, T, 300)
        return vx * t, _h0 + vy * t - 0.5 * _g * t**2, T, vx, vy
    _x, _y, _T, _vx, _vy = _traj(l_th.value)
    _xc, _yc, _, _, _ = _traj(90 - l_th.value)
    _ts = _vy / _g
    _hmax = _h0 + _vy**2 / (2 * _g)
    _A = _vx * _T
    _fig, _ax = plt.subplots(figsize=(9.4, 4.1))
    _ax.plot(_xc, _yc, color=CINZA, lw=1.4, ls="--", label=f"ângulo complementar ({90 - l_th.value}°)")
    _ax.plot(_x, _y, color=AZUL, lw=2.5, label=f"$\\theta = {l_th.value}^\\circ$")
    _ax.plot(_vx * _ts, _hmax, "o", color=OURO, ms=8, zorder=5)
    _ax.annotate(f"$H = {br(_hmax, 1)}$ m", (_vx * _ts, _hmax), (6, 8), textcoords="offset points", color=OURO, fontsize=11)
    _ax.plot(_A, 0, "o", color=VERMELHO, ms=8, zorder=5)
    _ax.annotate(f"$A = {br(_A, 1)}$ m", (_A, 0), (-10, 10), textcoords="offset points", ha="right", color=VERMELHO, fontsize=11)
    if _h0 > 0:
        _ax.plot([0, 0], [0, _h0], color="#5B6B7C", lw=4, alpha=0.5)
    _ax.axhline(0, color="#5B6B7C", lw=1.2)
    _top = max(_hmax, np.max(_yc), 1) * 1.18
    _ax.set_ylim(0, _top); _ax.set_xlim(0, max(_A, np.max(_xc), 1) * 1.08)
    _ax.set_xlabel("$x$ (m)"); _ax.set_ylabel("$y$ (m)"); _ax.legend(loc="upper right", fontsize=9.5); virgula(_ax)
    _fig.tight_layout()
    _extra = ""
    if _h0 == 0:
        _extra = f"Do chão, $A = \\dfrac{{v_0^2\\,\\mathrm{{sen}}\\,2\\theta}}{{g}} = {br(_A, 2)}$ m. O alcance máximo, ${br(_v0**2 / _g, 1)}$ m, acontece em $\\theta = 45^\\circ$."
    _out = mo.vstack([mo.as_html(_fig), mo.md(f"""
    $v_{{0x}} = v_0\\cos\\theta = {br(_vx)}$ m/s &nbsp;·&nbsp; $v_{{0y}} = v_0\\,\\mathrm{{sen}}\\,\\theta = {br(_vy)}$ m/s  
    Tempo de subida $t_s = v_{{0y}}/g = {br(_ts)}$ s &nbsp;·&nbsp; altura máxima $H = {br(_hmax)}$ m &nbsp;·&nbsp; tempo de voo $= {br(_T)}$ s &nbsp;·&nbsp; alcance $A = {br(_A)}$ m  
    {_extra}
    """)])
    plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
