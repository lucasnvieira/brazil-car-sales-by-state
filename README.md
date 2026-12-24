# Carros mais vendidos por estado

Qual carro lidera em cada estado do Brasil, mês a mês, e por que Belo Horizonte e Curitiba emplacam muito mais carros do que o tamanho delas sugere?

[Relatório com os resultados](https://lucasnvieira.github.io/brazil-car-sales-by-state/) · [Dashboard no Tableau Public](https://public.tableau.com/app/profile/lucas.vieira7949/viz/Best-sellingcarsbystateinBrazil/Brazil) · [English below](#english)

## Achados

| | |
|---|---|
| Estados liderados por marca chinesa | 0 em jan/2025, 18 de 27 em nov/2026 |
| Carros de Minas Gerais emplacados em BH (jan–nov/2026) | 84,5%, com 11,3% da população do estado |
| Carros do Paraná emplacados em Curitiba (jan–nov/2026) | 61,8%, com 15,5% da população do estado |

## Como funciona

```
site da Fenabrave ──> coletor ──> dbt + DuckDB ──> relatório e dashboard (app/)
   reference/         collect/      dbt/             analysis/
```

1. **Coleta.** [`reference/locais.csv`](reference/locais.csv) diz quais lugares acompanhar e desde quando. O coletor compara essa tabela com o que já tem, pergunta ao site só o que falta e guarda cada resposta como ela veio, em SQLite. Pode ser interrompido: a próxima execução continua de onde parou.
2. **Base.** Os arquivos da camada bronze são refeitos a partir das respostas guardadas, sem voltar ao site. O dbt monta 8 tabelas na camada gold, com 48 testes. Fora do top 20 é "sem dado", nunca zero. A [documentação da base](https://lucasnvieira.github.io/brazil-car-sales-by-state/base/) mostra cada coluna, os testes e a linhagem.
   Os indicadores do dashboard (soma do top 20, variação em um ano, fatia do líder e das marcas chinesas) são calculados só ali; o nome e a explicação que o leitor vê também saem dessa definição.
3. **Site.** Dois scripts leem a camada gold e gravam os arquivos do relatório e do dashboard, que são HTML, CSS e JavaScript puros, sem servidor e sem biblioteca de gráficos.

```bash
pip install -r requirements-dev.txt
python update.py        # coleta o que falta, refaz a base, testa e atualiza os arquivos do site
```

A primeira execução parte do zero e pergunta tudo ao site, uma pergunta por vez, com pausa: pouco mais de uma hora para 128 lugares e 23 meses. Depois disso, um mês novo leva uns 5 minutos.

| Para | Comando |
|---|---|
| Ver o que falta, sem perguntar nada ao site | `python collect/fenabrave.py plan` |
| Voltar no tempo (o site tem dados desde 2003) | `python collect/fenabrave.py since 2024-01 --scope states` |
| Acrescentar cidades, pela população do Censo 2022 | `python collect/fenabrave.py add-cities --uf SP --min-population 200000` |
| Refazer tudo sem ir ao site | `python update.py --offline` |

Se o site escreve o nome de uma cidade de outro jeito, a lista volta vazia e o coletor avisa. A grafia dele entra na coluna `nome_no_site`, como em "Campos dos Goitacazes".

### O que é regra e o que é julgamento

| Regra fixa, em código com teste | Julgamento |
|---|---|
| O que coletar, retomada, ritmo e conferência de cada resposta (o mês e o lugar pedidos são os que voltaram) | Quais lugares e anos valem a pena |
| Revisão da Fenabrave registrada em `revisoes.csv`; se for grande, a atualização para | Aceitar ou não a revisão |
| Totais conferidos com o boletim em PDF: soma dos estados, das regiões e das capitais | Como modelar o que a fonte não publica, como o ranking por região |
| Frases do relatório conferidas com os números, imagens que faltam, peso dos arquivos, navegação em um navegador real | Escolha dos gráficos, textos e interpretação |

## Estrutura

```
update.py            a atualização do mês inteira, em um comando
collect/             coletor do site e leitor do boletim em PDF
reference/           lugares acompanhados, marca de cada modelo e posição das logos no mapa
dbt/                 base em dbt e DuckDB, com testes
analysis/            scripts que levam a camada gold para o site
app/                 relatório publicado no GitHub Pages
  en/                versão em inglês
  explorar/          dashboard que abre dentro do relatório; as listas das cidades ficam em um arquivo por estado
  base/              documentação das tabelas, gerada pelo dbt, e indicadores.csv
  corrida.js         animação "Quem domina o Brasil?" (só no computador; no celular vira tabela)
AGENTS.md            como um agente de IA consulta a base sem errar a conta
tests/               testes do coletor, da base, dos arquivos publicados e da navegação
data/                respostas do site e base local (fora do repositório)
.github/workflows/   testes e publicação no GitHub Pages
```

## Fontes de dados

- **Fenabrave:** mais vendidos por estado e cidade, dados regionais e Informativo mensal de emplacamentos (https://www.fenabrave.org.br).
- **IBGE:** Censo Demográfico 2022, população por município e estado; API de malhas, contorno dos estados no mapa da capa (`analysis/ibge_uf_minima.geojson`).

Os dados pertencem às fontes. As logos pertencem às marcas e aparecem com fim educacional. As bandeiras dos estados vêm do Wikimedia Commons (domínio público) e a do Brasil, do flag-icons (licença MIT).

## Créditos das fotos

As miniaturas dos carros são imagens novas, geradas com o Gemini a partir destas fotos do Wikimedia Commons. Cada modelo leva à página da foto.

| Autor | Licença | Modelos |
|---|---|---|
| Just a Man | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | [ARGO](https://commons.wikimedia.org/wiki/File:2025_Fiat_Argo_1.3_Drive.jpg), [CRONOS](https://commons.wikimedia.org/wiki/File:Fiat_Cronos_Driver_1.3_2023.jpg), [KARDIAN](https://commons.wikimedia.org/wiki/File:2024_Renault_Kardian_1.0_200_EDC_Premiere_Edition,_front.jpg), [MOBI](https://commons.wikimedia.org/wiki/File:2024_Fiat_Mobi_1.0_Trekking.jpg), [NIVUS](https://commons.wikimedia.org/wiki/File:2025_Volkswagen_Nivus_1.0_TSi_200_Trendline.jpg), [ONIX PLUS](https://commons.wikimedia.org/wiki/File:2025_Chevrolet_Onix_Plus_1.0T_LT_%281%29.jpg), [PULSE](https://commons.wikimedia.org/wiki/File:2025_Fiat_Pulse_1.3_GSE_Drive.jpg), [SPARK](https://commons.wikimedia.org/wiki/File:2025_Chevrolet_Spark_EUV.jpg), [SPIN](https://commons.wikimedia.org/wiki/File:2025_Chevrolet_Spin_1.8_LT.jpg), [TRACKER](https://commons.wikimedia.org/wiki/File:2026_Chevrolet_Tracker_1.2_LT_%28facelift%29.jpg), [TRAILBLAZER](https://commons.wikimedia.org/wiki/File:2025_Chevrolet_TrailBlazer_High_Country_2.8_%28facelift%29.jpg), [VIRTUS](https://commons.wikimedia.org/wiki/File:2024_Volkswagen_Virtus_1.6_MSi_Trendline_%28facelift%29.jpg) |
| Autosdeprimera | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | [DUSTER](https://commons.wikimedia.org/wiki/File:2022_Renault_Duster_Intens_4x4_1.3_Turbo_%28Colombia%29_front_view_01.png), [HB20](https://commons.wikimedia.org/wiki/File:2023_Hyundai_HB20_1.0_T-GDi_Platinum_Plus_%28Brazil%29_front_view.png), [HB20S](https://commons.wikimedia.org/wiki/File:2023_Hyundai_HB20S.png), [KWID](https://commons.wikimedia.org/wiki/File:2023_Renault_Kwid_Iconic_%28Colombia%29_front_view_01.png), [TERA](https://commons.wikimedia.org/wiki/File:2025_Volkswagen_Tera_1.0_High_%28Colombia%29_front_view.png) |
| Alexander Migl | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [COMPASS](https://commons.wikimedia.org/wiki/File:Jeep_Compass_%28MP%29_PHEV_Facelift_1X7A0140.jpg), [COROLLA CROSS](https://commons.wikimedia.org/wiki/File:Toyota_Corolla_Cross_Hybrid_1X7A6284.jpg), [HR-V](https://commons.wikimedia.org/wiki/File:Honda_HR-V_Hybrid_1X7A0427.jpg) |
| Alexander-93 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [DOLPHIN](https://commons.wikimedia.org/wiki/File:BYD_Dolphin_IAA_2023_1X7A0040.jpg), [EX30](https://commons.wikimedia.org/wiki/File:Volvo_EX30_IMG_8567.jpg), [T CROSS](https://commons.wikimedia.org/wiki/File:Volkswagen_T-Cross_%282023%29_1X7A2499.jpg) |
| Ethan Llamas | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [COROLLA](https://commons.wikimedia.org/wiki/File:Toyota_Corolla_Altis_ZRE212_FL_1.8_E_Metal_Stream_Metallic_01.jpg), [HILUX SW4](https://commons.wikimedia.org/wiki/File:Toyota_Fortuner_GUN165_FL_2.4_V_4x2_Gray_Metallic.jpg) |
| RL GNZLZ | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [C3 AIRCROSS](https://commons.wikimedia.org/wiki/File:Citroen_C3_Aircross_Turbo_Shine_2026.jpg), [KICKS](https://commons.wikimedia.org/wiki/File:Nissan_Kicks_2.0_Exclusive_2026.jpg) |
| Andra Febrian | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [CRETA](https://commons.wikimedia.org/wiki/File:2022_Hyundai_Creta_Prime_%28Indonesia%29_front_view.jpg) |
| Chanokchon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [EX2](https://commons.wikimedia.org/wiki/File:2025_Geely_EX2_Max.jpg) |
| Elcondelvp | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | [RENEGADE](https://commons.wikimedia.org/wiki/File:2025_Jeep_Renegade_Longitude_in_Argentina.jpg) |
| Elcondelvp | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [YARIS HB](https://commons.wikimedia.org/wiki/File:2025_Toyota_Yaris_XLS%2B_%282nd_facelift%29_in_Argentina.jpg) |
| Elizbeth smith | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [KING](https://commons.wikimedia.org/wiki/File:BYD_Qin_Plus_DM-i_001.jpg) |
| Garagem do Jabulas | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | [COMMANDER](https://commons.wikimedia.org/wiki/File:2021_Jeep_Commander_Limited_%28Brazil%29_front_view.png) |
| LuvsMG481 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [TIGGO 7](https://commons.wikimedia.org/wiki/File:2024_Chery_Tiggo7_Pro_290T_front.jpg) |
| Mateusmatsuda | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) | [DOLPHIN MINI](https://commons.wikimedia.org/wiki/File:BYD_DOLPHIN_MINI_%28BRAZIL%29_BYD_SEAGULL.jpg) |
| Mike Peel | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [ONIX](https://commons.wikimedia.org/wiki/File:At_S%C3%A3o_Paulo_2023_093.jpg) |
| NaBUru38 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [FASTBACK](https://commons.wikimedia.org/wiki/File:Fiat_Fastback_2023_Impetus_Turbo_200_in_Montevideo.jpg) |
| RL GNZLZ | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [POLO](https://commons.wikimedia.org/wiki/File:Volkswagen_Polo_1.6_MSi_Highline_2023.jpg) |
| RL GNZLZ from Chile | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | [YARIS CROSS](https://commons.wikimedia.org/wiki/File:Toyota_Yaris_Cross_1.5G_2024_%2853525901338%29.jpg) |
| Tokumeigakarinoaoshima | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [WR-V](https://commons.wikimedia.org/wiki/File:Honda_WR-V_Z+_%285BA-DG5%29_left.jpg) |
| Zotyefan | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [HAVAL H6](https://commons.wikimedia.org/wiki/File:Haval_H6_III_IMG001.jpg) |

Em domínio público ou CC0, sem exigência de crédito: [ATTO 2](https://commons.wikimedia.org/wiki/File:2026_BYD_Atto_2_with_South_Australia_license_plate_%2855531691944%29.jpg), [HAVAL H9](https://commons.wikimedia.org/wiki/File:2024_Haval_H9_black_side.jpg), [JAECOO 7](https://commons.wikimedia.org/wiki/File:Moscow,_Jaecoo_J7,_July_2025_10.jpg), [ORA 5](https://commons.wikimedia.org/wiki/File:Ora_5_008.jpg), [SONG PRO](https://commons.wikimedia.org/wiki/File:BYD_Song_Pro_DM-i_2024_facelift_005.jpg), [TIGGO 5X](https://commons.wikimedia.org/wiki/File:Chery_Tiggo_5x_Pro_001.jpg).

*Photo credits: the car thumbnails are new images generated with Gemini from the Wikimedia Commons photos above. Each model links to its photo; the last line lists the public domain and CC0 ones.*

## Licença

Código sob a licença MIT. Dados das fontes citadas. As miniaturas dos carros seguem a licença da foto de origem, indicada na tabela acima (CC BY ou CC BY-SA), e não a MIT.

## Uso de IA

Usei o Claude Code como ferramenta para escrever os scripts, editar o arquivo do Tableau e revisar o texto. As miniaturas dos carros, a placa e a bandeira quadriculada da animação foram geradas com o Gemini; as miniaturas partiram de fotos do Wikimedia Commons. Eu defini o tema e as perguntas, escolhi as referências, orientei cada rodada e revisei os resultados.

---

## English

**Question:** which car leads in each Brazilian state, month by month, and why do Belo Horizonte and Curitiba register far more cars than their size suggests?

A bilingual report with its own dashboard, and a Tableau dashboard, built on public data from Fenabrave (the Brazilian federation of vehicle dealers): best-selling passenger cars by state since January 2025 and in the 100 largest cities, with 2022 census population from IBGE.

[Report in English](https://lucasnvieira.github.io/brazil-car-sales-by-state/en/) · [Dashboard on Tableau Public](https://public.tableau.com/app/profile/lucas.vieira7949/viz/Best-sellingcarsbystateinBrazil/Brazil)

**Findings**

| | |
|---|---|
| States led by a Chinese brand | 0 in Jan/2025, 18 of 27 in Nov/2026 |
| Minas Gerais cars registered in Belo Horizonte (Jan–Nov/2026) | 84.5%, with 11.3% of the state's population |
| Paraná cars registered in Curitiba (Jan–Nov/2026) | 61.8%, with 15.5% of the state's population |

Figures are registrations, including direct and fleet sales, not only retail. Fenabrave publishes only the top 20 models of each state and city.

**How it works.** `reference/locais.csv` declares which places to follow and since when. The collector (`collect/`) asks Fenabrave's site only for what is missing and keeps every answer as it came; the base is rebuilt from those answers in dbt and DuckDB (`dbt/`, 8 gold tables, 48 tests, [documented here](https://lucasnvieira.github.io/brazil-car-sales-by-state/base/)), and two scripts (`analysis/`) write the files that the static report and dashboard read. One command runs the whole monthly update and stops at the first number that does not add up:

```bash
pip install -r requirements-dev.txt
python update.py                                              # collect, rebuild, test, refresh the site's files
python collect/fenabrave.py since 2024-01 --scope states      # more years (the site has data since 2003)
python collect/fenabrave.py add-cities --uf SP --min-population 200000   # more cities, from the 2022 census
```

The first run starts from nothing and takes a little over an hour, one question at a time, with a pause; a new month takes about 5 minutes. Fixed rules live in code with tests (collection, checks against the monthly PDF bulletin, revisions, report sentences against the numbers, a walk through the dashboard in a real browser). Judgment is kept for scope, modeling, charts and interpretation. The indicators on the dashboard are defined once, in `dbt/models/gold/gold.yml`; [`AGENTS.md`](AGENTS.md) tells an AI agent how to query the base.

**Data sources:** Fenabrave (best sellers by state and city, regional data, monthly registration report) and IBGE (2022 census population, state boundaries). The data belongs to the sources; brand logos belong to the brands and appear for educational purposes; state flags come from Wikimedia Commons (public domain) and the flag of Brazil from flag-icons (MIT license). Code under the MIT license; the car thumbnails follow the license of the photo each one came from (table above).

**Use of AI:** I used Claude Code as a tool to write the scripts, edit the Tableau file and review the text. The car thumbnails, the sign and the checkered flag in the animation were generated with Gemini, starting from Wikimedia Commons photos. I chose the topic and the questions, picked the references, guided each round and reviewed the results.
