"""Writes the bronze files (data/bronze/) that the dbt project reads, from the dashboard workbook.

One file per month in top20/, so a new month only adds a file. The next collection can write the same files directly.

Usage: python analysis/load_bronze.py path/to/fenabrave_mais_vendidos.xlsx path/to/totais_nacionais_autos_mensal.csv
"""
import sys
from pathlib import Path

import pandas as pd

# The workbook lists KAIT as Renault; it is a Nissan.
BRAND_FIXES = {"KAIT": "Nissan"}
OUT = Path(__file__).resolve().parent.parent / "data" / "bronze"


def month(df):
    return pd.to_datetime(dict(year=df.ano, month=df.mes, day=1)).dt.strftime("%Y-%m-%d")


def main(xlsx, national_csv):
    book = pd.read_excel(xlsx, sheet_name=None, dtype={"modelo": str})  # one model is called "2000"
    states, cities, brazil = book["estado_top20"], book["cidade_top20"], book["brasil_top20"]
    lists = pd.concat([
        brazil.assign(local="BR"),
        states.assign(local=states.uf),
        cities.assign(local=cities.uf + "-" + cities.cidade),
    ])
    lists["mes"] = month(lists)
    (OUT / "top20").mkdir(parents=True, exist_ok=True)
    for m, g in lists.sort_values(["mes", "local", "posicao"]).groupby("mes"):
        g[["mes", "local", "posicao", "modelo", "emplacamentos"]].to_csv(OUT / "top20" / f"{m[:7]}.csv", index=False)

    brand = lists.drop_duplicates("modelo")[["modelo", "montadora", "chinesa"]].copy()
    brand["montadora"] = brand.modelo.map(BRAND_FIXES).fillna(brand.montadora)
    brand.assign(chinesa=brand.chinesa == "Sim").sort_values("modelo").to_csv(OUT / "modelos.csv", index=False)

    totals = book["estado_totais"]
    region = totals.set_index("uf").regiao
    city = cities.drop_duplicates(["uf", "cidade"])
    pd.concat([
        pd.DataFrame([{"local": "BR", "nivel": "pais", "nome": "Brasil", "capital": False}]),
        pd.DataFrame({"local": totals.uf, "nivel": "estado", "uf": totals.uf, "nome": totals.estado,
                      "regiao": totals.regiao, "capital": False, "populacao_2022": totals.populacao_2022}),
        pd.DataFrame({"local": city.uf + "-" + city.cidade, "nivel": "cidade", "uf": city.uf, "nome": city.cidade,
                      "regiao": city.uf.map(region), "capital": city.capital == "sim", "populacao_2022": city.populacao_2022}),
    ]).astype({"populacao_2022": "Int64"}).to_csv(OUT / "locais.csv", index=False)

    # The regional page gives the latest month, the month before and the same month of the year before.
    last = pd.Timestamp(lists.mes.max())
    columns = {"mes_atual": last, "mes_anterior": last - pd.DateOffset(months=1),
               "mesmo_mes_ano_anterior": last - pd.DateOffset(years=1)}
    national = pd.read_csv(national_csv)
    capitals = book["capital_totais"]
    pd.concat(
        [pd.DataFrame({"mes": month(national), "local": "BR", "total": national.autos_brasil})]
        + [pd.DataFrame({"mes": m.strftime("%Y-%m-%d"), "local": totals.uf, "total": totals[c]}) for c, m in columns.items()]
        + [pd.DataFrame({"mes": m.strftime("%Y-%m-%d"), "local": capitals.uf + "-" + capitals.capital, "total": capitals[c]})
           for c, m in columns.items()]
    ).to_csv(OUT / "totais.csv", index=False)


if __name__ == "__main__":
    main(*sys.argv[1:3])
