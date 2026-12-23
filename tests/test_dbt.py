"""Tests of the dbt project with synthetic data (no network, no Fenabrave files).

A check that always passes proves nothing: each case in CODE_ERRORS and DATA_ERRORS puts one error back and requires
the build to fail on the expected check.

Run: pip install -r requirements-dbt.txt && python -m pytest -q tests/test_dbt.py
"""
import json
import os
import random
import shutil
import subprocess
import sys
from pathlib import Path

import pandas as pd
import pytest

duckdb = pytest.importorskip("duckdb")
pytest.importorskip("dbt.adapters.duckdb")
ROOT = Path(__file__).resolve().parents[1]
UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split()
MONTHS = ["2025-01-01", "2025-02-01", "2025-03-01"]
GOLD = "models/gold/"

# name: (file, right text, wrong text, check that must fail)
CODE_ERRORS = {
    "outside the top 20 becomes zero": (
        GOLD + "fct_modelo_mes.sql", "    r.emplacamentos,", "    coalesce(r.emplacamentos, 0)::INTEGER AS emplacamentos,",
        "assert_fora_do_top20_nao_e_zero"),
    "short list treated as a full one": (
        GOLD + "fct_modelo_mes.sql", "AND c.situacao = 'completa' THEN c.ultimo_valor", "THEN c.ultimo_valor",
        "assert_fora_do_top20_nao_e_zero"),
    "states averaged instead of added": (
        GOLD + "fct_modelo_brasil.sql", "sum(f.emplacamentos)", "avg(f.emplacamentos)", "assert_soma_dos_estados_e_piso"),
    "cities added on top of the states": (
        GOLD + "fct_modelo_brasil.sql", "l.nivel = 'estado'", "l.nivel <> 'pais'", "assert_soma_dos_estados_e_piso"),
}


def drop_state(b):
    edit(b, lambda d: d[d.local != "SP"])


def repeat_list(b):
    edit(b, lambda d: pd.concat([d, d[d.local == "SP"]]))


def cut_list(b):
    edit(b, lambda d: d[~((d.local == "SP") & (d.posicao > 12))])


def inflate_list(b):
    edit(b, lambda d: d.assign(emplacamentos=d.emplacamentos.where(d.local != "AC", d.emplacamentos * 3)))


def unknown_model(b):
    edit(b, lambda d: d.assign(modelo=d.modelo.replace("M01", "NOVO")))


def inflate_city(b):
    edit(b, lambda d: d.assign(emplacamentos=d.emplacamentos.where(d.local != "SP-Santos", d.emplacamentos * 9)))


def lose_total(b):
    t = pd.read_csv(b / "totais.csv")
    t[~((t.local == "RR") & (t.mes == MONTHS[-1]))].to_csv(b / "totais.csv", index=False)


DATA_ERRORS = {
    "state not collected": (drop_state, "assert_todas_as_consultas_vieram"),
    "list collected twice": (repeat_list, "assert_posicoes_em_ordem"),
    "state list cut in the middle": (cut_list, "assert_lista_de_estado_completa"),
    "list larger than the official total": (inflate_list, "assert_lista_nao_passa_do_total"),
    "new model without a brand": (unknown_model, "assert_modelo_tem_montadora"),
    "city larger than its state": (inflate_city, "assert_cidade_cabe_no_estado"),
    "official total missing for a state": (lose_total, "assert_estados_fecham_com_brasil"),
}


def edit(bronze, change):
    f = bronze / "top20" / f"{MONTHS[-1][:7]}.csv"
    change(pd.read_csv(f)).to_csv(f, index=False)


def write_bronze(folder, months=MONTHS):
    """27 states with 30 models each; the lists keep only 20, as Fenabrave does. One city has a short list."""
    rng = random.Random(7)
    (folder / "top20").mkdir(parents=True)
    models = [f"M{i:02d}" for i in range(1, 31)]
    totals = []
    for m in MONTHS:
        rows, country = [], dict.fromkeys(models, 0)
        for uf in UFS:
            cars = {x: rng.randint(20, 400) for x in models} | {"M01": 900}
            for x, n in cars.items():
                country[x] += n
            lists = {uf: cars}
            if uf == "SP":
                lists["SP-Santos"] = {x: n // 2 for x, n in cars.items()}
                lists["SP-Pequena"] = {x: 2 for x in models[MONTHS.index(m):5]}
            for place, c in lists.items():
                totals.append((m, place, sum(c.values())))
                rows += top20(m, place, c)
        totals.append((m, "BR", sum(country.values())))
        rows += top20(m, "BR", country)
        if m in months:
            pd.DataFrame(rows, columns=["mes", "local", "posicao", "modelo", "emplacamentos"]).to_csv(
                folder / "top20" / f"{m[:7]}.csv", index=False)
    pd.DataFrame(totals, columns=["mes", "local", "total"]).to_csv(folder / "totais.csv", index=False)
    pd.DataFrame({"modelo": models, "montadora": "Marca", "chinesa": False}).to_csv(folder / "modelos.csv", index=False)
    places = [("BR", "pais", None, "Brasil")] + [(u, "estado", u, u) for u in UFS]
    places += [("SP-Santos", "cidade", "SP", "Santos"), ("SP-Pequena", "cidade", "SP", "Pequena")]
    pd.DataFrame(places, columns=["local", "nivel", "uf", "nome"]).assign(
        regiao=None, capital=False, populacao_2022=None).to_csv(folder / "locais.csv", index=False)


def top20(month, place, cars):
    best = sorted(cars.items(), key=lambda c: (-c[1], c[0]))[:20]
    return [(month, place, i, model, n) for i, (model, n) in enumerate(best, 1)]


def build(tmp, bronze, change=None, last_month=MONTHS[-1], name="w"):
    """Runs dbt build on a copy of the project; returns (failed checks, database path)."""
    project = tmp / f"dbt_{name}"
    shutil.copytree(ROOT / "dbt", project, ignore=shutil.ignore_patterns("target", "logs"))
    if change:
        file, right, wrong = change
        text = (project / file).read_text(encoding="utf-8")
        assert right in text, f"{file} changed: update the case in CODE_ERRORS"
        (project / file).write_text(text.replace(right, wrong, 1), encoding="utf-8")
    db = tmp / f"{name}.duckdb"
    args = json.dumps({"bronze": bronze.as_posix(), "last_month": last_month})
    run = subprocess.run(
        [sys.executable, "-m", "dbt.cli.main", "build", "--project-dir", project, "--profiles-dir", project, "--vars", args],
        env=os.environ | {"DUCKDB_PATH": str(db), "DBT_SEND_ANONYMOUS_USAGE_STATS": "false"}, capture_output=True, text=True)
    results = project / "target" / "run_results.json"
    assert results.exists(), run.stdout[-3000:]
    bad = [r["unique_id"].split(".")[2] for r in json.loads(results.read_text())["results"] if r["status"] in ("fail", "error")]
    return bad, db


def rows(db, sql):
    with duckdb.connect(str(db), read_only=True) as con:
        return con.execute(sql).fetchall()


@pytest.fixture
def bronze(tmp_path):
    write_bronze(tmp_path / "bronze")
    return tmp_path / "bronze"


def test_right_project_passes(tmp_path, bronze):
    bad, db = build(tmp_path, bronze)
    assert bad == []
    kinds = {k for k, in rows(db, "SELECT DISTINCT situacao FROM fct_modelo_mes")}
    assert kinds == {"no_top20", "fora_do_top20", "nao_listado"}


def test_new_month_only_adds(tmp_path):
    """The rehearsal for the next edition: add one file, and the months already published stay the same."""
    write_bronze(tmp_path / "before", MONTHS[:2])
    write_bronze(tmp_path / "after")
    bad, old = build(tmp_path, tmp_path / "before", last_month=MONTHS[1], name="old")
    assert bad == []
    bad, new = build(tmp_path, tmp_path / "after", name="new")
    assert bad == []
    for sql in ("SELECT * FROM fct_modelo_mes WHERE emplacamentos IS NOT NULL AND mes < DATE '2025-03-01' ORDER BY ALL",
                "SELECT * FROM fct_local_mes WHERE mes < DATE '2025-03-01' ORDER BY ALL"):
        assert rows(old, sql) == rows(new, sql)


@pytest.mark.parametrize("case", CODE_ERRORS)
def test_code_error_is_caught(tmp_path, bronze, case):
    *change, check = CODE_ERRORS[case]
    assert check in build(tmp_path, bronze, change)[0]


@pytest.mark.parametrize("case", DATA_ERRORS)
def test_data_error_is_caught(tmp_path, bronze, case):
    spoil, check = DATA_ERRORS[case]
    spoil(bronze)
    assert check in build(tmp_path, bronze)[0]
