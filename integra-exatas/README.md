# Integra Exatas — site em Quarto

Site do Integra Exatas: Matemática, Física, Química e Experimentos. Os capítulos de Álgebra são a versão on-line da apostila em LaTeX, com o mesmo texto, a mesma numeração e as mesmas figuras do PDF.

## Para rodar no VS Code

1. Instale o Quarto (<https://quarto.org/docs/get-started/>) e a extensão Quarto do VS Code.
2. Abra esta pasta no VS Code.
3. No terminal integrado:

```bash
quarto preview     # abre o site no navegador e atualiza a cada alteração
quarto render      # gera o site final em _site/
```

As pastas `_site/` e `.quarto/` são geradas automaticamente e podem ser apagadas a qualquer momento. **Não envie essas pastas para o GitHub**: o `.gitignore` já as exclui.

## Publicação no GitHub Pages

O site é publicado sozinho pelo arquivo `.github/workflows/publicar.yml`. A cada alteração enviada para a branch `main`, o GitHub instala o Quarto, roda `quarto render` e publica o resultado. Não é preciso gerar o `_site/` no computador.

- Acompanhe em **Actions**: ✓ verde = publicado; ✗ vermelho = erro (clique para ver a mensagem).
- Configuração única: **Settings → Pages → Source: GitHub Actions**.

## Como adicionar conteúdo

| Quero… | O que fazer |
|---|---|
| Novo capítulo | Copie `_modelos/capitulo-modelo.qmd` para a pasta da área (ex.: `matematica/algebra/cap04-funcoes.qmd`), troque `number-offset`, número e título. Depois inclua-o na barra lateral do `_quarto.yml` e como cartão no `index.qmd` da área. |
| Figuras do capítulo | Coloque os PNG em `figuras/capNN/` dentro da pasta da área. |
| Capítulos em uma área nova (ex.: Física → Mecânica) | Copie `_modelos/_metadata.yml` para a pasta da área (ex.: `fisica/mecanica/_metadata.yml`) — é ele que liga o estilo de apostila e a numeração. |
| PDF para download | Coloque o PDF na pasta da área e liste-o em `resources:` no início do `_quarto.yml`. |
| Novo item no menu de cima | Edite `navbar:` no `_quarto.yml`. |
| Mudar cores e visual | `custom.scss` (site) e `estilo/apostila.scss` (capítulos). |

Arquivos e pastas que começam com `_` (como `_modelos/`) não são publicados.

## Organização

- `_quarto.yml`: navegação, barra lateral e tema.
- `custom.scss`: identidade visual azul e vermelha do site.
- `estilo/apostila.scss` e `estilo/fontes.css`: estética das apostilas (abertura de capítulo, capitular, divisores temáticos, caixas de equação com nível, exemplos e listas romanas). Vale só nas páginas com `body-classes: apostila`.
- `matematica/algebra/`: capítulos da apostila de Álgebra, figuras (`figuras/capNN/`) e o PDF para download.
- `matematica/algebra/_metadata.yml`: configurações comuns a todos os capítulos (numeração, estilo).

## Sintaxe dos capítulos

Cada capítulo começa assim — o `number-offset` é o número do capítulo, e faz seções, exemplos, equações e figuras saírem como 1.1, 1.2...:

```markdown
---
title: "Conjuntos Numéricos"
number-offset: [1]
---
```

| Elemento | No `.qmd` |
|---|---|
| Abertura com capitular | `::: abertura` ... `:::` |
| Divisor temático | `::: tema` / título / `:::` |
| Equação numerada | `::: {.eq .nivel-1 rotulo="Definição"}`, depois `$$ ... $$ {#eq-nome}` e `:::` |
| Exemplo | `::: {#exm-nome .nivel-2}` ... `:::` |
| Lista romana | `::: letlist` com lista numerada `1.`, `2.` ... e `:::` |
| Figura | `![Legenda](figuras/cap01/nome.png){#fig-nome width="70%" fig-alt="Descrição."}` |

Para citar no mesmo capítulo: `@eq-nome`, `@exm-nome`, `@fig-nome`. Para citar algo de **outro** capítulo, use um link comum: `[Equação 2.4](cap02-equacoes-primeiro-grau.qmd#eq-produtos-notaveis)`.

Cuidados: não deixe espaço logo depois do `$` de abertura; use `{,}` para a vírgula decimal (`$9{,}8$`); deixe uma linha em branco antes e depois de cada bloco `:::`.

## Figuras

As figuras são desenhadas em TikZ no projeto LaTeX (`Capítulo N/Figuras Cap 0N/cap0N/`). O PNG do site é a mesma figura compilada isoladamente, a 230 dpi, com o mesmo nome. Ao alterar uma figura no LaTeX, gere de novo o PNG em `matematica/algebra/figuras/cap0N/`.
