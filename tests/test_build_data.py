"""Testes de analysis/build_data.py com uma base sintética.

O script grava sempre em app/data.js ao lado dele. Por isso cada teste copia o script e o
contorno dos estados para uma pasta temporária e roda a cópia, sem tocar no app/data.js real.
Os números da base são inventados e pequenos, para que cada resultado esperado dê para
conferir de cabeça.
"""
import json
import math
import re
import shutil
import subprocess
import sys
from pathlib import Path

import duckdb
import pandas as pd
import pytest

RAIZ = Path(__file__).resolve().parent.parent
SCRIPT = RAIZ / "analysis" / "build_data.py"
GEOJSON = RAIZ / "analysis" / "ibge_uf_minima.geojson"

# Posição do logo, da âncora e tamanho do disco por estado (só o último mês entra no mapa).
COORD = {
    "MG": dict(lat_logo=-18.5, lon_logo=-44.5, lat_ancora=-18.5, lon_ancora=-44.5, tam_logo=90000, externo="Não"),
    "PR": dict(lat_logo=-24.6, lon_logo=-51.5, lat_ancora=-24.6, lon_ancora=-51.5, tam_logo=90000, externo="Não"),
    "SP": dict(lat_logo=-22.2, lon_logo=-48.7, lat_ancora=-22.2, lon_ancora=-48.7, tam_logo=40000, externo="Não"),
    "DF": dict(lat_logo=-15.8, lon_logo=-40.0, lat_ancora=-15.8, lon_ancora=-47.9, tam_logo=10000, externo="Sim"),
}
CHINESAS = {"BYD", "GWM"}

# (ano, mês, uf, posição, montadora, modelo, emplacamentos)
ESTADO_TOP20 = [
    (2025, 12, "MG", 1, "Fiat", "ARGO", 1000), (2025, 12, "MG", 2, "VW", "POLO", 500),
    (2025, 12, "PR", 1, "Renault", "KWID", 400), (2025, 12, "PR", 2, "VW", "POLO", 300),
    (2025, 12, "SP", 1, "VW", "POLO", 900), (2025, 12, "SP", 2, "BYD", "DOLPHIN MINI", 800),
    (2025, 12, "DF", 1, "GWM", "HAVAL H6", 200), (2025, 12, "DF", 2, "VW", "POLO", 150),
    (2026, 1, "MG", 1, "Fiat", "ARGO", 1100), (2026, 1, "MG", 2, "VW", "POLO", 600),
    (2026, 1, "MG", 3, "Chevrolet", "TRACKER", 100),
    (2026, 1, "PR", 1, "Renault", "KWID", 420), (2026, 1, "PR", 2, "Chevrolet", "TRACKER", 200),
    (2026, 1, "SP", 1, "BYD", "DOLPHIN MINI", 950), (2026, 1, "SP", 2, "VW", "POLO", 940),
    (2026, 1, "DF", 1, "BYD", "DOLPHIN MINI", 210), (2026, 1, "DF", 2, "GWM", "HAVAL H6", 190),
    (2026, 2, "MG", 1, "Fiat", "ARGO", 1200), (2026, 2, "MG", 2, "VW", "POLO", 700),
    (2026, 2, "MG", 3, "Chevrolet", "TRACKER", 120),
    (2026, 2, "PR", 1, "VW", "POLO", 450), (2026, 2, "PR", 2, "Renault", "KWID", 430),
    (2026, 2, "PR", 3, "Chevrolet", "TRACKER", 220),
    (2026, 2, "SP", 1, "BYD", "DOLPHIN MINI", 1000), (2026, 2, "SP", 2, "VW", "POLO", 990),
    (2026, 2, "DF", 1, "BYD", "DOLPHIN MINI", 220), (2026, 2, "DF", 2, "VW", "POLO", 100),
]

# (ano, mês, cidade, modelo, emplacamentos). O Tracker só entra no top 20 de BH em fevereiro.
CIDADE_TOP20 = [
    (2025, 12, "Belo Horizonte", "ARGO", 900),
    (2026, 1, "Belo Horizonte", "ARGO", 1000), (2026, 1, "Belo Horizonte", "POLO", 500),
    (2026, 2, "Belo Horizonte", "ARGO", 1100), (2026, 2, "Belo Horizonte", "POLO", 600),
    (2026, 2, "Belo Horizonte", "TRACKER", 100),
    (2026, 1, "Curitiba", "KWID", 400), (2026, 1, "Curitiba", "TRACKER", 150),
    (2026, 2, "Curitiba", "KWID", 410), (2026, 2, "Curitiba", "POLO", 300),
    (2026, 2, "Curitiba", "TRACKER", 160),
    (2026, 2, "Campinas", "POLO", 50),
]

CIDADES = {c: f"{uf}-{c}" for uf, c in [("MG", "Belo Horizonte"), ("PR", "Curitiba"), ("SP", "Campinas"), ("SP", "São Paulo")]}

CAPITAL_ANO = [
    # uf, capital, carros da capital, carros do estado, população da capital, população do estado
    ("MG", "Belo Horizonte", 800, 1000, 2000, 20000),
    ("PR", "Curitiba", 300, 500, 1500, 10000),
    ("SP", "São Paulo", 333, 1000, 11000, 44000),
]

BRASIL_TOP20 = [
    # ano, mês, posição, modelo, emplacamentos
    (2026, 1, 1, "DOLPHIN MINI", 9999),
    (2026, 2, 1, "POLO", 5000), (2026, 2, 2, "ARGO", 4000), (2026, 2, 3, "KWID", 3000),
]

ESTADO_TOTAIS = [
    ("MG", "Minas Gerais", 2000), ("PR", "Paraná", 1000),
    ("SP", "São Paulo", 3000), ("DF", "Distrito Federal", 500),
]


def base(caminho, estado_top20=ESTADO_TOP20, cidade_top20=CIDADE_TOP20):
    """As tabelas da camada gold que o script lê, só com as colunas de que ele precisa."""
    listas, modelos = [], {}
    for ano, mes, uf, pos, montadora, modelo, n in estado_top20:
        modelos[modelo] = montadora
        listas.append((f"{ano}-{mes:02d}-01", uf, pos, modelo, n))
    for i, (ano, mes, cidade, modelo, n) in enumerate(cidade_top20):
        listas.append((f"{ano}-{mes:02d}-01", CIDADES[cidade], i, modelo, n))
    for ano, mes, pos, modelo, n in BRASIL_TOP20:
        listas.append((f"{ano}-{mes:02d}-01", "BR", pos, modelo, n))
    gold = {
        "fct_modelo_mes": pd.DataFrame([(*linha, "no_top20") for linha in listas] + [("2026-02-01", "MG", None, "KWID", None, "sem_dado")],
                                       columns=["mes", "local_id", "posicao", "modelo", "emplacamentos", "situacao"]),
        "dim_modelo": pd.DataFrame([(m, b, b in CHINESAS) for m, b in modelos.items()], columns=["modelo", "montadora", "chinesa"]),
        "dim_local": pd.DataFrame([("BR", "pais", "Brasil", None)] + [(uf, "estado", nome, uf) for uf, nome, _ in ESTADO_TOTAIS]
                                  + [(local, "cidade", nome, local[:2]) for nome, local in CIDADES.items()],
                                  columns=["local_id", "nivel", "nome", "uf"]),
        "fct_local_mes": pd.DataFrame([(mes, uf, n if mes == "2026-02-01" else n * 9) for mes in ("2026-01-01", "2026-02-01")
                                       for uf, _, n in ESTADO_TOTAIS], columns=["mes", "local_id", "total_oficial"]),
        "fct_capital_ano": pd.DataFrame(
            [(ano, f"{uf}-{capital}", carros, no_estado, (carros if ano == 2026 else 1) / no_estado, pop / pop_estado) for ano in (2025, 2026)
             for uf, capital, carros, no_estado, pop, pop_estado in CAPITAL_ANO],
            columns=["ano", "local_id", "autos_capital", "autos_estado", "fatia_autos", "fatia_populacao"]),
    }
    with duckdb.connect(str(caminho)) as con:
        for nome, tabela in gold.items():
            con.register("tabela", tabela)
            datas = " REPLACE (mes::DATE AS mes)" if "mes" in tabela else ""
            con.execute(f"CREATE TABLE {nome} AS SELECT *{datas} FROM tabela")


def rodar(pasta, **kw):
    """Copia o script para pasta/analysis, roda com uma base sintética e devolve (dados, saída)."""
    (pasta / "analysis").mkdir()
    (pasta / "app").mkdir()
    shutil.copy(SCRIPT, pasta / "analysis" / "build_data.py")
    shutil.copy(GEOJSON, pasta / "analysis" / GEOJSON.name)
    (pasta / "reference").mkdir()
    pd.DataFrame([dict(uf=uf, **c) for uf, c in COORD.items()]).to_csv(pasta / "reference" / "logos_mapa.csv", index=False)
    gold = pasta / "fenabrave.duckdb"
    base(gold, **kw)
    r = subprocess.run([sys.executable, str(pasta / "analysis" / "build_data.py"), str(gold)],
                       cwd=pasta, capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr
    texto = (pasta / "app" / "data.js").read_text(encoding="utf-8")
    m = re.fullmatch(r"window\.FENABRAVE = (.*);\n", texto, re.S)
    assert m, texto[:80]
    return json.loads(m.group(1)), texto, r.stdout


@pytest.fixture(scope="module")
def saida(tmp_path_factory):
    return rodar(tmp_path_factory.mktemp("build"))


@pytest.fixture(scope="module")
def dados(saida):
    return saida[0]


def test_grava_data_js_como_js_com_acentos_e_resumo(saida):
    dados, texto, stdout = saida
    assert texto.startswith("window.FENABRAVE = {")
    assert "Paraná" in texto  # ensure_ascii=False: acentos ficam legíveis
    assert set(dados) == {"months", "capitals", "brands", "fleet", "map", "race"}
    assert dados["brands"] == ["VW", "BYD", "Hyundai", "Fiat", "Chevrolet", "Toyota", "Geely", "Renault"]
    assert stdout.strip().endswith("3 months, 3 capitals")


def test_meses_em_ordem_e_contagem_de_lideres(dados):
    meses = dados["months"]
    assert [m["month"] for m in meses] == ["2025-12", "2026-01", "2026-02"]
    for m in meses:
        assert sum(m["counts"].values()) == 4  # cada estado tem exatamente um líder
        assert list(m["counts"]) == dados["brands"] + ["Outras"]
    dez, jan, fev = meses
    # GWM está fora das 8 marcas: conta em "Outras" e também como chinesa
    assert dez["counts"]["Outras"] == 1 and dez["chinese"] == 1
    assert dez["models"] == {"MG": "ARGO", "PR": "KWID", "SP": "POLO", "DF": "HAVAL H6"}
    assert jan["counts"]["BYD"] == 2 and jan["chinese"] == 2
    assert fev["counts"] == {"VW": 1, "BYD": 2, "Hyundai": 0, "Fiat": 1, "Chevrolet": 0, "Toyota": 0,
                             "Geely": 0, "Renault": 0, "Outras": 0}


def test_capitais_do_ano_mais_recente_ordenadas_pela_diferenca(dados):
    caps = dados["capitals"]
    assert [c["uf"] for c in caps] == ["MG", "PR", "SP"]  # 70, 45 e 8,3 pontos
    mg, pr, sp = caps
    assert (mg["reg"], mg["pop"], mg["regAbs"], mg["stateAbs"]) == (80.0, 10.0, 800, 1000)
    assert (pr["reg"], pr["pop"]) == (60.0, 15.0)
    assert (sp["capital"], sp["reg"], sp["pop"]) == ("São Paulo", 33.3, 25.0)


def test_frota_soma_so_o_ano_mais_recente_e_pega_os_mais_vendidos_do_estado(dados):
    mg, pr = dados["fleet"]
    assert (mg["uf"], mg["capital"], mg["pop"]) == ("MG", "Belo Horizonte", 10.0)
    assert (pr["uf"], pr["capital"], pr["pop"]) == ("PR", "Curitiba", 15.0)
    # dez/2025 fica de fora dos dois lados (estado e capital); do Tracker de MG só entra fevereiro (abaixo)
    assert [(m["model"], m["state"], m["capital"]) for m in mg["models"]] == [
        ("ARGO", 2300, 2100), ("POLO", 1300, 1100), ("TRACKER", 120, 100)]
    assert [m["model"] for m in pr["models"]] == ["KWID", "POLO", "TRACKER"]
    assert [m["share"] for m in pr["models"]] == [95.3, 66.7, 73.8]


def test_frota_soma_so_meses_em_que_o_modelo_esta_nas_duas_listas(dados):
    # O Tracker está no top 20 de MG em janeiro (100) e fevereiro (120), mas no de BH só em
    # fevereiro (100). Como diz a legenda, só fevereiro entra: 100 de 120.
    tracker = dados["fleet"][0]["models"][2]
    assert (tracker["state"], tracker["capital"], tracker["share"]) == (120, 100, round(100 / 120 * 100, 1))


def test_frota_ordena_pelo_total_do_ano_no_estado(tmp_path):
    # Sem o Kwid de Curitiba em janeiro, só fevereiro entra na fatia dele (410 de 430), e o número
    # mostrado fica abaixo do Polo (450). A ordem segue o total do ano no estado: 850 do Kwid.
    cidades = [c for c in CIDADE_TOP20 if c[:4] != (2026, 1, "Curitiba", "KWID")]
    pr = rodar(tmp_path, cidade_top20=cidades)[0]["fleet"][1]
    assert [(m["model"], m["state"], m["capital"]) for m in pr["models"]] == [
        ("KWID", 430, 410), ("POLO", 450, 300), ("TRACKER", 420, 310)]
    assert pr["models"][0]["share"] == round(410 / 430 * 100, 1)


def test_mapa_usa_o_ultimo_mes_e_mantem_norte_para_cima(dados):
    mapa = dados["map"]
    assert mapa["month"] == "2026-02" and mapa["w"] == 500
    assert 300 < mapa["h"] < 700  # o Brasil é quase tão alto quanto largo
    est = {s["uf"]: s for s in mapa["states"]}
    assert set(est) == {"MG", "PR", "SP", "DF"}
    assert {uf: (s["brand"], s["maker"], s["model"], s["units"]) for uf, s in est.items()} == {
        "MG": ("Fiat", "Fiat", "ARGO", 1200), "PR": ("VW", "VW", "POLO", 450),
        "SP": ("BYD", "BYD", "DOLPHIN MINI", 1000), "DF": ("BYD", "BYD", "DOLPHIN MINI", 220)}
    # norte para cima e oeste à esquerda
    assert est["MG"]["y"] < est["SP"]["y"] < est["PR"]["y"]
    assert est["PR"]["x"] < est["SP"]["x"] < est["MG"]["x"] < est["DF"]["x"]
    # só o DF tem disco no mar, ligado por uma linha à âncora
    assert [uf for uf, s in est.items() if s["ext"]] == ["DF"]
    assert est["DF"]["ax"] < est["DF"]["x"]


def test_mapa_contornos_dentro_do_quadro(dados):
    mapa = dados["map"]
    for s in mapa["states"]:
        assert re.fullmatch(r"(M[-0-9.,L]+Z)+", s["d"]), s["uf"]
        nums = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", s["d"])]
        xs, ys = nums[0::2], nums[1::2]
        assert -0.5 <= min(xs) and max(xs) <= mapa["w"] + 0.5
        assert -0.5 <= min(ys) and max(ys) <= mapa["h"] + 0.5


def test_mapa_raio_do_disco_em_km(dados):
    # tam_logo é o raio em km ao quadrado; na projeção de Mercator, 1 km ocupa mais espaço perto
    # dos polos. MG e PR têm o mesmo tam_logo, então a razão dos raios é cos(lat PR) / cos(lat MG).
    est = {s["uf"]: s for s in dados["map"]["states"]}
    razao = est["MG"]["r"] / est["PR"]["r"]
    assert razao == pytest.approx(math.cos(math.radians(-24.6)) / math.cos(math.radians(-18.5)), abs=0.01)
    # e o raio cresce com a raiz de tam_logo: SP tem 40000 (200 km) contra 90000 (300 km) em MG
    assert est["SP"]["r"] < est["MG"]["r"]


def test_corrida_ordem_fatias_e_fora_do_top20_nacional(dados):
    corrida = dados["race"]
    assert corrida["month"] == "2026-02"
    carros = corrida["cars"]
    # mais estados primeiro; no empate, mais emplacamentos no país
    assert [c["model"] for c in carros] == ["DOLPHIN MINI", "POLO", "ARGO"]
    dm, polo, argo = carros
    assert dm == {"model": "DOLPHIN MINI", "maker": "BYD", "ufs": ["DF", "SP"], "units": None, "rank": None,
                  "share": 53.8, "top20": 2, "unitsLed": 1220, "image": "DOLPHIN_MINI"}
    assert (polo["units"], polo["rank"], polo["share"], polo["top20"], polo["unitsLed"]) == (5000, 1, 15.4, 4, 450)
    assert (argo["units"], argo["rank"], argo["share"], argo["top20"], argo["unitsLed"]) == (4000, 2, 30.8, 1, 1200)
    assert corrida["states"]["PR"] == {"name": "Paraná", "units": 1000}
    assert sum(s["units"] for s in corrida["states"].values()) == 6500


def test_nao_mexe_no_app_data_js_real(saida):
    # o teste roda uma cópia; o data.js versionado continua com todos os meses publicados
    texto = (RAIZ / "app" / "data.js").read_text(encoding="utf-8")
    assert '"month": "2025-01"' in texto and '"month": "2026-11"' in texto
