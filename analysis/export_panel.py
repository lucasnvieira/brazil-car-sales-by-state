"""Writes the numbers behind the dashboard, from the gold tables: app/explorar/dados.json (country, states and regions) and
app/explorar/cidades.json (the capitals and the largest cities), which the page only asks for after it is open.

The page only needs the lists: "sem dado" is every model missing from a list, and its ceiling is the 20th value.

Usage: python analysis/export_panel.py [path/to/fenabrave.duckdb]
"""
import json
import re
import sys
from pathlib import Path

import duckdb
from shapely import maximum_inscribed_circle
from shapely.geometry import Polygon
from shapely.ops import unary_union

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
    FROM fct_modelo_regiao WHERE posicao <= 20 ORDER BY regiao, mes, posicao""")

# ---------------------------------------------------------------- shapes
text = (ROOT / "app" / "data.js").read_text(encoding="utf-8")
shapes = json.JSONDecoder().raw_decode(text[text.index("{"):])[0]["map"]
info = {uf: (name, region) for uf, name, region in query("SELECT local_id, nome, regiao FROM dim_local WHERE nivel = 'estado'")}
states = [{**{k: s[k] for k in ("uf", "d", "x", "y", "r", "ext", "ax", "ay")}, "nome": info[s["uf"]][0], "regiao": info[s["uf"]][1],
           "listas": places[s["uf"]]} for s in shapes["states"]]


def polygons(path):
    return [Polygon([tuple(map(float, p.split(","))) for p in ring.split("L")]) for ring in re.findall(r"M([^MZ]+)Z", path)]


def region_shape(name):
    """Outline of the region, from the shapes of its states, and the largest circle inside it, where the logo goes."""
    joined = unary_union([p.buffer(0.5) for s in states if s["regiao"] == name for p in polygons(s["d"])]).buffer(-0.5).simplify(0.25)
    parts = [Polygon(p.exterior) for p in getattr(joined, "geoms", [joined]) if p.area > 2]
    circle = maximum_inscribed_circle(max(parts, key=lambda p: p.area))
    (x, y), _ = circle.coords
    return {"d": "".join("M" + "L".join(f"{a:.1f},{b:.1f}".replace(".0", "") for a, b in p.exterior.coords[:-1]) + "Z" for p in parts),
            "x": round(x, 1), "y": round(y, 1)}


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
panel_regions = [{"uf": r, "nome": r, **region_shape(r), **monthly[r], "listas": regions[r]} for r in sorted(monthly)]

weight = {}
for place, year, until, share, people in query("SELECT local_id, ano, strftime(ate_mes, '%Y-%m'), fatia_autos, fatia_populacao FROM fct_capital_ano ORDER BY ano"):
    weight.setdefault(place, {"pop": round(float(people) * 100, 1), "anos": {}})["anos"][year] = [until, round(float(share) * 100, 1)]
cities = [{"id": place, "uf": uf, "nome": name, "capital": int(capital), **weight.get(place, {}), "listas": places[place]}
          for place, uf, name, capital in query(
              "SELECT local_id, uf, nome, capital FROM dim_local WHERE nivel = 'cidade' ORDER BY uf, populacao_2022 DESC")]

totals = [n for n, in query("SELECT total_oficial FROM fct_local_mes WHERE local_id = 'BR' ORDER BY mes")]
photos = {p.stem for p in (PANEL / "carros").glob("*.webp")}
out = {
    "dados.json": {
        "meses": months, "modelos": [[m, b, int(c), int(re.sub(r"[^A-Z0-9]", "_", m) in photos)] for m, b, c in models],
        "w": shapes["w"], "h": shapes["h"], "estados": states, "regioes": panel_regions,
        "brasil": {"uf": "BR", "nome": "Brasil", "listas": places["BR"], "totais": totals}},
    "cidades.json": cities,
}
for name, content in out.items():
    (PANEL / name).write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(name, (PANEL / name).stat().st_size, "bytes")
