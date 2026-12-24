"""Coerência do dashboard: os arquivos de números entre si, com o data.js do relatório e com as imagens que ele pede."""
import csv
import gzip
import json
import re
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parent.parent
APP = RAIZ / "app"
PASTA = APP / "explorar"
P = json.loads((PASTA / "dados.json").read_text(encoding="utf-8"))
PONTOS = json.loads((PASTA / "cidades.json").read_text(encoding="utf-8"))   # todas as cidades: ponto no mapa e líder de cada mês
CAPITAIS = json.loads((PASTA / "capitais.json").read_text(encoding="utf-8"))
CIDADES = [c for f in sorted((PASTA / "cidades").glob("*.json")) for c in json.loads(f.read_text(encoding="utf-8"))]
_js = (APP / "data.js").read_text(encoding="utf-8")
D = json.JSONDecoder().raw_decode(_js[_js.index("{"):])[0]
MESES = range(len(P["meses"]))
ESTADOS = {e["uf"]: e for e in P["estados"]}
LUGARES = [P["brasil"], *P["estados"], *CIDADES]


def lista(lugar, mes):
    """{modelo: emplacamentos} na ordem do ranking; vazio se não houve lista."""
    pares = lugar["listas"][mes] or []
    return dict(zip(pares[::2], pares[1::2]))


def arquivo(nome):
    return re.sub("[^A-Z0-9]", "_", nome)


# ---------- listas ----------

@pytest.mark.parametrize("lugar", LUGARES, ids=lambda e: e.get("id") or e["uf"])
def test_cada_lista_tem_ate_20_modelos_em_ordem(lugar):
    assert len(lugar["listas"]) == len(P["meses"])
    for k in MESES:
        valores = list(lista(lugar, k).values())
        assert len(lugar["listas"][k] or []) == 2 * len(valores), "modelo repetido"
        assert len(valores) <= 20 and valores == sorted(valores, reverse=True) and all(v > 0 for v in valores), P["meses"][k]


def test_mesmos_meses_e_lideres_do_relatorio():
    assert P["meses"] == [m["month"] for m in D["months"]]
    for k, m in enumerate(D["months"]):
        lideres = {uf: P["modelos"][e["listas"][k][0]] for uf, e in ESTADOS.items()}
        assert {uf: x[0] for uf, x in lideres.items()} == m["models"], m["month"]
        assert sum(x[2] for x in lideres.values()) == m["chinese"], m["month"]


def test_cidade_nunca_passa_do_estado():
    for c in CIDADES:
        for k in MESES:
            no_estado = lista(ESTADOS[c["uf"]], k)
            assert all(n <= no_estado.get(m, n) for m, n in lista(c, k).items()), (c["id"], P["meses"][k])


def test_cidades_sem_repeticao_e_com_as_27_capitais():
    assert len({c["id"] for c in CIDADES}) == len(CIDADES) >= 100
    assert sorted(c["uf"] for c in PONTOS if c.get("capital")) == sorted(ESTADOS)


def test_os_arquivos_das_cidades_dizem_a_mesma_coisa():
    por_id = {c["id"]: c for c in CIDADES}
    assert {f.stem for f in (PASTA / "cidades").glob("*.json")} == set(ESTADOS)
    assert sorted(p["id"] for p in PONTOS) == sorted(por_id)
    for p in PONTOS:
        listas = por_id[p["id"]]["listas"]
        assert p["lider"] == [l[0] if l else None for l in listas], p["id"]
        assert p.get("empates", []) == [k for k in MESES if len(listas[k] or []) > 2 and listas[k][1] == listas[k][3]], p["id"]
    for c in CAPITAIS:
        assert {k: v for k, v in c.items() if k not in ("pop", "anos")} == por_id[c["id"]]


def test_cada_cidade_cai_dentro_do_seu_estado_no_mapa():
    for c in PONTOS:
        coordenadas = [tuple(map(float, xy.split(","))) for xy in re.findall(r"-?[\d.]+,-?[\d.]+", ESTADOS[c["uf"]]["d"])]
        xs, ys = zip(*coordenadas)
        assert min(xs) - 1 <= c["x"] <= max(xs) + 1 and min(ys) - 1 <= c["y"] <= max(ys) + 1, c["id"]


# ---------- indicadores ----------

@pytest.mark.parametrize("lugar", LUGARES, ids=lambda e: e.get("id") or e["uf"])
def test_indicadores_refeitos_a_partir_das_listas(lugar):
    # O dbt calcula uma vez e o dashboard só mostra. Aqui, a mesma conta sai das listas que o leitor vê ao lado do cartão.
    ind = lugar["ind"]
    somas = [sum(lista(lugar, k).values()) for k in MESES]
    for k in MESES:
        l, onde = lista(lugar, k), (lugar["nome"], P["meses"][k])
        assert (ind["soma"][k] or 0) == somas[k], onde
        if not l:
            assert ind["lider"][k] is ind["chinesas"][k] is None, onde
            continue
        assert ind["lider"][k] == pytest.approx(max(l.values()) / somas[k] * 100, abs=0.051), onde
        assert ind["chinesas"][k] == pytest.approx(sum(n for m, n in l.items() if P["modelos"][m][2]) / somas[k] * 100, abs=0.051), onde
        if k < 12 or not somas[k - 12]:
            assert ind["ano"][k] is None, onde
        else:
            assert P["meses"][k][5:] == P["meses"][k - 12][5:]
            assert ind["ano"][k] == pytest.approx((somas[k] / somas[k - 12] - 1) * 100, abs=0.051), onde
        total = lugar.get("totais", {}).get(str(k))
        assert total is None or somas[k] <= total, onde


def test_indicadores_iguais_aos_do_tableau_publicado():
    # Lidos no painel do Tableau Public em 24/12/2026. A folga cobre as revisões de um ou dois carros que a Fenabrave faz.
    k = P["meses"].index("2026-11")
    sp, bh = ESTADOS["SP"]["ind"], next(c for c in CIDADES if c["id"] == "MG-Belo Horizonte")["ind"]
    assert (sp["soma"][k], sp["ano"][k], sp["lider"][k], sp["chinesas"][k]) == pytest.approx((28989, 9.3, 10.3, 25.3), rel=0.002, abs=0.1)
    assert bh["soma"][k] == pytest.approx(41809, rel=0.002)


def test_todo_cartao_tem_nome_e_explicacao_nas_duas_linguas():
    js = (PASTA / "painel.js").read_text(encoding="utf-8")
    usados = set(re.findall(r'^  \w+: \["(\w+)", \(', js, re.M)) | set(re.findall(r'definicao\("(\w+)"\)', js))
    assert usados == set(P["indicadores"])
    for textos in P["indicadores"].values():
        assert sorted(textos) == ["en", "pt"] and all(len(t) == 2 and all(t) for t in textos.values())


def test_csv_dos_indicadores_igual_ao_dashboard():
    with (APP / "base" / "indicadores.csv").open(encoding="utf-8", newline="") as f:
        linhas = {(l["local_id"], l["mes"]): l for l in csv.DictReader(f)}
    assert len(linhas) == len(LUGARES) * len(P["meses"])
    for e in LUGARES:
        for k, mes in enumerate(P["meses"]):
            linha = linhas[e.get("id") or e["uf"], mes]
            assert (int(linha["soma_lista"]) if linha["soma_lista"] else None) == e["ind"]["soma"][k], (e["nome"], mes)


# ---------- regiões ----------

def test_regioes_somam_o_pais():
    assert len(P["regioes"]) == 5
    assert sum(r["pop"] for r in P["regioes"]) == pytest.approx(100, abs=0.3)
    for k in MESES:
        assert sum(r["fatias"][k] for r in P["regioes"]) == pytest.approx(100, abs=0.06), P["meses"][k]
        # o boletim traz a fatia com duas casas, então a soma pode errar por 0,005% do país em cada região
        assert sum(r["totais"][k] for r in P["regioes"]) == pytest.approx(P["brasil"]["totais"][str(k)], rel=0.00026), P["meses"][k]


@pytest.mark.parametrize("regiao", P["regioes"], ids=lambda r: r["nome"])
def test_numero_da_regiao_e_exato_ou_um_piso(regiao):
    # Refeito a partir das listas dos estados. Positivo: todos os estados listam o modelo e o número é a soma.
    # Negativo: algum estado o deixou de fora, e a soma do que se sabe é o menor valor possível.
    ufs = [e for e in P["estados"] if e["regiao"] == regiao["nome"]]
    for k in MESES:
        for modelo, n in lista(regiao, k).items():
            nos_estados = [lista(e, k).get(modelo) for e in ufs]
            soma = sum(v or 0 for v in nos_estados)
            assert abs(n) >= soma, (P["meses"][k], P["modelos"][modelo][0])
            if None not in nos_estados:
                assert n == soma, (P["meses"][k], P["modelos"][modelo][0])


def test_lider_incerto_sempre_diz_quem_pode_estar_na_frente():
    for r in P["regioes"]:
        for k, (rival, maximo) in ((int(k), v) for k, v in r["rivais"].items()):
            numeros = [abs(n) for n in lista(r, k).values()]
            assert rival != r["listas"][k][0] and maximo >= numeros[0], (r["nome"], P["meses"][k])


# ---------- capitais ----------

def test_capitais_iguais_as_do_relatorio():
    ultimo = str(max(int(m[:4]) for m in P["meses"]))
    fatias = {c["uf"]: (c["anos"][ultimo][1], c["pop"]) for c in CAPITAIS}
    assert fatias == {c["uf"]: (c["reg"], c["pop"]) for c in D["capitals"]}
    for c in CAPITAIS:
        for ano, (ate, fatia) in c["anos"].items():
            # o título da aba diz que, em toda capital, a fatia dos carros supera a da população
            assert ate in P["meses"] and ate.startswith(ano) and c["pop"] < fatia < 100, c["id"]


# ---------- imagens ----------

def test_miniatura_de_todo_top_3_do_brasil_dos_estados_e_das_regioes():
    top3 = {P["modelos"][i][0] for e in [P["brasil"], *P["estados"], *P["regioes"]] for lista in e["listas"] for i in lista[:6:2]}
    faltando = [m for m in sorted(top3) if not (PASTA / "carros" / f"{arquivo(m)}.webp").is_file()]
    assert not faltando, faltando


def test_o_dashboard_so_pede_a_miniatura_que_existe():
    for modelo, _, _, tem_foto in P["modelos"]:
        assert bool(tem_foto) == (PASTA / "carros" / f"{arquivo(modelo)}.webp").is_file(), modelo


def test_logo_de_toda_marca_que_lidera():
    js = (PASTA / "painel.js").read_text(encoding="utf-8")
    com_logo = set(json.loads(re.search(r"COM_LOGO = new Set\((\[.*?\])\)", js).group(1)))
    marcas = lambda lugares: [P["modelos"][l[0]][1] for e in lugares for l in e["listas"] if l]
    lideres = set(marcas([P["brasil"], *P["estados"], *P["regioes"], *CAPITAIS]))
    assert lideres <= com_logo, lideres - com_logo
    # Em cidade menor, uma marca rara pode liderar por um mês e aparece como um círculo cinza. Muitas assim pedem uma logo nova.
    nas_cidades = marcas(CIDADES)
    assert sum(m not in com_logo for m in nas_cidades) / len(nas_cidades) < 0.02
    pastas = {f.stem for f in (PASTA / "logos").iterdir()}
    assert {b.replace("ë", "e").replace(" ", "_") for b in com_logo} <= pastas


def test_toda_miniatura_tem_credito_e_todo_lugar_tem_bandeira():
    creditos = re.findall(r"\[([^\]]+)\]\(https://commons\.wikimedia\.org/", (RAIZ / "README.md").read_text(encoding="utf-8"))
    assert {arquivo(m) for m in creditos} == {f.stem for f in (PASTA / "carros").iterdir()}
    assert {f.stem for f in (PASTA / "bandeiras").iterdir()} == set(ESTADOS) | {"BR"}


# ---------- o que o texto diz sobre a base ----------

def test_numeros_do_texto_sobre_a_base():
    pt, en = ((APP / p).read_text(encoding="utf-8") for p in ("index.html", "en/index.html"))
    locais = (RAIZ / "reference" / "locais.csv").read_text(encoding="utf-8").count("\n") - 1
    meses, posicoes = len(P["meses"]), sum(len(l or []) // 2 for e in LUGARES for l in e["listas"])
    casos = len(P["regioes"]) * meses
    incertos = sum(len(r["rivais"]) for r in P["regioes"])
    por_extenso = [t.split()[incertos - 1] if 1 <= incertos <= 12 else str(incertos) for t in (
        "um dois três quatro cinco seis sete oito nove dez onze doze", "one two three four five six seven eight nine ten eleven twelve")]
    capitais = [c["anos"] for c in CAPITAIS]
    em_sp = sum(c["uf"] == "SP" for c in CIDADES)
    assert locais == len(LUGARES)
    for texto, frases in (
            (pt, [f"{locais} lugares × {meses} meses", f"{posicoes:,} posições em {meses} meses".replace(",", "."), f"5 regiões × {meses} meses",
                  f"Nos {meses} meses, o líder da região é certo em {casos - incertos} de {casos} casos. Nos outros {por_extenso[0]},", f"as {em_sp} cidades de São Paulo", f"{len(capitais)} capitais × {len(capitais[0])} anos",
                  f"<span>{len(list((RAIZ / 'dbt/models/gold').glob('*.sql')))} tabelas</span>"]),
            (en, [f"{locais} places × {meses} months", f"{posicoes:,} positions in {meses} months", f"5 regions × {meses} months",
                  f"Over the {meses} months, the leader of the region is certain in {casos - incertos} of {casos} cases. In the other {por_extenso[1]},", f"the {em_sp} cities of São Paulo", f"{len(capitais)} capitals × {len(capitais[0])} years",
                  f"<span>{len(list((RAIZ / 'dbt/models/gold').glob('*.sql')))} tables</span>"])):
        for frase in frases:
            assert frase in texto, frase


def test_documentacao_da_base_tem_todas_as_tabelas_e_nenhum_caminho_local():
    pagina = (APP / "base" / "index.html").read_text(encoding="utf-8")
    assert '"send_anonymous_usage_stats":false' in pagina   # a página do dbt traz um medidor de visitas: fica desligado
    for sql in (RAIZ / "dbt" / "models").rglob("*.sql"):
        assert f'"model.fenabrave.{sql.stem}"' in pagina, f"{sql.stem}: run python analysis/export_docs.py"
    assert not re.search(r"/(home|tmp|mnt|Users|root)/|[A-Z]:\\\\Users", pagina)


# ---------- peso ----------

@pytest.mark.parametrize("arquivos,limite_kb", [
    (("painel.js", "painel.css", "dados.json"), 150), (("capitais.json",), 50), (("cidades.json", "cidades/SP.json"), 50)])
def test_o_dashboard_continua_leve(arquivos, limite_kb):
    # Comprimido, como o GitHub Pages entrega. O primeiro grupo é o que chega ao abrir; os outros, só quando a aba pede.
    kb = sum(len(gzip.compress((PASTA / a).read_bytes(), 6)) for a in arquivos) / 1024
    assert kb <= limite_kb, f"{kb:.0f} KB"
