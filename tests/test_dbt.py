"""Tests of the dbt project with synthetic data (no network, no Fenabrave files).

A check that always passes proves nothing: each case in CODE_ERRORS and DATA_ERRORS puts one error back and requires
the build to fail on the expected check.

Run: pip install -r requirements-dev.txt && python -m pytest -q tests/test_dbt.py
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
REGIONS = {"Norte": "AC AM AP PA RO RR TO", "Nordeste": "AL BA CE MA PB PE PI RN SE", "Centro-Oeste": "DF GO MS MT",
           "Sudeste": "ES MG RJ SP", "Sul": "PR RS SC"}
REGION = {uf: region for region, ufs in REGIONS.items() for uf in ufs.split()}
MONTHS = ["2025-01-01", "2025-02-01", "2025-03-01"]
GOLD = "models/gold/"
SILVER = "models/silver/"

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
    "region floor without the gap": (
        SILVER + "regiao_modelo.sql", "(listados + least(folga,", "(listados + least(0,", "assert_limites_da_regiao"),
    "whole national gap given to every region": (
        SILVER + "regiao_modelo.sql", "- (folga_no_pais - folga)", "", "assert_limites_da_regiao"),
    "share of the month before": (
        GOLD + "fct_regiao_mes.sql", "b.mes = r.mes AND b.local_id = 'BR'",
        "b.mes = r.mes - INTERVAL 1 MONTH AND b.local_id = 'BR'", "assert_regiao_bate_com_estados"),
    "capital against the month instead of the year": (
        GOLD + "fct_capital_ano.sql", "LEFT JOIN {{ ref('stg_acumulados') }} e ON e.local_id = c.uf AND e.ate_mes = c.ate_mes",
        "LEFT JOIN {{ ref('stg_totais') }} e ON e.local_id = c.uf AND e.mes = c.ate_mes", "assert_capital_cabe_no_estado"),
    "change in one year against the month before": (
        GOLD + "fct_local_mes.sql", "c.mes - INTERVAL 1 YEAR", "c.mes - INTERVAL 1 MONTH", "assert_indicadores_batem_com_a_lista"),
    "Chinese share of the official total": (
        GOLD + "fct_local_mes.sql", "coalesce(n.soma, 0) / c.soma_lista", "coalesce(n.soma, 0) / t.total", "assert_indicadores_batem_com_a_lista"),
    "tie for the lead looked for in the third place": (
        GOLD + "fct_local_mes.sql", "s.posicao = 2", "s.posicao = 3", "assert_indicadores_batem_com_a_lista"),
}


def drop_state(b):
    edit(b, lambda d: d[d.local != "SP"])
    edit(b, lambda d: d[d.local != "SP"], "coletas")


def repeat_list(b):
    edit(b, lambda d: pd.concat([d, d[d.local == "SP"]]))


def cut_list(b):
    edit(b, lambda d: d[~((d.local == "SP") & (d.posicao > 12))])
    edit(b, lambda d: d.assign(modelos=d.modelos.where(d.local != "SP", 12)), "coletas")  # as if the page itself came short


def cut_city_list(b):
    edit(b, lambda d: d[~((d.local == "SP-Santos") & (d.posicao > 12))])


def hole_in_history(b):
    for name in ("top20", "coletas"):
        edit(b, lambda d: d[d.local != "SP-Pequena"], name, MONTHS[1])


def inflate_list(b):
    edit(b, lambda d: d.assign(emplacamentos=d.emplacamentos.where(d.local != "AC", d.emplacamentos * 3)))


def unknown_model(b):
    edit(b, lambda d: d.assign(modelo=d.modelo.replace("M01", "NOVO")))


def inflate_city(b):
    edit(b, lambda d: d.assign(emplacamentos=d.emplacamentos.where(d.local != "SP-Santos", d.emplacamentos * 9)))


def lose_total(b):
    t = pd.read_csv(b / "totais.csv")
    t[~((t.local == "RR") & (t.mes == MONTHS[-1]))].to_csv(b / "totais.csv", index=False)


def edit_file(b, name, change):
    change(pd.read_csv(b / f"{name}.csv")).to_csv(b / f"{name}.csv", index=False)


def lose_region(b):
    edit_file(b, "regioes", lambda d: d[~((d.regiao == "Norte") & (d.mes == MONTHS[1]))])


def swap_regions(b):
    edit_file(b, "regioes", lambda d: d.assign(regiao=d.regiao.replace({"Norte": "Sul", "Sul": "Norte"})))


def lose_capital(b):
    edit_file(b, "acumulados", lambda d: d[d.local != "SP-Santos"])


def national_list_from_another_month(b):
    """The three national numbers of the month before: the floors and ceilings of the regions no longer hold them."""
    before = pd.read_csv(b / "top20" / f"{MONTHS[1][:7]}.csv")
    edit(b, lambda d: pd.concat([d[d.local != "BR"], before[before.local == "BR"].assign(mes=MONTHS[2])]))


DATA_ERRORS = {
    "region missing in one month": (lose_region, "assert_regioes_fecham"),
    "regions swapped when reading the bulletin": (swap_regions, "assert_regiao_bate_com_estados"),
    "capital not collected": (lose_capital, "assert_capital_cabe_no_estado"),
    "national list of another month": (national_list_from_another_month, "assert_limites_da_regiao"),
    "state not collected": (drop_state, "assert_todas_as_consultas_vieram"),
    "list collected twice": (repeat_list, "assert_posicoes_em_ordem"),
    "state list cut in the middle": (cut_list, "assert_lista_de_estado_completa"),
    "city list cut in the middle": (cut_city_list, "assert_lista_chegou_inteira"),
    "city skipped in one month": (hole_in_history, "assert_todas_as_consultas_vieram"),
    "list larger than the official total": (inflate_list, "assert_lista_nao_passa_do_total"),
    "new model without a brand": (unknown_model, "assert_modelo_tem_montadora"),
    "city larger than its state": (inflate_city, "assert_cidade_cabe_no_estado"),
    "official total missing for a state": (lose_total, "assert_estados_fecham_com_brasil"),
}


def edit(bronze, change, name="top20", month=MONTHS[-1]):
    f = bronze / name / f"{month[:7]}.csv"
    change(pd.read_csv(f)).to_csv(f, index=False)


def write_bronze(folder, months=MONTHS):
    """27 states with 30 models each; the lists keep only 20, as Fenabrave does. One city has a short list."""
    rng = random.Random(7)
    for name in ("top20", "coletas"):
        (folder / name).mkdir(parents=True)
    models = [f"M{i:02d}" for i in range(1, 31)]
    totals, truth, year, year_to_date = [], [], {}, []
    for m in MONTHS:
        rows, asked, country = [], [], dict.fromkeys(models, 0)
        for uf in UFS:
            cars = {x: rng.randint(20, 400) for x in models} | {"M01": 900}
            for x, n in cars.items():
                country[x] += n
                truth.append((m, REGION[uf], x, n))
            lists = {uf: cars}
            if uf == "SP":
                lists["SP-Santos"] = {x: n // 2 for x, n in cars.items()}
                lists["SP-Pequena"] = {x: 2 for x in models[MONTHS.index(m) * 3 // 2:5]}  # tied for the lead; only two models in March
                lists["SP-Vazia"] = {"M01": 1} if m == MONTHS[0] else {}  # one car in January, none after that
            for place, c in lists.items():
                totals.append((m, place, sum(c.values())))
                year[place] = year.get(place, 0) + sum(c.values())
                if m == MONTHS[-1] and len(c) >= 20:
                    year_to_date.append((m, place, year[place]))
                rows += top20(m, place, c)
                asked.append((m, place, min(len(c), 20)))
        totals.append((m, "BR", sum(country.values())))
        rows += top20(m, "BR", country)
        asked.append((m, "BR", 20))
        if m in months:
            pd.DataFrame(asked, columns=["mes", "local", "modelos"]).assign(coletado_em="2025-04-02T12:00:00+00:00").to_csv(
                folder / "coletas" / f"{m[:7]}.csv", index=False)
            pd.DataFrame(rows, columns=["mes", "local", "posicao", "modelo", "emplacamentos"]).to_csv(
                folder / "top20" / f"{m[:7]}.csv", index=False)
    pd.DataFrame(totals, columns=["mes", "local", "total"]).to_csv(folder / "totais.csv", index=False)
    pd.DataFrame(year_to_date, columns=["mes", "local", "total"]).to_csv(folder / "acumulados.csv", index=False)
    # What Fenabrave does not publish: the tests compare it with the floors and ceilings that the base gives.
    truth = pd.DataFrame(truth, columns=["mes", "regiao", "modelo", "n"]).groupby(["mes", "regiao", "modelo"], as_index=False).n.sum()
    truth.to_csv(folder / "verdade.csv", index=False)
    by_region = truth.groupby(["mes", "regiao"]).n.sum()
    (by_region / by_region.groupby("mes").transform("sum") * 100).round(2).rename("participacao").reset_index().to_csv(
        folder / "regioes.csv", index=False)
    pd.DataFrame({"modelo": models, "montadora": "Marca", "chinesa": [k % 3 == 0 for k in range(len(models))]}).to_csv(folder / "modelos.csv", index=False)
    places = [("BR", "pais", None, "Brasil", None, False, None)] + [(u, "estado", u, u, REGION[u], False, 1000000) for u in UFS]
    places += [("SP-Santos", "cidade", "SP", "Santos", "Sudeste", True, 400000), ("SP-Pequena", "cidade", "SP", "Pequena", "Sudeste", False, 9000),
               ("SP-Vazia", "cidade", "SP", "Vazia", "Sudeste", False, 900)]
    pd.DataFrame(places, columns=["local", "nivel", "uf", "nome", "regiao", "capital", "populacao_2022"]).assign(
        desde=MONTHS[0][:7], longitude=None, latitude=None).to_csv(folder / "locais.csv", index=False)


def top20(month, place, cars):
    best = sorted(cars.items(), key=lambda c: (-c[1], c[0]))[:20]
    return [(month, place, i, model, n) for i, (model, n) in enumerate(best, 1)]


def build(tmp, bronze, change=None, last_month=None, name="w"):
    """Runs dbt build on a copy of the project; returns (failed checks, database path)."""
    project = tmp / f"dbt_{name}"
    shutil.copytree(ROOT / "dbt", project, ignore=shutil.ignore_patterns("target", "logs"))
    if change:
        file, right, wrong = change
        text = (project / file).read_text(encoding="utf-8")
        assert right in text, f"{file} changed: update the case in CODE_ERRORS"
        (project / file).write_text(text.replace(right, wrong, 1), encoding="utf-8")
    db = tmp / f"{name}.duckdb"
    args = json.dumps({"bronze": bronze.as_posix(), "reference": bronze.as_posix()} | ({"last_month": last_month} if last_month else {}))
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
    # The report and the README say how many checks there are.
    results = json.loads((tmp_path / "dbt_w" / "target" / "run_results.json").read_text())["results"]
    checks = sum(r["unique_id"].startswith("test.") for r in results)
    for page, sentence in (("app/index.html", f"<strong>{checks} testes</strong>"), ("app/en/index.html", f"<strong>{checks} tests</strong>"),
                           ("README.md", f"com {checks} testes"), ("README.md", f"{checks} tests")):
        assert sentence in (ROOT / page).read_text(encoding="utf-8"), (page, sentence)


def test_the_truth_of_each_region_is_inside_its_limits(tmp_path, bronze):
    """The lists hide 10 of the 30 models of each state. Whatever they hide, the real number of the region has to fit."""
    bad, db = build(tmp_path, bronze)
    assert bad == []
    sql = (f"SELECT count(*), count(*) FILTER (n NOT BETWEEN minimo AND maximo), count(*) FILTER (minimo = maximo AND n <> minimo), "
           f"count(*) FILTER (minimo = maximo) FROM regiao_modelo JOIN read_csv('{(bronze / 'verdade.csv').as_posix()}') USING (mes, regiao, modelo)")
    (total, outside, wrong_exact, exact), = rows(db, sql)
    assert total == 3 * 5 * 30 and outside == wrong_exact == 0 and exact >= 15  # M01 is in every list
    certain = f"""SELECT count(*) FROM fct_regiao_mes f WHERE lider_certo AND lider <> (
        SELECT arg_max(modelo, n) FROM read_csv('{(bronze / 'verdade.csv').as_posix()}') v WHERE v.mes = f.mes AND v.regiao = f.regiao)"""
    assert rows(db, certain) == [(0,)]


def test_a_month_without_cars_is_not_a_hole(tmp_path, bronze):
    """The site says 'Sem Participação' for a small town: that is an answer, and it stays apart from a list never collected."""
    bad, db = build(tmp_path, bronze)
    assert bad == []
    assert rows(db, "SELECT situacao_lista, lider FROM fct_local_mes WHERE local_id = 'SP-Vazia' ORDER BY mes") == [
        ("curta", "M01"), ("vazia", None), ("vazia", None)]


def test_a_place_can_start_later_than_the_others(tmp_path, bronze):
    """More years for the states do not ask for the same years of every city."""
    places = pd.read_csv(bronze / "locais.csv")
    places.loc[places.local == "SP-Santos", "desde"] = MONTHS[1][:7]
    places.to_csv(bronze / "locais.csv", index=False)
    for name in ("top20", "coletas"):
        edit(bronze, lambda d: d[d.local != "SP-Santos"], name, MONTHS[0])
    bad, db = build(tmp_path, bronze)
    assert bad == []
    assert rows(db, "SELECT count(*) FROM fct_local_mes WHERE local_id = 'SP-Santos'") == [(2,)]


def test_new_month_only_adds(tmp_path):
    """The rehearsal for the next edition: add one file, and the months already published stay the same."""
    write_bronze(tmp_path / "before", MONTHS[:2])
    write_bronze(tmp_path / "after")
    bad, old = build(tmp_path, tmp_path / "before", name="old")
    assert bad == []
    bad, new = build(tmp_path, tmp_path / "after", name="new")
    assert bad == []
    for sql in ("SELECT * FROM fct_modelo_mes WHERE emplacamentos IS NOT NULL AND mes < DATE '2025-03-01' ORDER BY ALL",
                "SELECT * FROM fct_local_mes WHERE mes < DATE '2025-03-01' ORDER BY ALL"):
        assert rows(old, sql) == rows(new, sql)
    bad, back = build(tmp_path, tmp_path / "after", last_month=MONTHS[1], name="back")
    assert bad == []
    assert rows(old, "SELECT * FROM fct_local_mes ORDER BY ALL") == rows(back, "SELECT * FROM fct_local_mes ORDER BY ALL")


@pytest.mark.parametrize("case", CODE_ERRORS)
def test_code_error_is_caught(tmp_path, bronze, case):
    *change, check = CODE_ERRORS[case]
    assert check in build(tmp_path, bronze, change)[0]


@pytest.mark.parametrize("case", DATA_ERRORS)
def test_data_error_is_caught(tmp_path, bronze, case):
    spoil, check = DATA_ERRORS[case]
    spoil(bronze)
    assert check in build(tmp_path, bronze)[0]
