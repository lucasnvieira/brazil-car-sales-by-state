"""Writes app/explorar/dados.json (the numbers behind the state panel) from the gold tables.

The page only needs the lists: "sem dado" is every model missing from a list, and its ceiling is the 20th value.

Usage: python analysis/export_panel.py [path/to/fenabrave.duckdb]
"""
import json
import sys
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent.parent
con = duckdb.connect(sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "data" / "fenabrave.duckdb"), read_only=True)

models = con.execute("SELECT DISTINCT modelo, montadora, chinesa FROM fct_modelo_mes JOIN dim_modelo USING (modelo) "
                     "JOIN dim_local USING (local_id) WHERE nivel <> 'cidade' ORDER BY modelo").fetchall()
index = {m[0]: i for i, m in enumerate(models)}
months = [m for m, in con.execute("SELECT DISTINCT strftime(mes, '%Y-%m') AS m FROM fct_local_mes ORDER BY m").fetchall()]

lists = {}
for uf, month, model, n in con.execute(
        "SELECT local_id, strftime(mes, '%Y-%m'), modelo, emplacamentos FROM fct_modelo_mes JOIN dim_local USING (local_id) "
        "WHERE nivel <> 'cidade' AND situacao = 'no_top20' ORDER BY local_id, mes, posicao").fetchall():
    lists.setdefault(uf, [[] for _ in months])[months.index(month)] += [index[model], n]

text = (ROOT / "app" / "data.js").read_text(encoding="utf-8")
shapes = json.JSONDecoder().raw_decode(text[text.index("{"):])[0]["map"]
names = dict(con.execute("SELECT local_id, nome FROM dim_local WHERE nivel = 'estado'").fetchall())
states = [{**{k: s[k] for k in ("uf", "d", "x", "y", "r", "ext", "ax", "ay")}, "nome": names[s["uf"]],
           "listas": lists[s["uf"]]} for s in shapes["states"]]

totals = [n for n, in con.execute("SELECT total_oficial FROM fct_local_mes WHERE local_id = 'BR' ORDER BY mes").fetchall()]

out = {"meses": months, "modelos": [[m, b, int(c)] for m, b, c in models], "w": shapes["w"], "h": shapes["h"], "estados": states,
       "brasil": {"uf": "BR", "nome": "Brasil", "listas": lists["BR"], "totais": totals}}
path = ROOT / "app" / "explorar" / "dados.json"
path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(path.stat().st_size, "bytes")
