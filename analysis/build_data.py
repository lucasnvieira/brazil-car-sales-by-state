"""Builds app/data.js (the numbers behind the report charts) from the dashboard workbook.

Usage: python analysis/build_data.py path/to/fenabrave_mais_vendidos.xlsx [--assets thumbnails_dir logos_dir]
"""
import json
import sys
from pathlib import Path

import pandas as pd

BRANDS = ["VW", "BYD", "Hyundai", "Fiat", "Chevrolet", "Toyota", "Geely", "Renault"]

xlsx = Path(sys.argv[1])
states = pd.read_excel(xlsx, "estado_top20")
capitals = pd.read_excel(xlsx, "capital_totais")

# 1. How many of the 27 states each brand led, month by month (state leader = position 1).
leaders = states[states.posicao == 1].copy()
leaders["brand"] = leaders.montadora.where(leaders.montadora.isin(BRANDS), "Outras")
months = []
for (year, month), g in leaders.groupby(["ano", "mes"]):
    counts = g.brand.value_counts().to_dict()
    months.append({
        "month": f"{year}-{month:02d}",
        "counts": {b: int(counts.get(b, 0)) for b in BRANDS + ["Outras"]},
        "chinese": int((g.chinesa == "Sim").sum()),
        "models": g.set_index("uf").modelo.to_dict(),
    })

# 2. Capital share of the state's car registrations vs capital share of the state's population.
cap = capitals[capitals.uf != "DF"].copy()  # Brasília is the whole Federal District
cap["reg26"] = cap.acumulado_ano / cap.estado_jan_nov26 * 100
cap["popshare"] = cap.populacao_2022 / cap.pop_estado * 100
cap["excess"] = cap.reg26 - cap.popshare
cap = cap.sort_values("excess", ascending=False)
capital_rows = [
    {"uf": r.uf, "capital": r.capital, "reg": round(r.reg26, 1), "pop": round(r.popshare, 1),
     "regAbs": int(r.acumulado_ano), "stateAbs": int(r.estado_jan_nov26)}
    for r in cap.itertuples()
]

# 3. Share of each model's state registrations that were registered in the capital (Jan-Nov 2026).
# Sums only the months in which the model is in both top 20 lists (state and capital).
cities = pd.read_excel(xlsx, "cidade_top20")
pop_share = {r.uf: round(r.popshare, 1) for r in cap.itertuples()}
fleet = []
for uf, capital in [("MG", "Belo Horizonte"), ("PR", "Curitiba")]:
    st = states[(states.uf == uf) & (states.ano == 2026)].groupby(["modelo", "mes"]).emplacamentos.sum()
    ct = cities[(cities.cidade == capital) & (cities.ano == 2026)].groupby(["modelo", "mes"]).emplacamentos.sum()
    both = pd.concat([st.rename("state"), ct.rename("capital")], axis=1, join="inner").groupby(level="modelo").sum()
    top = st.groupby(level="modelo").sum().sort_values(ascending=False).head(8)  # order: the year's state total
    fleet.append({
        "uf": uf, "capital": capital, "pop": pop_share[uf],
        "models": [{"model": m, "state": int(both.state.get(m, 0)), "capital": int(both.capital.get(m, 0)),
                    "share": round(both.capital[m] / both.state[m] * 100, 1) if m in both.index else 0.0}
                   for m in top.index],
    })

# 4. Cover map: same encoding as the dashboard's Brasil map, for the latest month.
# State shapes: IBGE malhas API (country BR split by UF, lowest quality), saved next to this script.
# Logo positions and sizes come from the workbook (lat/lon_logo, tam_logo = logo radius in km, squared).
import math
from shapely.geometry import shape
from shapely.ops import transform

IBGE_UF = {"11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO", "21": "MA", "22": "PI",
           "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL", "28": "SE", "29": "BA", "31": "MG", "32": "ES",
           "33": "RJ", "35": "SP", "41": "PR", "42": "SC", "43": "RS", "50": "MS", "51": "MT", "52": "GO", "53": "DF"}
MAP_W = 500


def merc(lon, lat):
    return lon, -math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))


geo = json.loads((Path(__file__).resolve().parent / "ibge_uf_minima.geojson").read_text(encoding="utf-8"))
shapes = {IBGE_UF[f["properties"]["codarea"]]: transform(lambda x, y, z=None: merc(x, y), shape(f["geometry"]))
          for f in geo["features"]}
last = states[(states.posicao == 1)].sort_values(["ano", "mes"]).iloc[-1]
lead = states[(states.ano == last.ano) & (states.mes == last.mes) & (states.posicao == 1)]
pts = [merc(r.lon_logo, r.lat_logo) for r in lead.itertuples()]
minx = min(min(g.bounds[0] for g in shapes.values()), min(p[0] for p in pts) - 1)
maxx = max(max(g.bounds[2] for g in shapes.values()), max(p[0] for p in pts) + 1)
miny = min(g.bounds[1] for g in shapes.values())
maxy = max(max(g.bounds[3] for g in shapes.values()), max(p[1] for p in pts) + 1)
k = MAP_W / (maxx - minx)
px = lambda x, y: (round((x - minx) * k, 1), round((y - miny) * k, 1))


def path(g):
    g = g.simplify(0.25 / k)
    polys = getattr(g, "geoms", [g])
    out = []
    for poly in polys:
        for ring in [poly.exterior, *poly.interiors]:
            c = [px(x, y) for x, y in ring.coords]
            out.append("M" + "L".join(f"{a:g},{b:g}" for a, b in c) + "Z")
    return "".join(out)


map_states = []
for r in lead.itertuples():
    lx, ly = px(*merc(r.lon_logo, r.lat_logo))
    ax, ay = px(*merc(r.lon_ancora, r.lat_ancora))
    km_per_unit = 111.32 * math.cos(math.radians(r.lat_logo)) / k
    map_states.append({
        "uf": r.uf, "d": path(shapes[r.uf]), "brand": r.montadora if r.montadora in BRANDS else "Outras",
        "maker": r.montadora, "model": r.modelo, "units": int(r.emplacamentos),
        "x": lx, "y": ly, "r": round(math.sqrt(r.tam_logo) / km_per_unit, 1),
        "ext": r.externo == "Sim", "ax": ax, "ay": ay,
    })
cover_map = {"month": f"{last.ano}-{last.mes:02d}", "w": MAP_W, "h": round((maxy - miny) * k), "states": map_states}

# 5. "Two-lap race": models that led at least one state in the latest month, with the states they led,
# their national registrations (national top 20; None if outside it) and the share of the country's
# registrations made in the states they led (state totals from the regional data, latest month).
national = pd.read_excel(xlsx, "brasil_top20")
nat = national[(national.ano == last.ano) & (national.mes == last.mes)].set_index("modelo")
st_tot = pd.read_excel(xlsx, "estado_totais").set_index("uf")
totals = st_tot.mes_atual
month_rows = states[(states.ano == last.ano) & (states.mes == last.mes)]
lead_last = states[(states.posicao == 1) & (states.ano == last.ano) & (states.mes == last.mes)]
race = []
for model, g in lead_last.groupby("modelo"):
    ufs = sorted(g.uf)
    race.append({
        "model": model, "maker": g.montadora.iloc[0], "ufs": ufs,
        "units": int(nat.emplacamentos[model]) if model in nat.index else None,
        "rank": int(nat.posicao[model]) if model in nat.index else None,
        "share": round(totals[ufs].sum() / totals.sum() * 100, 1),
        # states where the model is in the top 20, and its units in the states it leads
        "top20": int((month_rows.modelo == model).sum()),
        "unitsLed": int(month_rows[(month_rows.modelo == model) & month_rows.uf.isin(ufs)].emplacamentos.sum()),
        "image": model.replace(" ", "_"),
    })
race.sort(key=lambda c: (-len(c["ufs"]), -(c["units"] or 0)))
race_data = {"month": f"{last.ano}-{last.mes:02d}", "cars": race,
             "states": {uf: {"name": r.estado, "units": int(r.mes_atual)} for uf, r in st_tot.iterrows()}}

# Optional: --assets <thumbnails dir> <colored logos dir> writes the race images to app/corrida/
# (car thumbnails 240 px wide, logos 64 px). Flags and road signs are already in app/corrida/.
if "--assets" in sys.argv:
    from PIL import Image
    thumbs, logos = map(Path, sys.argv[sys.argv.index("--assets") + 1:][:2])
    dest = Path(__file__).resolve().parent.parent / "app" / "corrida"
    (dest / "carros").mkdir(parents=True, exist_ok=True)
    (dest / "logos").mkdir(parents=True, exist_ok=True)
    for c in race:
        im = Image.open(thumbs / f"{c['model']}.png").convert("RGBA")
        im = im.crop(im.getbbox())
        im.resize((240, round(im.height * 240 / im.width)), Image.LANCZOS).save(dest / "carros" / f"{c['image']}.webp", quality=85)
        lg = Image.open(logos / f"{c['maker']}.png").convert("RGBA")
        lg = lg.crop(lg.getbbox())
        lg.thumbnail((64, 64), Image.LANCZOS)
        lg.save(dest / "logos" / f"{c['maker']}.webp", quality=90)

data = {"months": months, "capitals": capital_rows, "brands": BRANDS, "fleet": fleet, "map": cover_map, "race": race_data}
out = Path(__file__).resolve().parent.parent / "app" / "data.js"
out.write_text("window.FENABRAVE = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")
print(out, len(months), "months,", len(capital_rows), "capitals")
