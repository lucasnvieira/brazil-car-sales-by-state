# Carros mais vendidos por estado

Qual carro lidera em cada estado do Brasil, mês a mês, e por que Belo Horizonte e Curitiba emplacam muito mais carros do que o tamanho delas sugere?

[Relatório com os resultados](https://lucasnvieira.github.io/brazil-car-sales-by-state/) · [Dashboard no Tableau Public](https://public.tableau.com/app/profile/lucas.vieira7949/viz/Best-sellingcarsbystateinBrazil/Brazil) · [English below](#english)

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

## Licença

Código sob a licença MIT. Dados das fontes citadas.

## Uso de IA

Usei o Claude Code como ferramenta para escrever os scripts, editar o arquivo do Tableau e revisar o texto. As miniaturas dos carros, a placa e a bandeira quadriculada da animação foram geradas com o Gemini; as miniaturas partiram de fotos do Wikimedia Commons. Eu defini o tema e as perguntas, escolhi as referências, orientei cada rodada e revisei os resultados.

---

## English

**Question:** which car leads in each Brazilian state, month by month, and why do Belo Horizonte and Curitiba register far more cars than their size suggests?

A Tableau dashboard and a bilingual report built on Fenabrave open data (the Brazilian association of vehicle dealers): best-selling passenger cars by state since January 2025 and in the 100 largest cities, with 2022 census population from IBGE.

[Report in English](https://lucasnvieira.github.io/brazil-car-sales-by-state/en/) · [Dashboard on Tableau Public](https://public.tableau.com/app/profile/lucas.vieira7949/viz/Best-sellingcarsbystateinBrazil/Brazil)

**Findings**

| | |
|---|---|
| States led by a Chinese brand | 0 in Jan/2025, 18 of 27 in Nov/2026 |
| Minas Gerais cars registered in Belo Horizonte (Jan–Nov/2026) | 84.5%, with 11.3% of the state's population |
| Paraná cars registered in Curitiba (Jan–Nov/2026) | 61.8%, with 15.5% of the state's population |

Figures are registrations, including direct and fleet sales, not only retail. Fenabrave publishes only the top 20 models of each state and city.

**Data sources:** Fenabrave (best sellers by state and city, regional data, monthly registration report) and IBGE (2022 census population, state boundaries). The data belongs to the sources; brand logos belong to the brands and appear for educational purposes; state flags come from Wikimedia Commons (public domain). Code under the MIT license.

**Use of AI:** I used Claude Code as a tool to write the scripts, edit the Tableau file and review the text. The car thumbnails, the sign and the checkered flag in the animation were generated with Gemini, starting from Wikimedia Commons photos. I chose the topic and the questions, picked the references, guided each round and reviewed the results.
