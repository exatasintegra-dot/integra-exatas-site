# Simulações interativas (marimo)

Cada arquivo `.py` desta pasta é um caderno [marimo](https://marimo.io). Os arquivos que o site usa
ficam em `../interativos/*.html` e foram gerados a partir destes.

Esta pasta começa com `_`, então o Quarto a ignora: ela serve só para guardar os originais.

## Editar uma simulação

```bash
pip install "marimo==0.26.1" numpy matplotlib
marimo edit pendulo.py          # abre o editor no navegador
```

## Gerar de novo o HTML usado no site

```bash
marimo export html-wasm pendulo.py -o ../interativos/pendulo.html --mode run --single-file -f
```

O HTML roda Python no próprio navegador (Pyodide), sem servidor. Use só bibliotecas que o Pyodide
já tem (numpy e matplotlib, por exemplo).

| Arquivo | Página do site |
|:--|:--|
| conjuntos.py | Matemática · Cap. 1 · Conjuntos numéricos |
| eq1grau.py | Matemática · Cap. 2 · Equações do 1º grau |
| eq2grau.py | Matemática · Cap. 3 · Equações do 2º grau |
| cinematica.py | Física · Cap. 1 · Cinemática |
| vetores.py | Física · Cap. 2 · Vetores |
| lancamentos.py | Física · Cap. 3 · Lançamentos |
| pendulo.py | Experimentos · Pêndulo |
| gas.py | Experimentos · Garrafa e balão |
| eletroima.py | Experimentos · Eletroímã |
| camara.py | Experimentos · Câmara escura |
