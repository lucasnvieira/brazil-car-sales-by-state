"""Coerência do relatório publicado: app/data.js, os números escritos à mão nas páginas e no
README, as imagens que os scripts pedem e os elementos que eles procuram no HTML.

Os gráficos leem o data.js, mas o texto foi escrito à mão em quatro lugares (página em
português, página em inglês e as duas partes do README). Estes testes calculam cada número a
partir do data.js e procuram o número formatado no texto. Se o data.js for regerado e o texto
não for revisto, eles falham.
"""
import ast
import json
import math
import re
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parent.parent
APP = RAIZ / "app"
MESES_PT = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro",
            "outubro", "novembro", "dezembro"]
MESES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
            "October", "November", "December"]


def ler_data_js():
    texto = (APP / "data.js").read_text(encoding="utf-8")
    m = re.fullmatch(r"window\.FENABRAVE = (.*);\n", texto, re.S)
    assert m, "app/data.js mudou de formato"
    return json.loads(m.group(1))


def texto_corrido(html):
    """Tira as tags e junta os espaços, para achar frases que têm links no meio."""
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html))


def meia_para_cima(v):
    return math.floor(v + 0.5)


def br(v, casas=1):
    return f"{v:.{casas}f}".replace(".", ",")


def milhar_br(n):
    return f"{n:,}".replace(",", ".")


D = ler_data_js()
HTML_PT = (APP / "index.html").read_text(encoding="utf-8")
HTML_EN = (APP / "en" / "index.html").read_text(encoding="utf-8")
README = (RAIZ / "README.md").read_text(encoding="utf-8")
TXT_PT, TXT_EN = texto_corrido(HTML_PT), texto_corrido(HTML_EN)
CAP = {c["uf"]: c for c in D["capitals"]}
FROTA = {f["uf"]: {m["model"]: m for m in f["models"]} for f in D["fleet"]}
ULTIMO = D["months"][-1]
PRIMEIRO = D["months"][0]


# "nov/2026" e "Nov 2026", como aparecem nos destaques e no README
MES_PT = f"{MESES_PT[int(ULTIMO['month'][5:]) - 1][:3]}/{ULTIMO['month'][:4]}"
MES_EN = f"{MESES_EN[int(ULTIMO['month'][5:]) - 1][:3]} {ULTIMO['month'][:4]}"


def mes_extenso(mes, nomes):
    ano, m = mes.split("-")
    return f"{nomes[int(m) - 1]} {'de ' if nomes is MESES_PT else ''}{ano}"


# ---------- estrutura do data.js ----------

def test_meses_consecutivos_e_27_lideres_por_mes():
    meses = [m["month"] for m in D["months"]]
    assert meses[0] == "2025-01" and len(meses) >= 23
    for a, b in zip(meses, meses[1:]):
        ya, ma = map(int, a.split("-"))
        yb, mb = map(int, b.split("-"))
        assert (yb, mb) == ((ya, ma + 1) if ma < 12 else (ya + 1, 1)), (a, b)
    for m in D["months"]:
        assert sum(m["counts"].values()) == 27, m["month"]
        assert len(m["models"]) == 27, m["month"]
        # BYD e Geely são chinesas; "chinese" também conta as chinesas que caem em "Outras"
        assert m["counts"]["BYD"] + m["counts"]["Geely"] <= m["chinese"] <= 27, m["month"]


def test_marcas_iguais_as_do_script():
    arvore = ast.parse((RAIZ / "analysis" / "build_data.py").read_text(encoding="utf-8"))
    brands = next(ast.literal_eval(n.value) for n in arvore.body
                  if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") == "BRANDS")
    assert D["brands"] == brands
    for m in D["months"]:
        assert list(m["counts"]) == brands + ["Outras"]


def test_capitais_sem_df_ordenadas_e_fatias_conferem():
    caps = D["capitals"]
    assert len(caps) == 26 and "DF" not in CAP
    dif = [c["reg"] - c["pop"] for c in caps]
    assert all(a >= b - 0.1 for a, b in zip(dif, dif[1:])), "fora da ordem da diferença"
    for c in caps:
        assert c["reg"] == round(c["regAbs"] / c["stateAbs"] * 100, 1), c["uf"]
        assert 0 < c["pop"] <= 100 and 0 < c["reg"] <= 100


def test_frota_fatias_conferem_com_as_unidades():
    for f in D["fleet"]:
        assert f["pop"] == CAP[f["uf"]]["pop"]
        assert len(f["models"]) == 8
        # A ordem segue o total do ano no estado, que não vai para o data.js: o "state" de cada
        # modelo soma só os meses em comum com a capital. A ordem é conferida no test_build_data.py.
        for m in f["models"]:
            assert 0 <= m["capital"] <= m["state"], m["model"]
            assert m["share"] == round(m["capital"] / m["state"] * 100, 1), m["model"]


def test_mapa_corrida_e_lideres_falam_do_mesmo_mes():
    assert D["map"]["month"] == D["race"]["month"] == ULTIMO["month"]
    mapa = {s["uf"]: s for s in D["map"]["states"]}
    assert len(mapa) == 27
    for uf, s in mapa.items():
        assert s["model"] == ULTIMO["models"][uf], uf
        assert s["brand"] == (s["maker"] if s["maker"] in D["brands"] else "Outras"), uf
    # cada carro da corrida lidera exatamente os estados em que aparece como líder no mapa
    for c in D["race"]["cars"]:
        assert c["ufs"] == sorted(uf for uf, s in mapa.items() if s["model"] == c["model"]), c["model"]
    assert sorted(uf for c in D["race"]["cars"] for uf in c["ufs"]) == sorted(mapa)


def test_corrida_ordem_e_fatias():
    carros = D["race"]["cars"]
    chave = [(-len(c["ufs"]), -(c["units"] or 0)) for c in carros]
    assert chave == sorted(chave)
    estados = D["race"]["states"]
    total = sum(s["units"] for s in estados.values())
    assert len(estados) == 27
    for c in carros:
        assert c["share"] == round(sum(estados[uf]["units"] for uf in c["ufs"]) / total * 100, 1)
        assert c["image"] == c["model"].replace(" ", "_")
        assert (c["units"] is None) == (c["rank"] is None)
        assert c["unitsLed"] <= (c["units"] or math.inf)


# ---------- números escritos à mão ----------

def destaques_em_portugues():
    mg, pr = CAP["MG"], CAP["PR"]
    yield "HTML_PT", f'<p class="tile-valor">{ULTIMO["chinese"]} <small>de 27</small></p>'
    yield "HTML_PT", f'Em jan/2025, eram</p><p class="tile-valor">{PRIMEIRO["chinese"]}</p>'
    yield "HTML_PT", f'emplacados em BH, jan–{MES_PT}</p><p class="tile-valor">{br(mg["reg"])}<small>%</small>'
    yield "HTML_PT", f'população de Minas</p><p class="tile-valor">{br(mg["pop"])}<small>%</small>'
    yield "TXT_PT", (f"BH emplacou {br(mg['reg'])}% dos carros de Minas Gerais, com {br(mg['pop'])}% da população do estado. "
            f"Curitiba emplacou {br(pr['reg'])}% dos carros do Paraná, com {br(pr['pop'])}% da população.")


def destaques_em_ingles():
    mg, pr = CAP["MG"], CAP["PR"]
    yield "HTML_EN", f'<p class="tile-valor">{ULTIMO["chinese"]} <small>of 27</small></p>'
    yield "HTML_EN", f'In Jan 2025, there were</p><p class="tile-valor">{PRIMEIRO["chinese"]}</p>'
    yield "HTML_EN", f'Belo Horizonte, Jan–{MES_EN}</p><p class="tile-valor">{mg["reg"]:.1f}<small>%</small>'
    yield "HTML_EN", f'state population</p><p class="tile-valor">{mg["pop"]:.1f}<small>%</small>'
    yield "TXT_EN", (f"Belo Horizonte registered {mg['reg']:.1f}% of the cars of Minas Gerais, with {mg['pop']:.1f}% of the "
            f"state's population. Curitiba registered {pr['reg']:.1f}% of the cars of Paraná, with "
            f"{pr['pop']:.1f}% of the population.")


def readme():
    mg, pr = CAP["MG"], CAP["PR"]
    a, b = PRIMEIRO["chinese"], ULTIMO["chinese"]
    yield "README", f"| {a} em jan/2025, {b} de 27 em {MES_PT} |"
    yield "README", f"| {br(mg['reg'])}%, com {br(mg['pop'])}% da população do estado |"
    yield "README", f"| {br(pr['reg'])}%, com {br(pr['pop'])}% da população do estado |"
    yield "README", f"| {a} in Jan/2025, {b} of 27 in {MES_EN.replace(' ', '/')} |"
    yield "README", f"| {mg['reg']:.1f}%, with {mg['pop']:.1f}% of the state's population |"
    yield "README", f"| {pr['reg']:.1f}%, with {pr['pop']:.1f}% of the state's population |"


def chinesas():
    vw = max(D["months"], key=lambda m: m["counts"]["VW"])
    virada = next(m for m in D["months"] if m["counts"]["BYD"] >= 10)
    dolphin = next(c for c in D["race"]["cars"] if c["model"] == "DOLPHIN MINI")
    yield "TXT_PT", (f"A Volkswagen chegou a liderar {vw['counts']['VW']} dos 27 estados em "
            f"{mes_extenso(vw['month'], MESES_PT)}.")
    yield "TXT_PT", (f"A virada veio em {mes_extenso(virada['month'], MESES_PT)}, quando a BYD passou a liderar "
            f"{virada['counts']['BYD']} estados.")
    yield "TXT_PT", (f"marcas chinesas lideravam {ULTIMO['chinese']} estados, {len(dolphin['ufs'])} deles com o "
            "BYD Dolphin Mini.")
    yield "TXT_EN", (f"Volkswagen led as many as {vw['counts']['VW']} of the 27 states in "
            f"{mes_extenso(vw['month'], MESES_EN)}.")
    yield "TXT_EN", (f"The turn came in {mes_extenso(virada['month'], MESES_EN)}, when BYD led "
            f"{virada['counts']['BYD']} states.")
    yield "TXT_EN", f"Chinese brands led {ULTIMO['chinese']} states, {len(dolphin['ufs'])} of them with the BYD Dolphin Mini."


def conferencias_bh_e_curitiba():
    estados = D["race"]["states"]
    total = sum(s["units"] for s in estados.values())
    mg, sp = estados["MG"]["units"], estados["SP"]["units"]
    argo = sum(m["models"]["MG"] == "ARGO" for m in D["months"])
    n = len(D["months"])
    bh = [m["share"] for m in FROTA["MG"].values()]
    cwb = FROTA["PR"]
    outros = [cwb[m]["share"] for m in ("ONIX", "POLO", "TERA", "T CROSS")]
    lo, hi = meia_para_cima(min(outros)), meia_para_cima(max(outros))
    kwid_en = f"{cwb['KWID']['share']:.1f}"  # o texto cita o Kwid com uma casa decimal
    kwid_pt = kwid_en.replace(".", ",")

    yield "TXT_PT", f"({milhar_br(mg)} contra {milhar_br(sp)})"
    yield "TXT_PT", f"dos 27 estados somam {milhar_br(total)},"
    yield "TXT_PT", f"liderou Minas em {argo} dos {n} meses."
    yield "TXT_PT", f"tiveram de {meia_para_cima(min(bh))}% a {meia_para_cima(max(bh))}% das unidades emplacadas em BH."
    yield "TXT_PT", f"o Renault Kwid, líder do Paraná, chega a {kwid_pt}%, enquanto Onix, Polo, Tera e T-Cross ficam entre {lo}% e {hi}%."

    yield "TXT_EN", f"({mg:,} against {sp:,})"
    yield "TXT_PT", f"para {milhar_br(CAP['PR']['stateAbs'])} (jan–{MES_PT})"
    yield "TXT_EN", f"to {CAP['PR']['stateAbs']:,} (Jan–{MES_EN})"
    yield "TXT_EN", f"the 27 states add up to {total:,},"
    yield "TXT_EN", f"led Minas Gerais in {argo} of the {n} months."
    yield "TXT_EN", f"in Minas Gerais, {meia_para_cima(min(bh))}% to {meia_para_cima(max(bh))}% of the units"
    yield "TXT_EN", f"the Renault Kwid, Paraná's leader, reaches {kwid_en}%, while the Onix, Polo, Tera and T-Cross stay between {lo}% and {hi}%."
    # o Polo do ranking nacional é o mesmo número citado nas conferências
    polo = next(c for c in D["race"]["cars"] if c["model"] == "POLO")
    yield "TXT_PT", f"O Polo somado nos 27 estados dá {milhar_br(polo['units'])}"
    yield "TXT_EN", f"The Polo summed over the 27 states gives {polo['units']:,}"


# Uma linha por frase errada, para revisar o texto depois de uma atualização dos dados.
TEXTOS = {"HTML_PT": ("app/index.html", HTML_PT), "TXT_PT": ("app/index.html", TXT_PT), "HTML_EN": ("app/en/index.html", HTML_EN),
          "TXT_EN": ("app/en/index.html", TXT_EN), "README": ("README.md", README)}
FRASES = [f for gera in (destaques_em_portugues, destaques_em_ingles, readme, chinesas, conferencias_bh_e_curitiba) for f in gera()]


@pytest.mark.parametrize("onde,frase", FRASES, ids=range(len(FRASES)))
def test_frase_confere_com_os_numeros(onde, frase):
    arquivo, texto = TEXTOS[onde]
    if frase not in texto:
        pytest.fail(f"{arquivo} deveria dizer: {frase}", pytrace=False)


# ---------- imagens e elementos que os scripts usam ----------

def test_imagens_pedidas_pelo_mapa_e_pela_corrida_existem():
    faltando = []
    for s in D["map"]["states"]:  # app.js: logos/<montadora>.png
        if not (APP / "logos" / f"{s['maker']}.png").is_file():
            faltando.append(f"logos/{s['maker']}.png")
    corrida = APP / "corrida"
    for c in D["race"]["cars"]:  # corrida.js: carros/<imagem>.webp e logos/<montadora>.webp
        for rel in (f"carros/{c['image']}.webp", f"logos/{c['maker']}.webp"):
            if not (corrida / rel).is_file():
                faltando.append(f"corrida/{rel}")
    for uf in D["race"]["states"]:
        if not (corrida / "bandeiras" / f"{uf}.webp").is_file():
            faltando.append(f"corrida/bandeiras/{uf}.webp")
    for rel in ("placa_curta.webp", "bandeira.webp"):
        if not (corrida / rel).is_file():
            faltando.append(f"corrida/{rel}")
    assert not faltando, faltando


@pytest.mark.parametrize("html,prefixo,base,painel", [(HTML_PT, "", "corrida/", "explorar"), (HTML_EN, "../", "../corrida/", "en/explore")])
def test_html_tem_o_que_os_scripts_procuram(html, prefixo, base, painel):
    scripts = re.findall(r'<script src="([^"]+)"></script>', html)
    assert scripts == [f"{prefixo}{s}" for s in ("data.js", "app.js", "corrida.js", "explorar/abrir.js", "lang.js")]
    for ident in ("mapa-capa", "liderancas", "capitais", "frotas", "corrida", "corrida-dialogo", "corrida-titulo", "explorar-dialogo"):
        assert f'id="{ident}"' in html, ident
    assert f'data-base="{base}"' in html and f'data-base="{prefixo}explorar/"' in html
    links = re.findall(r'class="[^"]*explorar-abrir"[^>]*href="([^"]+)"', html)
    assert links and set(links) == {painel.split("/")[-1] + "/"}, links
    # quem entra direto no endereço do dashboard é levado ao relatório, que o abre
    assert 'location.replace("../#explorar")' in (APP / painel / "index.html").read_text(encoding="utf-8")
    assert "explorar-fechar" in html
    for classe in ("tema", "corrida-abrir", "corrida-abrir-topo", "corrida-fechar", "corrida-movel",
                   "corrida-movel-legenda", "corrida-nota", "corrida-figura", "de-novo"):
        assert re.search(rf'class="[^"]*\b{classe}\b', html), classe
    assert 'data-volta="1"' in html and 'data-volta="2"' in html and "<figcaption" in html


def test_paginas_pt_e_en_tem_as_mesmas_secoes_e_se_apontam():
    # lang.js leva o leitor para a mesma seção na outra língua
    ids = lambda h: re.findall(r'<section[^>]* id="([^"]+)"', h)
    assert ids(HTML_PT) == ids(HTML_EN) and len(ids(HTML_PT)) >= 9
    assert '<html lang="pt-BR">' in HTML_PT and '<html lang="en">' in HTML_EN
    assert '<a class="idioma" href="en/" hreflang="en"' in HTML_PT
    assert '<a class="idioma" href="../" hreflang="pt-BR"' in HTML_EN


@pytest.mark.parametrize("pagina", ["index.html", "explorar/index.html", "en/index.html", "en/explore/index.html"])
def test_imagem_de_previa(pagina):
    """A prévia do link (og:image) aponta para um PNG que existe em app/, em 1200x630, e a descrição dela é do último mês."""
    base = "https://lucasnvieira.github.io/brazil-car-sales-by-state/"
    html = (APP / pagina).read_text(encoding="utf-8")
    url = re.search(r'<meta property="og:image" content="([^"]+)">', html).group(1)
    assert url.startswith(base)
    png = (APP / url.removeprefix(base)).read_bytes()
    assert (int.from_bytes(png[16:20], "big"), int.from_bytes(png[20:24], "big")) == (1200, 630)
    frase = (f"in {mes_extenso(ULTIMO['month'], MESES_EN)}. Chinese brands lead {ULTIMO['chinese']} of 27." if pagina.startswith("en/")
             else f"em {mes_extenso(ULTIMO['month'], MESES_PT)}. Marcas chinesas lideram {ULTIMO['chinese']} de 27.")
    if frase not in html:
        pytest.fail(f"app/{pagina}: refaça a imagem de prévia e a descrição dela, que deveria dizer: {frase}", pytrace=False)
