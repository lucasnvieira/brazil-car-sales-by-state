# Carros mais vendidos por estado

Qual carro lidera em cada estado do Brasil, mês a mês, e por que Belo Horizonte e Curitiba emplacam muito mais carros do que o tamanho delas sugere?

- **Relatório:** https://lucasnvieira.github.io/brazil-car-sales-by-state/ (em inglês: [/en/](https://lucasnvieira.github.io/brazil-car-sales-by-state/en/))
- **Painel no Tableau Public:** https://public.tableau.com/app/profile/lucas.vieira7949/viz/Best-sellingcarsbystateinBrazil/Brazil

*Best-selling cars by state in Brazil: a Tableau dashboard built on Fenabrave open data, with a bilingual report (Portuguese and English).*

## Achados

| | |
|---|---|
| Estados liderados por marca chinesa | 0 em jan/2025, 18 de 27 em nov/2026 |
| Carros de Minas Gerais emplacados em BH (jan–nov/2026) | 84,5%, com 11,3% da população do estado |
| Carros do Paraná emplacados em Curitiba (jan–nov/2026) | 61,8%, com 15,5% da população do estado |

## Estrutura

```
app/                 relatório (HTML, CSS e JS puros, publicado no GitHub Pages)
  en/                versão em inglês
  data.js            números dos gráficos, gerado por analysis/build_data.py
  corrida.js         animação "Quem domina o Brasil?" (só no computador; no celular vira tabela)
  corrida/           miniaturas, logos, bandeiras dos estados e placa da animação
analysis/
  build_data.py      gera app/data.js a partir da planilha do painel
.github/workflows/   publicação no GitHub Pages
```

## Fontes de dados

- **Fenabrave:** mais vendidos por estado e cidade, dados regionais e Informativo mensal de emplacamentos (https://www.fenabrave.org.br).
- **IBGE:** Censo Demográfico 2022, população por município e estado; API de malhas, contorno dos estados no mapa da capa (`analysis/ibge_uf_minima.geojson`).

Os dados pertencem às fontes. As logos pertencem às marcas e aparecem com fim educacional. As bandeiras dos estados vêm do Wikimedia Commons (domínio público).

## Reproduzir

```bash
pip install pandas openpyxl shapely pillow
python analysis/build_data.py caminho/para/fenabrave_mais_vendidos.xlsx
# opcional: refaz as imagens da corrida para os líderes do mês
python analysis/build_data.py caminho/para/fenabrave_mais_vendidos.xlsx --assets pasta_das_miniaturas pasta_das_logos
```

## Licença

Código sob a licença MIT. Dados das fontes citadas.

---

Usei o Claude Code como ferramenta para escrever os scripts, editar o arquivo do Tableau e revisar o texto. As miniaturas dos carros, a placa e a bandeira quadriculada da animação foram geradas com o Gemini; as miniaturas partiram de fotos do Wikimedia Commons. Eu defini o tema e as perguntas, escolhi as referências, orientei cada rodada e revisei os resultados.
