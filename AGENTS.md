# Notes for AI agents

Passenger cars registered in Brazil, by month, from Fenabrave. `README.md` explains the project; this file is about reading the numbers without getting them wrong.

## Where the numbers are

| You want | Read |
|---|---|
| Indicators of any place and month, with no setup | `app/base/indicadores.csv` (also at https://lucasnvieira.github.io/brazil-car-sales-by-state/base/indicadores.csv) |
| Any other question | the gold tables in `data/fenabrave.duckdb`, after `python update.py`; open it with `read_only=True` |
| What a column means and how it may be added up | `dbt/models/gold/gold.yml`: `description` and `meta.aggregation` |

| Table | One row per |
|---|---|
| `fct_local_mes` | month and place: leader, sum of the list and the indicators |
| `fct_modelo_mes` | month, place and model |
| `fct_modelo_regiao`, `fct_regiao_mes` | month, region and model; month and region |
| `fct_modelo_brasil` | month and model, over the 27 states |
| `fct_capital_ano` | year and capital |
| `dim_local`, `dim_modelo` | place; model |

## Rules

1. **No data is not zero.** Fenabrave publishes only the 20 best-selling models of each place. Outside them, `emplacamentos` is empty and `teto` is the most the model could have. Never fill it with zero.
2. **`soma_lista` is not the total of the place.** It adds up the 20 listed models. `total_oficial` is the total, and exists only for the latest months.
3. **Do not add up levels.** `dim_local` has the country, the states and the cities: a car in Campinas is also in SP and in BR. Filter `nivel` first.
4. **A region is a sum of state lists**, so `minimo` is a floor unless `exato` is true, and the leader is certain only when `lider_certo` is true.
5. **Shares and changes are not averaged.** Recalculate them from the sums (`meta.aggregation: ratio_recalculate`).
6. **Registrations include direct and fleet sales.** Belo Horizonte and Curitiba are far above their population, probably because rental companies register their fleets there: a hypothesis, since Fenabrave does not publish those sales by state.
7. **A lead can be a tie, or a single car.** `lider_empatado` says when two models share the first place, and the one Fenabrave lists first counts. In a small city a few cars decide the ranking: give the number along with the name.
8. Say the month, the place and the limit along with the number.

## Changing the project

- An indicator is calculated in dbt, never in `analysis/` or in the page. Its name and explanation for readers go in `meta.card`, in Portuguese and English.
- `python update.py --offline` rebuilds everything from the kept answers and stops at the first number that does not add up. Tests: `python -m pytest -q -n auto` and `node --test tests/*.test.mjs`.
- `data/` stays out of the repository.
