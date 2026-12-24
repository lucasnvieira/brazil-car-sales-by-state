"""Writes the numbers behind the dashboard, from the gold tables, in files that follow what each click needs:

    app/explorar/dados.json       country, states and regions: the first screen
    app/explorar/capitais.json    the capitals, with every list
    app/explorar/cidades.json     every city, with its point on the map and who led it each month, and nothing else
    app/explorar/cidades/UF.json  the lists of the cities of one state, asked for when the reader opens one of them

So more cities make the last two grow, but never what a reader waits for. The indicators also go to
app/base/indicadores.csv, one row per month and place, for whoever wants to analyse them elsewhere.

"Sem dado" is every model missing from a list, and its ceiling is the 20th value. The indicators are not calculated here
nor on the page: they come from fct_local_mes, with the name and the explanation written in gold.yml.

Usage: python analysis/export_panel.py [path/to/fenabrave.duckdb]
"""
import json
import math
import re
import sys
from pathlib import Path

import duckdb
import yaml

ROOT = Path(__file__).resolve().parent.parent
PANEL = ROOT / "app" / "explorar"
con = duckdb.connect(sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "data" / "fenabrave.duckdb"), read_only=True)


def query(sql):
    return con.execute(sql).fetchall()


models = query("SELECT modelo, montadora, chinesa FROM dim_modelo ORDER BY modelo")
index = {m[0]: i for i, m in enumerate(models)}
months = [m for m, in query("SELECT DISTINCT strftime(mes, '%Y-%m') AS m FROM fct_local_mes WHERE local_id = 'BR' ORDER BY m")]
at = {m: i for i, m in enumerate(months)}


def lists(sql):
    """{place: [[model, cars, model, cars...] for each month]}; null for a month that was not collected."""
    out = {}
    for place, month, model, n in query(sql):
        out.setdefault(place, [None] * len(months))
        out[place][at[month]] = out[place][at[month]] or []
        if model is not None:
            out[place][at[month]] += [index[model], n]
    return out


places = lists("""
    SELECT f.local_id, strftime(f.mes, '%Y-%m'), m.modelo, m.emplacamentos
    FROM fct_local_mes f
    LEFT JOIN fct_modelo_mes m ON m.local_id = f.local_id AND m.mes = f.mes AND m.situacao = 'no_top20'
    WHERE f.situacao_lista <> 'nao_coletada'
    ORDER BY f.local_id, f.mes, m.posicao""")
# A negative number is a floor: some state of the region left the model out of its list.
regions = lists("""
    SELECT regiao, strftime(mes, '%Y-%m'), modelo, CASE WHEN exato THEN minimo ELSE -minimo END
    FROM fct_modelo_regiao WHERE posicao <= 3 ORDER BY regiao, mes, posicao""")

# ---------------------------------------------------------------- indicators
gold = yaml.safe_load((ROOT / "dbt" / "models" / "gold" / "gold.yml").read_text(encoding="utf-8"))
columns = next(m for m in gold["models"] if m["name"] == "fct_local_mes")["columns"]
cards = {c["name"]: c["config"]["meta"]["card"] for c in columns if "card" in c.get("config", {}).get("meta", {})}
indicators = {}   # {place: {indicator: [value of each month]}}, shares in %
leads = {}        # {city: [model that led each month]}
ties = {}         # {city: [months with two models in first place]}
for place, month, total, change, leader, chinese, first, tie in query("""
        SELECT local_id, strftime(mes, '%Y-%m'), soma_lista, variacao_ano, fatia_lider, fatia_chinesas, lider, lider_empatado
        FROM fct_local_mes ORDER BY local_id, mes"""):
    i = indicators.setdefault(place, {k: [None] * len(months) for k in ("soma", "ano", "lider", "chinesas")})
    pct = lambda v: None if v is None else round(float(v) * 100, 1)
    for k, v in (("soma", total), ("ano", pct(change)), ("lider", pct(leader)), ("chinesas", pct(chinese))):
        i[k][at[month]] = v
    leads.setdefault(place, [None] * len(months))[at[month]] = index.get(first)
    if tie:
        ties.setdefault(place, []).append(at[month])

# ---------------------------------------------------------------- shapes
text = (ROOT / "app" / "data.js").read_text(encoding="utf-8")
shapes = json.JSONDecoder().raw_decode(text[text.index("{"):])[0]["map"]
info = {uf: (name, region) for uf, name, region in query("SELECT local_id, nome, regiao FROM dim_local WHERE nivel = 'estado'")}
states = [{**{k: s[k] for k in ("uf", "d", "x", "y", "r", "ext", "ax", "ay")}, "nome": info[s["uf"]][0], "regiao": info[s["uf"]][1],
           "listas": places[s["uf"]], "ind": indicators[s["uf"]]} for s in shapes["states"]]

# ---------------------------------------------------------------- regions and capitals
monthly = {}
for region, month, share, people, cars, per_100k, sure, rival, most in query("""
        SELECT regiao, strftime(mes, '%Y-%m'), fatia_autos, fatia_populacao, autos, autos_por_100_mil, lider_certo, rival, rival_maximo
        FROM fct_regiao_mes ORDER BY regiao, mes"""):
    r = monthly.setdefault(region, {"pop": round(float(people) * 100, 1), "fatias": [], "totais": [], "mil": [], "rivais": {}})
    r["fatias"].append(round(float(share) * 100, 2))
    r["totais"].append(cars)
    r["mil"].append(float(per_100k))
    if not sure:
        r["rivais"][at[month]] = [index[rival], most]
panel_regions = [{"uf": r, "nome": r, **monthly[r], "listas": regions[r]} for r in sorted(monthly)]

weight = {}
for place, year, until, share, people in query("SELECT local_id, ano, strftime(ate_mes, '%Y-%m'), fatia_autos, fatia_populacao FROM fct_capital_ano ORDER BY ano"):
    weight.setdefault(place, {"pop": round(float(people) * 100, 1), "anos": {}})["anos"][year] = [until, round(float(share) * 100, 1)]
cities = [{"id": place, "uf": uf, "nome": name, "listas": places[place], "ind": indicators[place]}
          for place, uf, name in query("SELECT local_id, uf, nome FROM dim_local WHERE nivel = 'cidade' ORDER BY populacao_2022 DESC")]
scale, x0, y0 = shapes["scale"]
points = []
for place, uf, name, capital, people, lon, lat in query("""
        SELECT local_id, uf, nome, capital, populacao_2022, longitude, latitude FROM dim_local WHERE nivel = 'cidade' ORDER BY populacao_2022 DESC"""):
    y = -math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))   # Mercator, the same as in build_data.py
    points.append({"id": place, "uf": uf, "nome": name, **({"capital": 1} if capital else {}), "hab": round(people / 1000),
                   "x": round((lon - x0) * scale, 1), "y": round((y - y0) * scale, 1), "lider": leads[place],
                   **({"empates": ties[place]} if place in ties else {})})

official = {}
for place, month, n in query("SELECT local_id, strftime(mes, '%Y-%m'), total_oficial FROM fct_local_mes WHERE total_oficial IS NOT NULL"):
    official.setdefault(place, {})[at[month]] = n
for s in (*states, *cities):
    if official.get(s.get("id", s["uf"])):
        s["totais"] = official[s.get("id", s["uf"])]
photos = {p.stem for p in (PANEL / "carros").glob("*.webp")}
out = {
    "dados.json": {
        "meses": months, "modelos": [[m, b, int(c), int(re.sub(r"[^A-Z0-9]", "_", m) in photos)] for m, b, c in models],
        "w": shapes["w"], "h": shapes["h"], "indicadores": cards, "estados": states, "regioes": panel_regions,
        "brasil": {"uf": "BR", "nome": "Brasil", "listas": places["BR"], "ind": indicators["BR"], "totais": official["BR"]}},
    "capitais.json": [{**c, **weight[c["id"]]} for c in cities if c["id"] in weight],
    "cidades.json": points,
    **{f"cidades/{uf}.json": [c for c in cities if c["uf"] == uf] for uf in sorted(info)},
}
(PANEL / "cidades").mkdir(exist_ok=True)
for name, content in out.items():
    (PANEL / name).write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(name, (PANEL / name).stat().st_size, "bytes")

con.execute(f"""COPY (
    SELECT strftime(f.mes, '%Y-%m') AS mes, l.nivel, f.local_id, l.nome AS lugar, l.uf, l.capital, f.situacao_lista, f.lider, f.montadora_lider,
           f.emplacamentos_lider, f.soma_lista, f.total_oficial, round(f.variacao_ano, 4) AS variacao_ano, round(f.fatia_lider, 4) AS fatia_lider,
           round(f.fatia_chinesas, 4) AS fatia_chinesas, f.lider_empatado
    FROM fct_local_mes f JOIN dim_local l USING (local_id)
    ORDER BY l.nivel DESC, f.local_id, f.mes) TO '{(ROOT / "app" / "base" / "indicadores.csv").as_posix()}' (HEADER)""")
print("indicadores.csv", (ROOT / "app" / "base" / "indicadores.csv").stat().st_size, "bytes")
