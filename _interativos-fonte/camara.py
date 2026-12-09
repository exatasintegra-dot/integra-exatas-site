import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium", app_title="Câmara escura: semelhança de triângulos · Integra Exatas")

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
    ### Câmara escura de orifício
    Os raios que passam pelo furo formam dois triângulos semelhantes: $\dfrac{i}{o} = \dfrac{p'}{p}$. Use a primeira aba para **prever** o tamanho da imagem e a segunda para **medir** um objeto distante, como um prédio ou uma árvore.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    c_o = mo.ui.slider(0.1, 30, step=0.1, value=1.7, label="altura do objeto $o$ (m)", show_value=True)
    c_p = mo.ui.slider(0.5, 100, step=0.5, value=5, label="distância objeto–furo $p$ (m)", show_value=True)
    c_pp = mo.ui.slider(10, 60, step=1, value=30, label="profundidade da caixa $p'$ (cm)", show_value=True)
    c_d = mo.ui.slider(0.5, 5, step=0.5, value=1, label="diâmetro do furo $d$ (mm)", show_value=True)
    c_i = mo.ui.number(start=0.1, stop=50, step=0.1, value=2.4, label="imagem medida na tela $i$ (cm)")
    c_p2 = mo.ui.number(start=1, stop=500, step=1, value=40, label="distância até o objeto $p$ (m)")
    c_pp2 = mo.ui.number(start=5, stop=100, step=1, value=30, label="profundidade da caixa $p'$ (cm)")
    return c_d, c_i, c_o, c_p, c_p2, c_pp, c_pp2


@app.cell(hide_code=True)
def _(AZUL, OURO, VERMELHO, br, c_d, c_i, c_o, c_p, c_p2, c_pp, c_pp2, mo, plt):
    # --- aba 1: previsão
    _o, _p, _pp = c_o.value, c_p.value, c_pp.value / 100
    _i = _o * _pp / _p
    _D = c_d.value * (_p + _pp) / _p
    _fig, _ax = plt.subplots(figsize=(8.6, 3.2))
    _xo, _xs, _ho = -1.0, 0.55, 0.8          # desenho fora de escala
    _hi = _ho * (_xs / -_xo)
    _ax.fill([_xo, 0, _xo], [_ho, 0, -_ho], color=AZUL, alpha=0.08)
    _ax.fill([0, _xs, _xs], [0, -_hi, _hi], color=VERMELHO, alpha=0.10)
    _ax.annotate("", (_xo, _ho), (_xo, -_ho), arrowprops=dict(arrowstyle="-|>", color=OURO, lw=3))
    _ax.annotate("", (_xs, -_hi), (_xs, _hi), arrowprops=dict(arrowstyle="-|>", color=OURO, lw=3))
    _ax.plot([_xo, _xs], [_ho, -_hi], color=VERMELHO, lw=1.2); _ax.plot([_xo, _xs], [-_ho, _hi], color=AZUL, lw=1.2)
    _ax.plot([0, 0], [0.08, 1.05], color="#25364B", lw=3); _ax.plot([0, 0], [-0.08, -1.05], color="#25364B", lw=3)
    _ax.plot([_xs, _xs], [-1.05, 1.05], color="#25364B", lw=1, ls="--")
    _ax.text(_xo - 0.06, 0, f"o = {br(_o, 1)} m", ha="right", va="center", fontsize=10.5)
    _ax.text(_xs + 0.06, 0, f"i = {br(_i * 100, 2)} cm", ha="left", va="center", fontsize=10.5, color=VERMELHO)
    _ax.text(_xo / 2, -1.2, f"p = {br(_p, 1)} m", ha="center", fontsize=10.5); _ax.text(_xs / 2, -1.2, f"p' = {c_pp.value} cm", ha="center", fontsize=10.5)
    _ax.text(0, 1.12, "furo", ha="center", fontsize=9.5); _ax.text(_xs, 1.12, "tela", ha="center", fontsize=9.5)
    _ax.text(-0.25, -1.45, "(desenho fora de escala)", fontsize=8.5, color="#8A96A3")
    _ax.set_xlim(-1.75, 1.1); _ax.set_ylim(-1.55, 1.25); _ax.axis("off")
    _fig.tight_layout()
    _aba1 = mo.vstack([mo.hstack([c_o, c_p], justify="start", gap=2, wrap=True), mo.hstack([c_pp, c_d], justify="start", gap=2, wrap=True), mo.as_html(_fig), mo.md(f"""
    $i = o\\,\\dfrac{{p'}}{{p}} = {br(_o, 1)} \\cdot \\dfrac{{{br(_pp, 2)}}}{{{br(_p, 1)}}} = {br(_i, 4)}$ m $= {br(_i * 100, 2)}$ cm (imagem **invertida**).  
    Cada ponto do objeto vira uma mancha de diâmetro $D = d\\,\\dfrac{{p + p'}}{{p}} \\approx {br(_D, 2)}$ mm: furo maior, imagem mais clara porém mais **borrada**.
    """)])
    plt.close(_fig)
    # --- aba 2: medir
    _o2 = c_i.value / 100 * c_p2.value / (c_pp2.value / 100)
    _aba2 = mo.vstack([mo.md("Aponte a câmara para o objeto, meça a imagem na tela e a distância até ele (passos, trena ou mapa)."),
                       mo.hstack([c_i, c_p2, c_pp2], justify="start", gap=2, wrap=True),
                       mo.md(f"$o = i\\,\\dfrac{{p}}{{p'}} = {br(c_i.value / 100, 3)} \\cdot \\dfrac{{{br(c_p2.value, 0)}}}{{{br(c_pp2.value / 100, 2)}}} = $ **{br(_o2, 1)} m** de altura.")])
    mo.ui.tabs({"Prever a imagem": _aba1, "Medir um objeto distante": _aba2})
    return


if __name__ == "__main__":
    app.run()
