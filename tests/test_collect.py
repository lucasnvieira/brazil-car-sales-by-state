"""Tests of the collector against a small local server that imitates Fenabrave's pages (no network).

The server also misbehaves on purpose: the real site answers 200 to misspelled places and to the month still open, so each
trap here is one the collector has to notice.

Run: python -m pytest -q tests/test_collect.py
"""
import csv
import json
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "collect"))
import bulletin  # noqa: E402
import fenabrave as fb  # noqa: E402

UFS = {"SP": "São Paulo", "MG": "Minas Gerais"}
LATEST = "2026-11"


def ranking_page(state, city, month, rows):
    year, number = month.split("-")
    title = f"{fb.MONTHS_PT[int(number) - 1].capitalize()}/{year}"
    body = "".join(f"<div id='linha'><div id='marca' class='x'><span title='m'>{m}</span></div><div id='val'> {n:,} </div></div>"
                   .replace(",", ".") for m, n in rows)
    place = f"UF:({state})" + (f"CAPITAL: ({city})" if city else "")
    return (f"<html><script>var a = 'MAIS VENDIDOS EM Maio/1999';</script><h1>MAIS VENDIDOS EM {title}</h1>"
            f"<p>FILTRO SELECIONADO:{title} SEGMENTO: {place}</p>{body or 'Sem Participação'}</html>").encode()


def regional_page(state, city, now, before, year_ago):
    place = f"UF:({state})" + (f"CAPITAL: ({city})" if city else "")
    return (f"<p>FILTRO SELECIONADO:Dados Referentes à: {place}</p><table>Segmentos 2026 2025 Variação % Part. % Acumul. "
            "Nov (A) Out (B) Acumul. (C) Nov (D) Acumul. (E) (A/B) (A/D) (C/E) 2026 2025 "
            f"(A)Auto {now:,} {before:,} 525.746 {year_ago:,} 397.198 19,12</table>".replace(",", ".")).encode("cp1252")


def shares(i, number):
    """Made-up shares of the regions in the month i of `number`: the North loses to the South what it gains, month by month."""
    away = number - 1 - i
    return [4.23 + away / 10, 13.51, 8.3, 54.69, 19.27 - away / 10]


def bulletin_pages(month, total=95500, brands=None, north_inside=()):
    """Text of the pages as pypdf gives them: the North comes after the axis, except in the months of `north_inside`."""
    year, number = month[:4], int(month[5:])
    name = bulletin.LONG[number - 1]
    written = [[f"{v:.2f}".replace(".", ",") for v in shares(i, number)] for i in range(number)]
    chart = "".join("".join(v + "\n" for v in values[i not in north_inside:]) + bulletin.SHORT[i].capitalize() + "\n"
                    for i, values in enumerate(written))
    axis = " ".join(values[0] for i, values in enumerate(written) if i not in north_inside)
    brands = brands or {f"M{i:02d}": "MARCA" for i in range(1, 21)}
    ranking = "".join(f" {i}º {b}/{m} {9000 - i:,}  \n".replace(",", ".") for i, (m, b) in enumerate(brands.items(), 1))
    return [f"Resumo Mensal {name.capitalize()} de {year}\n  A) Autos {total:,} 94.100 2.153.878 95.200 1.785.722     6,64\n".replace(",", "."),
            f"Emplacamento / Regiões até {name.capitalize()}/{year}\n{chart}AUTOMÓVEIS\n100\n0\n{axis}\n8,49\n17,02\nJan\nCOMERCIAIS LEVES",
            f"Ranking dos emplacamentos em {name.capitalize()}/{year}\nAUTOMÓVEIS\n{ranking}COMERCIAIS LEVES\n 1º FIAT/STRADA 9  \n",
            f"Ranking dos emplacamentos acumulados até {name.capitalize()}/{year}\nAUTOMÓVEIS\n{ranking}COMERCIAIS LEVES\n"]


def pdf(pages):
    return b"%PDF-1.5 " + json.dumps(pages).encode() + b" %%EOF"


@pytest.fixture(autouse=True)
def pages_without_pypdf(monkeypatch):
    monkeypatch.setattr(bulletin, "pages", lambda body: json.loads(body[9:-6]))


class Fenabrave:
    """What the fake site knows, and the faults it is told to have."""

    def __init__(self):
        self.asked, self.faults, self.factor, self.connections, self.drops = [], {}, 1, 0, False
        self.bulletins = {}  # month: pages, when a test needs its own
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), self.handler())
        threading.Thread(target=self.server.serve_forever, args=(0.01,), daemon=True).start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def rows(self, state, city, month):
        if state not in ("", *map(fb.without_accents, UFS.values())) or city not in ("", "Santos", "Belo Horizonte"):
            return []  # a misspelled name looks exactly like a place without cars
        size = 7 if city == "Santos" else 20
        return [(f"M{i:02d}", (3000 - 90 * i - len(state)) * self.factor) for i in range(1, size + 1)]

    def handler(self):
        site = self

        class Handler(BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def setup(self):
                super().setup()
                site.connections += 1

            def do_POST(self):
                year = self.rfile.read(int(self.headers["Content-Length"])).decode().removeprefix("ano=")
                site.asked.append(("names", year, ""))
                blocks = [{"data": f"{year}-{m:02d}-01T00:00:00", "link": f"{year}_{m:02d}_02 2.pdf"} for m in range(1, 13)]
                self.answer(200, {}, json.dumps({"data": {"blocos": blocks}}).encode())

            def do_GET(self):
                url = urlparse(self.path)
                if url.path.startswith(fb.BULLETIN):
                    month = url.path.removeprefix(fb.BULLETIN)[:7].replace("_", "-")
                    site.asked.append(("pdf", month, ""))
                    return self.answer(200, {}, pdf(site.bulletins.get(month) or bulletin_pages(month)))
                q = {k: v[0] for k, v in parse_qs(url.query, keep_blank_values=True).items()}
                ranking = url.path == fb.TOP20
                state, city = q["UF" if ranking else "id"], q["cap"]
                month = "{1}-{0:0>2}".format(*q["periodo"].split(",")) if ranking else "regional"
                site.asked.append((month, state, city))
                queue = site.faults.get((month, state, city), [])
                status, headers, page = queue.pop(0) if queue else (200, {}, None)
                if page is None:
                    page = (ranking_page(state, city, month, site.rows(state, city, month)) if ranking
                            else regional_page(state, city, 56879, 47750, 47600))
                self.answer(status, headers, page)

            def answer(self, status, headers, page):
                self.send_response(status)
                for k, v in headers.items():
                    self.send_header(k, v)
                self.send_header("Content-Length", str(len(page)))
                self.end_headers()
                self.wfile.write(page)
                self.close_connection = site.drops  # without telling the client, as an idle timeout would

            def log_message(self, *a):
                pass
        return Handler


@pytest.fixture
def site():
    s = Fenabrave()
    yield s
    s.server.shutdown()


@pytest.fixture
def data(tmp_path):
    columns = ["local", "nivel", "nome", "capital", "uf", "regiao", "populacao_2022", "desde", "longitude", "latitude"]
    rows = [("BR", "pais", "Brasil", False, "", "")] + [(k, "estado", n, False, k, "Sudeste") for k, n in UFS.items()]
    rows += [("MG-Belo Horizonte", "cidade", "Belo Horizonte", True, "MG", "Sudeste"), ("SP-Santos", "cidade", "Santos", False, "SP", "Sudeste")]
    fb.write_csv(tmp_path / "reference" / "locais.csv", columns, [{**dict(zip(columns, r)), "desde": LATEST} for r in rows])
    fb.write_csv(tmp_path / "reference" / "modelos.csv", ["modelo", "montadora", "chinesa"],
                 [{"modelo": f"M{i:02d}", "montadora": "Marca", "chinesa": False} for i in range(1, 20)])
    return tmp_path


def since(data, month, scope="all"):
    fb.set_since(data / "reference", month, scope, None)


def run(data, site, scope="all", only=None, **window):
    waits = []
    store = fb.Store(data / "raw" / "fenabrave.sqlite")
    places = fb.load_places(data / "reference")
    failed = fb.collect(store, fb.Site(store, 0, site.base, waits.append), places, fb.choose(places, scope, only), "2026-12", **window)
    return failed, store, waits


def build(data, store, **options):
    return fb.build(store, data / "bronze", data / "reference", **options)


def table(data, name):
    with (data / name).open(encoding="utf-8") as f:
        return list(csv.DictReader(f))


def bronze(data, name):
    return table(data, f"bronze/{name}")


def places_and_brands(data):
    return table(data, "reference/locais.csv"), {r["modelo"]: r["montadora"] for r in table(data, "reference/modelos.csv")}


def test_collects_and_builds_the_files_dbt_reads(data, site):
    since(data, "2026-10")
    failed, store, _ = run(data, site)
    assert failed == 0
    report = build(data, store)
    top = bronze(data, "top20/2026-11.csv")
    assert {k: sum(r["local"] == k for r in top) for k in ("BR", "SP", "MG", "MG-Belo Horizonte", "SP-Santos")} == {
        "BR": 20, "SP": 20, "MG": 20, "MG-Belo Horizonte": 20, "SP-Santos": 7}
    assert top[0] == {"mes": "2026-11-01", "local": "BR", "posicao": "1", "modelo": "M01", "emplacamentos": "2910"}
    totals = {(r["mes"], r["local"]): r["total"] for r in bronze(data, "totais.csv")}
    assert totals["2026-11-01", "SP"] == "56879" and totals["2025-11-01", "MG"] == "47600"
    assert [totals[f"{m}-01", "BR"] for m in ("2026-11", "2026-10", "2025-11")] == ["95500", "94100", "95200"]
    assert {(r["mes"], r["local"]): r["total"] for r in bronze(data, "acumulados.csv")} == {
        (m, k): n for m, n in (("2026-11-01", "525746"), ("2025-11-01", "397198")) for k in ("SP", "MG", "MG-Belo Horizonte")}
    assert len(bronze(data, "regioes.csv")) == 11 * 5
    assert {r["regiao"]: r["participacao"] for r in bronze(data, "regioes.csv") if r["mes"] == "2026-11-01"} == {
        "Norte": "4.23", "Nordeste": "13.51", "Centro-Oeste": "8.3", "Sudeste": "54.69", "Sul": "19.27"}
    assert report["unknown"] == [] and places_and_brands(data)[1]["M20"] == "Marca"  # the bulletin gives the brand of a new model


def test_running_again_asks_only_for_what_is_missing(data, site):
    run(data, site, scope="states")
    site.asked.clear()
    since(data, "2026-10")
    run(data, site)
    assert not {("2026-11", "Sao Paulo", ""), ("pdf", "2026-11", "")} & set(site.asked)
    assert sorted(a for a in site.asked if a[0] == "2026-11") == [("2026-11", "Minas Gerais", "Belo Horizonte"), ("2026-11", "Sao Paulo", "Santos")]
    assert len([a for a in site.asked if a[0] == "2026-10"]) == 5


def test_an_interruption_keeps_what_was_answered(data, site):
    refused = (403, {}, b"")
    site.faults["2026-11", "Sao Paulo", ""] = [refused]
    with pytest.raises(fb.Stop, match="refused"):
        run(data, site)
    site.asked.clear()
    failed, _, _ = run(data, site)
    assert failed == 0
    assert ("2026-11", "", "") not in site.asked  # Brazil came before the refusal


def test_waits_as_long_as_the_site_asks(data, site):
    site.faults["2026-11", "Sao Paulo", ""] = [(503, {"Retry-After": "40"}, b"")]
    failed, _, waits = run(data, site)
    assert failed == 0 and 40 in waits


@pytest.mark.parametrize("drops", [False, True])
def test_one_connection_serves_all_the_questions(data, site, drops):
    site.drops = drops
    failed, _, waits = run(data, site)
    assert failed == 0 and len(site.asked) == 11 and set(waits) == {0}  # a dropped connection is not a failure of the site
    assert site.connections == (11 if drops else 1)


def test_stops_when_the_site_keeps_failing(data, site):
    for place in (("", ""), ("Sao Paulo", ""), ("Minas Gerais", ""), ("Minas Gerais", "Belo Horizonte"), ("Sao Paulo", "Santos")):
        site.faults[("2026-11", *place)] = [(500, {}, b"")] * 3
    with pytest.raises(fb.Stop, match="in a row"):
        run(data, site)


@pytest.mark.parametrize("page, why", {
    "another month": (ranking_page("Sao Paulo", "", "2026-10", [("M01", 5)]), "2026-11"),
    "another place": (ranking_page("Minas Gerais", "", "2026-11", [("M01", 5)]), "minas gerais"),
    "error page with status 200": (b"<h1>Microsoft VBScript runtime error</h1>", "the page shows"),
    "page cut before the list": (ranking_page("Sao Paulo", "", "2026-11", []).replace("Sem Participação".encode(), b""), "neither"),
    "list out of order": (ranking_page("Sao Paulo", "", "2026-11", [("M01", 5), ("M02", 9)]), "ranking"),
    "model twice": (ranking_page("Sao Paulo", "", "2026-11", [("M01", 9), ("M01", 5)]), "repeated"),
}.values(), ids=lambda v: v if isinstance(v, str) else "")
def test_a_wrong_page_is_not_taken_as_data(data, site, page, why):
    site.faults["2026-11", "Sao Paulo", ""] = [(200, {}, page)] * 3
    failed, store, _ = run(data, site)
    assert failed == 1
    assert ("2026-11", "SP") not in store.answered(fb.TOP20)
    problem, = store.db.execute("SELECT problem FROM answer WHERE problem IS NOT NULL").fetchone()
    assert why in problem


def test_the_open_month_is_refused(data, site):
    """The ranking page answers for December with partial numbers before December ends."""
    with pytest.raises(fb.Stop, match="2026-12 is not closed"):
        run(data, site, last="2026-12")
    failed, store, _ = run(data, site)
    assert failed == 0 and {m for m, _ in store.answered(fb.TOP20)} == {LATEST}


def test_a_misspelled_city_is_reported(data, site):
    places, _ = places_and_brands(data)
    places.append({**places[-1], "local": "SP-Santoz", "nome": "Santoz"})
    fb.write_csv(data / "reference" / "locais.csv", list(places[0]), places)
    failed, store, _ = run(data, site)
    assert failed == 0
    assert build(data, store)["never"] == ["SP-Santoz"]
    assert {r["local"]: r["modelos"] for r in bronze(data, "coletas/2026-11.csv")}["SP-Santoz"] == "0"


def test_a_place_that_the_site_spells_another_way(data, site):
    """The real case: 'Campos dos Goitacazes'. With the site's spelling declared, only that place is asked again."""
    places, _ = places_and_brands(data)
    fb.write_csv(data / "reference" / "locais.csv", list(places[0]), [{**p, "nome": "Sanctos"} if p["nome"] == "Santos" else p for p in places])
    _, store, _ = run(data, site)
    assert build(data, store)["never"] == ["SP-Santos"]
    site.asked.clear()
    fb.write_csv(data / "reference" / "locais.csv", [*places[0], "nome_no_site"],
                 [{**p, "nome": "Sanctos", "nome_no_site": "Santos"} if p["nome"] == "Santos" else p for p in places])
    failed, store, _ = run(data, site)
    assert failed == 0 and [a for a in site.asked if a[0] == LATEST and a[2]] == [(LATEST, "Sao Paulo", "Santos")]
    assert build(data, store, accept=True)["never"] == []
    assert {r["local"]: r["modelos"] for r in bronze(data, "coletas/2026-11.csv")}["SP-Santos"] == "7"
    site.asked.clear()
    run(data, site)
    assert not [a for a in site.asked if a[2] == "Santos"]


def test_a_big_revision_needs_a_yes(data, site):
    _, store, _ = run(data, site)
    build(data, store)
    before = bronze(data, "top20/2026-11.csv")
    site.factor = 2
    run(data, site, only="SP", first=LATEST, refresh=True)
    with pytest.raises(fb.Stop, match="accept-revisions"):
        build(data, store)
    assert bronze(data, "top20/2026-11.csv") == before
    build(data, store, accept=True)
    after = bronze(data, "top20/2026-11.csv")
    assert [r for r in after if r["local"] != "SP"] == [r for r in before if r["local"] != "SP"]
    assert after != before
    assert len(store.db.execute("SELECT 1 FROM answer WHERE local = 'SP' AND page = ? AND month = '2026-11'", (fb.TOP20,)).fetchall()) == 2
    assert len(bronze(data, "revisoes.csv")) == 20


def test_a_few_cars_are_routine_and_recorded(data, site):
    """Fenabrave corrects past months all the time; asking about each car would teach people to always say yes."""
    _, store, _ = run(data, site)
    build(data, store)
    rows = [(m, n - (m == "M03")) for m, n in site.rows("Sao Paulo", "", LATEST)]
    rows[-1] = ("M21", rows[-1][1] + 2)  # M20 leaves the list and M21 enters, by a couple of cars
    site.faults["2026-11", "Sao Paulo", ""] = [(200, {}, ranking_page("Sao Paulo", "", LATEST, rows))]
    run(data, site, only="SP", first=LATEST, refresh=True)
    assert len(build(data, store)["revisions"]) == 3
    assert [(r["local"], r["item"], r["antes"], r["depois"]) for r in bronze(data, "revisoes.csv")] == [
        ("SP", "M03", "2721", "2720"), ("SP", "M20", "1191", ""), ("SP", "M21", "", "1193")]
    assert build(data, store)["revisions"] == []


def test_collecting_one_place_keeps_the_others(data, site):
    _, store, _ = run(data, site)
    build(data, store)
    before = bronze(data, "top20/2026-11.csv")
    (data / "raw" / "fenabrave.sqlite").unlink()  # a computer that has the bronze files but not the raw answers
    _, store, _ = run(data, site, only="SP")
    build(data, store)
    assert bronze(data, "top20/2026-11.csv") == before


def test_every_other_bulletin_is_enough(data, site):
    since(data, "2024-11", scope="states")
    failed, store, _ = run(data, site, scope="states")
    even = [m for m in fb.month_range("2024-11", "2026-10") if int(m[5:]) % 2 == 0]
    assert failed == 0 and [a[1] for a in site.asked if a[0] == "pdf"] == [*even, "2026-11"]
    build(data, store)
    totals = {r["mes"][:7] for r in bronze(data, "totais.csv") if r["local"] == "BR"}
    assert totals >= set(fb.month_range("2024-11", "2026-11"))
    assert [m for m in sorted({r["mes"][:7] for r in bronze(data, "regioes.csv")})] == fb.month_range("2024-01", "2026-11")


def test_the_north_may_come_inside_the_chart():
    read = bulletin.regions(bulletin_pages("2020-12", north_inside=(3, 4)), "2020-12")
    assert [list(v.values()) for v in read.values()] == [[round(v, 2) for v in shares(i, 12)] for i in range(12)]


@pytest.mark.parametrize("pages", {
    "shares that do not add up": [p.replace("54,69\n", "50,69\n", 1) for p in bulletin_pages(LATEST)],
    "a month without the North": [p.replace("\n0\n5,23 ", "\n0\n") for p in bulletin_pages(LATEST)],
    "another month": bulletin_pages("2026-10"),
    "ranking cut": [p.replace("7º MARCA/M07", "") for p in bulletin_pages(LATEST)],
}.values(), ids=lambda v: "")
def test_a_bulletin_that_changed_is_not_read(pages):
    with pytest.raises(bulletin.Unreadable):
        bulletin.read(pdf(pages), LATEST)


def test_a_wrong_brand_stops_the_build(data, site):
    """KAIT, a Nissan, spent months in the dashboard as a Renault: typed from memory, and nothing compared it with the source."""
    brands = {f"M{i:02d}": "RENAULT" if i < 10 else "NISSAN" for i in range(1, 21)}
    typed = {m: {"RENAULT": "Renault", "NISSAN": "Nissan"}[b] for m, b in brands.items()} | {"M12": "Renault"}
    fb.write_csv(data / "reference" / "modelos.csv", ["modelo", "montadora", "chinesa"],
                 [{"modelo": m, "montadora": b, "chinesa": False} for m, b in typed.items()])
    site.bulletins[LATEST] = bulletin_pages(LATEST, brands=brands)
    _, store, _ = run(data, site)
    with pytest.raises(fb.Stop, match="M12: Renault in modelos.csv, NISSAN in the bulletin"):
        build(data, store)


def test_a_new_brand_is_left_for_a_person(data, site):
    site.bulletins[LATEST] = bulletin_pages(LATEST, brands={f"M{i:02d}": "MARCA" if i < 20 else "NOVA" for i in range(1, 21)})
    _, store, _ = run(data, site)
    assert build(data, store)["unknown"] == ["M20"]


def test_building_twice_gives_the_same_files(data, site):
    since(data, "2026-10")
    _, store, _ = run(data, site)
    build(data, store)
    first = {p: p.read_bytes() for p in (data / "bronze").rglob("*.csv")}
    asked = len(site.asked)
    build(data, store)
    assert {p: p.read_bytes() for p in (data / "bronze").rglob("*.csv")} == first
    assert len(site.asked) == asked  # build never goes back to the site


@pytest.mark.parametrize("label", ["{} - {}", "{} ({})"])  # IBGE has written the state both ways
def test_cities_come_from_the_census(data, label):
    series = [(label.format(*city), n) for city, n in [(("Santos", "SP"), 418608), (("Campinas", "SP"), 1139047),
                                                       (("Bauru", "SP"), 379146), (("Betim", "MG"), 411846)]]
    census = [{"resultados": [{"series": [{"localidade": {"id": str(i), "nome": n}, "serie": {"2022": str(v)}} for i, (n, v) in enumerate(series)]}]}]
    centers = [{"id": str(i), "centroide": {"longitude": -46.0 - i, "latitude": -23.0}, "area": {}} for i in range(len(series))]
    assert [c["local"] for c in fb.add_cities(data / "reference", census, centers, "2026-01", uf="SP", min_population=400000)] == ["SP-Campinas"]
    assert [c["local"] for c in fb.add_cities(data / "reference", census, centers, "2026-01", top=3)] == ["MG-Betim"]
    # Santos was already there: only its point on the map is new.
    assert {p["local"]: (p["longitude"], p["desde"]) for p in places_and_brands(data)[0] if p["nivel"] == "cidade"} == {
        "MG-Belo Horizonte": ("", LATEST), "SP-Santos": ("-46.0", LATEST), "SP-Campinas": ("-47.0", "2026-01"), "MG-Betim": ("-49.0", "2026-01")}
    assert len(places_and_brands(data)[0]) == 7


def test_each_place_has_its_own_first_month(data, site):
    """States can go years back without asking for the same years of every city."""
    since(data, "2024-12", scope="states")
    run(data, site)
    asked = {(m, city) for m, _, city in site.asked if m[0] == "2"}
    assert ("2024-12", "") in asked and min(m for m, city in asked if city) == LATEST


def test_months():
    assert fb.month_range("2025-11", "2026-02") == ["2025-11", "2025-12", "2026-01", "2026-02"]
    assert (fb.shift("2026-01", -1), fb.shift("2026-11", -12)) == ("2025-12", "2025-11")
