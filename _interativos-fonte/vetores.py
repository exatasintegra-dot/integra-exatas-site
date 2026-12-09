import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Soma de vetores · Integra Exatas")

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
    ### Somando dois vetores
    Escolha o módulo e o ângulo (medido a partir do eixo $x$) de cada vetor. Veja a resultante pela regra do polígono ou do paralelogramo, suas componentes e os produtos escalar e vetorial.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    m_a = mo.ui.slider(0, 10, step=0.5, value=4, label="$|\\vec a|$", show_value=True)
    g_a = mo.ui.slider(0, 360, step=5, value=0, label="ângulo de $\\vec a$ (°)", show_value=True)
    m_b = mo.ui.slider(0, 10, step=0.5, value=3, label="$|\\vec b|$", show_value=True)
    g_b = mo.ui.slider(0, 360, step=5, value=90, label="ângulo de $\\vec b$ (°)", show_value=True)
    regra = mo.ui.radio(["polígono", "paralelogramo"], value="polígono", label="Regra", inline=True)
    comp = mo.ui.switch(value=True, label="mostrar componentes de $\\vec R$")
    mo.vstack([mo.hstack([m_a, g_a], justify="start", gap=2, wrap=True), mo.hstack([m_b, g_b], justify="start", gap=2, wrap=True), mo.hstack([regra, comp], justify="start", gap=3, wrap=True)])
    return comp, g_a, g_b, m_a, m_b, regra


@app.cell(hide_code=True)
def _(AZUL, CINZA, VERMELHO, br, comp, g_a, g_b, m_a, m_b, mo, np, plt, regra, virgula):
    _ra, _rb = np.radians(g_a.value), np.radians(g_b.value)
    _A = np.array([m_a.value * np.cos(_ra), m_a.value * np.sin(_ra)])
    _B = np.array([m_b.value * np.cos(_rb), m_b.value * np.sin(_rb)])
    _R = _A + _B
    _mR = float(np.hypot(*_R))
    _thR = float(np.degrees(np.arctan2(_R[1], _R[0])) % 360) if _mR > 1e-9 else 0.0
    _alfa = (g_b.value - g_a.value) % 360
    _dot = float(_A @ _B)
    _cross = float(_A[0] * _B[1] - _A[1] * _B[0])
    _fig, _ax = plt.subplots(figsize=(6.4, 5.4))
    _kw = dict(angles="xy", scale_units="xy", scale=1, width=0.012, headwidth=4.2, headlength=5.5)
    _ax.quiver(0, 0, *_A, color=AZUL, **_kw, zorder=4)
    if regra.value == "polígono":
        _ax.quiver(*_A, *_B, color=VERMELHO, **_kw, zorder=4)
        _ax.text(*(_A + _B / 2), "  $\\vec b$", color=VERMELHO, fontsize=13)
    else:
        _ax.quiver(0, 0, *_B, color=VERMELHO, **_kw, zorder=4)
        _ax.plot([_A[0], _R[0]], [_A[1], _R[1]], ls="--", color=CINZA, lw=1)
        _ax.plot([_B[0], _R[0]], [_B[1], _R[1]], ls="--", color=CINZA, lw=1)
        _ax.text(*(_B / 2), "  $\\vec b$", color=VERMELHO, fontsize=13)
    _ax.text(*(_A / 2), "  $\\vec a$", color=AZUL, fontsize=13)
    if _mR > 1e-9:
        _ax.quiver(0, 0, *_R, color="#1E1E1E", **_kw, zorder=5)
        _ax.text(*(_R * 0.55), "  $\\vec R$", fontsize=13, weight="bold")
        if comp.value:
            _ax.plot([_R[0], _R[0]], [0, _R[1]], ls=":", color="#1E1E1E", lw=1.3)
            _ax.plot([0, _R[0]], [_R[1], _R[1]], ls=":", color="#1E1E1E", lw=1.3)
            _ax.plot([0, _R[0]], [0, 0], color="#1E1E1E", lw=3, alpha=0.35)
            _ax.plot([0, 0], [0, _R[1]], color="#1E1E1E", lw=3, alpha=0.35)
    _lim = max(4, m_a.value + m_b.value) * 1.1
    _ax.set_xlim(-_lim, _lim); _ax.set_ylim(-_lim, _lim); _ax.set_aspect("equal")
    _ax.axhline(0, color="#5B6B7C", lw=0.9); _ax.axvline(0, color="#5B6B7C", lw=0.9)
    _ax.set_xlabel("$x$"); _ax.set_ylabel("$y$"); virgula(_ax)
    _fig.tight_layout()
    def _v(u): return f"({br(u[0])};\;{br(u[1])})"
    _texto = mo.md(f"""
    | | componentes | módulo |
    |:--|:--|:--|
    | $\\vec a$ | ${_v(_A)}$ | ${br(m_a.value)}$ |
    | $\\vec b$ | ${_v(_B)}$ | ${br(m_b.value)}$ |
    | $\\vec R = \\vec a + \\vec b$ | ${_v(_R)}$ | ${br(_mR)}$ |

    **Lei dos cossenos:** $|\\vec R|^2 = a^2 + b^2 + 2ab\\cos\\alpha$, com $\\alpha = {_alfa:g}^\\circ$ entre os vetores: $\\sqrt{{{br(m_a.value**2 + m_b.value**2 + 2*m_a.value*m_b.value*np.cos(np.radians(_alfa)))}}} = {br(_mR)}$ ✓  
    **Direção de $\\vec R$:** ${br(_thR, 1)}^\\circ$ com o eixo $x$.  
    **Produto escalar:** $\\vec a \\cdot \\vec b = a_x b_x + a_y b_y = {br(_dot)}$ {'(vetores perpendiculares!)' if abs(_dot) < 1e-9 and m_a.value*m_b.value > 0 else ''}  
    **Produto vetorial:** $\\vec a \\times \\vec b = ({br(_cross)})\\,\\hat k$ &nbsp;·&nbsp; módulo $= ab\\,|\\mathrm{{sen}}\\,\\alpha| = {br(abs(_cross))}$ (área do paralelogramo)
    """)
    _out = mo.hstack([mo.as_html(_fig), _texto], widths=[1.05, 1], align="center", wrap=True)
    plt.close(_fig)
    _out
    return


if __name__ == "__main__":
    app.run()
