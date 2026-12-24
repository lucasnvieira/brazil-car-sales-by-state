"""Collects Fenabrave's best sellers (top 20 per place and month) with fixed rules only: no step depends on judgment.

reference/locais.csv declares what the base must have: one line per place, followed since the month in `desde`. The
collector asks for what is declared and not yet kept, so a new month, more years and more cities are all the same command.

    collect     asks the site for what is missing and keeps every answer as it came, in data/raw/fenabrave.sqlite
    build       rebuilds the bronze files that dbt reads from the kept answers, without going back to the site
    plan        shows what is missing and how long it takes, without asking anything
    add-cities  declares more cities, from the IBGE 2022 census
    since       declares an earlier (or later) first month for places already followed

Monthly routine:   python collect/fenabrave.py collect && python collect/fenabrave.py build
More years:        python collect/fenabrave.py since 2024-01 --scope states
More cities:       python collect/fenabrave.py add-cities --uf SP --min-population 200000

The site has any city and any month since 2003. Interrupt it at any time: the next run continues from there.
Only the standard library, except that `build` reads the monthly bulletin (PDF) with pypdf.
"""
import argparse
import csv
import gzip
import html
import http.client
import json
import re
import sqlite3
import statistics
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://www.fenabrave.org.br"
TOP20 = "/relatorios/rel_MaisVendidos.asp"
REGIONAL = "/pdf/informativo/automatico/dadosregionais_novo.asp"
BULLETINS = "/portalv2/api/Emplacamentos"  # file name of each month's bulletin, by year; the names follow no rule
BULLETIN = "/portal/files/"
IBGE = "https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/2022/variaveis/93?localidades=N6[all]"
CENTERS = "https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR/metadados?intrarregiao=municipio"  # a point inside each municipality
HEADERS = {"User-Agent": "Mozilla/5.0 (open data; monthly collection)"}
BRASILIA = timezone(timedelta(hours=-3))
CARS = "1"  # segment "Auto"; the page does not say which segment it shows, so this is never a parameter
FIRST = "2003-01"
PAUSE = 0.5
MAX_FAILURES = 5  # in a row: the site is down or refusing, so stop instead of insisting
MONTHS_PT = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro",
             "novembro", "dezembro"]
SCOPES = {"states": ("pais", "estado"), "capitals": ("cidade",), "cities": ("cidade",), "all": ("pais", "estado", "cidade")}

ROW = re.compile(r"id=['\"]marca['\"][^>]*>\s*<span[^>]*>(.*?)</span>.*?id=['\"]val['\"][^>]*>\s*([\d.]+)\s*<", re.S)


class BadAnswer(Exception):
    """The site answered, but not what was asked."""


class OtherPlace(BadAnswer):
    """The page is about another place, or about this one under another spelling."""


class Stop(Exception):
    """The run cannot go on; the message says why."""


# ---------------------------------------------------------------- reading the pages

def plain(text):
    """Lower case, no accents: 'São Paulo' and 'Sao Paulo' are the same place for the site."""
    nfd = unicodedata.normalize("NFD", text)
    return " ".join("".join(c for c in nfd if unicodedata.category(c) != "Mn").lower().split())


def decode(body):
    """The ranking page comes in UTF-8 and the regional page in Windows-1252, and neither says so."""
    try:
        return body.decode("utf-8")
    except UnicodeDecodeError:
        return body.decode("cp1252", errors="replace")


def text_of(page):
    page = re.sub(r"<(script|style|select)\b.*?</\1>", " ", page, flags=re.S | re.I)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", page)).split())


def integer(text):
    if not re.fullmatch(r"\d{1,3}(\.\d{3})*|\d+", text):
        raise BadAnswer(f"unreadable number {text!r}")
    return int(text.replace(".", ""))


def echoed(text):
    """Place the page says it is showing: (state, city), both without accents."""
    state = re.search(r"UF:\s*\(([^)]*)\)", text)
    city = re.search(r"CAPITAL:\s*\(([^)]*)\)", text)
    return plain(state[1]) if state else "", plain(city[1]) if city else ""


def check_place(text, place):
    asked = (plain(place["state"]), plain(place["city"]))
    if echoed(text) != asked:
        raise OtherPlace(f"asked for {asked}, the page shows {echoed(text)}")


def read_top20(body, place, month):
    """List of (model, registrations). Empty when the site says nobody registered a car there.

    The site answers 200 to everything, so the page has to prove that it is the one asked for.
    """
    page = decode(body)
    text = text_of(page)
    check_place(text, place)
    shown = re.search(r"MAIS VENDIDOS EM\s+(\S+)/(\d{4})", text)
    year, number = map(int, month.split("-"))
    if not shown or (plain(shown[1]), int(shown[2])) != (MONTHS_PT[number - 1], year):
        raise BadAnswer(f"asked for {month}, the page shows {shown[0] if shown else 'no month'}")
    rows = [(" ".join(html.unescape(re.sub(r"<[^>]+>", "", m)).split()), integer(n)) for m, n in ROW.findall(page)]
    if not rows:
        if "sem participacao" in plain(text):
            return []
        raise BadAnswer("neither a list nor 'Sem Participação'")
    numbers = [n for _, n in rows]
    if len(rows) > 20 or numbers != sorted(numbers, reverse=True) or min(numbers) < 1 or not all(m for m, _ in rows):
        raise BadAnswer("the list is not a ranking of up to 20 models")
    if len({m for m, _ in rows}) != len(rows):
        raise BadAnswer("repeated model in the list")
    return rows


def read_regional(body, place):
    """Official totals of cars, as ({month: total}, {month: total of the year up to that month}).

    The page has the latest month, the one before and the same month a year before; and the two years up to that month.
    """
    text = text_of(decode(body))
    check_place(text, place)
    head = re.search(r"Segmentos (\d{4}) (\d{4}) .*?Acumul\. (\w{3}) \(A\) (\w{3}) \(B\)", text)
    cars = re.search(r"\(A\)\s*Auto ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) ", text)
    if not head or not cars:
        raise BadAnswer("regional table not found")
    short = [m[:3] for m in MONTHS_PT]
    latest = f"{head[1]}-{short.index(plain(head[3])) + 1:02d}"
    if short.index(plain(head[4])) + 1 != int(shift(latest, -1)[5:]) or int(head[2]) != int(head[1]) - 1:
        raise BadAnswer("the months of the regional table do not follow each other")
    now, before, year, year_ago, last_year = map(integer, cars.groups())
    if year < now or last_year < year_ago:
        raise BadAnswer("a month has more cars than its year")
    return ({latest: now, shift(latest, -1): before, shift(latest, -12): year_ago}, {latest: year, shift(latest, -12): last_year})


def read_bulletin_names(body):
    """{month: file name} of a year's bulletins."""
    try:
        blocks = json.loads(body)["data"]["blocos"]
        return {b["data"][:7]: b["link"] for b in blocks if b["link"]}
    except (ValueError, KeyError, TypeError) as e:
        raise BadAnswer(f"list of bulletins not understood ({type(e).__name__})") from e


def check_pdf(body):
    if not body.startswith(b"%PDF") or b"%%EOF" not in body[-2048:]:
        raise BadAnswer("not a whole PDF")
    return True


# ---------------------------------------------------------------- months and places

def shift(month, n):
    total = int(month[:4]) * 12 + int(month[5:]) - 1 + n
    return f"{total // 12}-{total % 12 + 1:02d}"


def month_range(first, last):
    out = []
    while first <= last:
        out.append(first)
        first = shift(first, 1)
    return out


def valid_month(text):
    if not re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", text) or text < FIRST:
        raise argparse.ArgumentTypeError(f"use YYYY-MM, from {FIRST} on")
    return text


def read_csv(path):
    if not path.exists():
        return []
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, columns, rows):
    """Writes to a side file and swaps, so an interruption never leaves half a file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    side = path.with_suffix(".tmp")
    with side.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, columns, lineterminator="\n", extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)
    side.replace(path)


def load_places(reference):
    rows = read_csv(reference / "locais.csv")
    if not rows or "desde" not in rows[0]:
        raise Stop(f"{reference / 'locais.csv'} must exist and have the column 'desde': it declares what to collect")
    states = {r["uf"]: r["nome"] for r in rows if r["nivel"] == "estado"}
    for r in rows:
        r["state"] = states.get(r["uf"], "")
        # The site calls Campos dos Goytacazes "Campos dos Goitacazes", and says there are no cars for the right spelling.
        r["city"] = (r.get("nome_no_site") or r["nome"]) if r["nivel"] == "cidade" else ""
    return rows


def choose(places, scope, only):
    if only:
        wanted = [p.strip() for p in only.split(",")]
        known = {p["local"]: p for p in places}
        unknown = [w for w in wanted if w not in known]
        if unknown:
            raise Stop(f"not in locais.csv: {', '.join(unknown)} (add cities with add-cities)")
        return [known[w] for w in wanted]
    return [p for p in places if p["nivel"] in SCOPES[scope] and (scope != "capitals" or p["capital"] == "True")]


# ---------------------------------------------------------------- kept answers

class Store:
    """Every answer, as it came. Nothing is overwritten: a new answer to the same question is a new row."""

    def __init__(self, path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path)
        self.db.execute("""CREATE TABLE IF NOT EXISTS answer (
            id INTEGER PRIMARY KEY, page TEXT NOT NULL, segment TEXT NOT NULL, month TEXT NOT NULL, local TEXT NOT NULL,
            fetched_at TEXT NOT NULL, seconds REAL, problem TEXT, body BLOB NOT NULL)""")
        self.db.execute("CREATE INDEX IF NOT EXISTS question ON answer (page, segment, month, local)")

    def add(self, page, month, local, seconds, problem, body):
        with self.db:
            self.db.execute("INSERT INTO answer (page, segment, month, local, fetched_at, seconds, problem, body) VALUES (?,?,?,?,?,?,?,?)",
                            (page, CARS, month, local, datetime.now(timezone.utc).isoformat(timespec="seconds"), seconds, problem,
                             gzip.compress(body, mtime=0)))

    def latest(self, page, only=None):
        """Last good answer to each question, as (month, local, fetched_at, body)."""
        for month, local, when, body in self.db.execute(
                """SELECT month, local, fetched_at, body FROM answer WHERE id IN (
                     SELECT max(id) FROM answer WHERE page = ? AND segment = ? AND problem IS NULL AND local = coalesce(?, local)
                     GROUP BY month, local)
                   ORDER BY month, local""", (page, CARS, only)):
            yield month, local, when, gzip.decompress(body)

    def answered(self, page, places=()):
        """Questions that need no asking again. An answer to an older spelling of the place does not count."""
        done = set(self.db.execute("SELECT DISTINCT month, local FROM answer WHERE page = ? AND segment = ? AND problem IS NULL",
                                   (page, CARS)))
        for place in places:
            if place.get("nome_no_site"):
                for month, local, _, body in self.latest(page, place["local"]):
                    try:
                        check_place(text_of(decode(body)), place)
                    except OtherPlace:
                        done.discard((month, local))
        return done

    def pace(self):
        """Median time of the last answers, in seconds."""
        last = [s for s, in self.db.execute("SELECT seconds FROM answer WHERE seconds IS NOT NULL ORDER BY id DESC LIMIT 200")]
        return statistics.median(last) if last else 0.5


class Connection:
    """Keeps one connection open for all the questions: faster, and less work for the site than a new one each time."""

    def __init__(self, base):
        self.address, self.http = urllib.parse.urlsplit(base), None

    def open(self):
        kind = http.client.HTTPSConnection if self.address.scheme == "https" else http.client.HTTPConnection
        host, port = self.address.hostname, self.address.port
        proxy = urllib.request.getproxies().get(self.address.scheme)
        if not proxy or urllib.request.proxy_bypass(host):
            return kind(host, port, timeout=60)
        proxy = urllib.parse.urlsplit(proxy)
        tunnel = kind(proxy.hostname, proxy.port, timeout=60)
        tunnel.set_tunnel(host, port)
        return tunnel

    def send(self, path, form=None):
        """(status, headers, body). An open connection that the site dropped in the meantime is replaced once."""
        reused = self.http is not None
        self.http = self.http or self.open()
        try:
            if form:
                self.http.request("POST", path, urllib.parse.urlencode(form), HEADERS | {"Content-Type": "application/x-www-form-urlencoded"})
            else:
                self.http.request("GET", path, headers=HEADERS)
            answer = self.http.getresponse()
            return answer.status, answer.headers, answer.read()
        except (OSError, http.client.HTTPException):
            self.http.close()
            self.http = None
            if reused:
                return self.send(path, form)
            raise


class Site:
    """One question at a time, with a pause. Waits when the site asks for it and stops when it keeps failing."""

    def __init__(self, store, pause=PAUSE, base=SITE, sleep=time.sleep):
        self.store, self.pause, self.connection, self.sleep, self.failures = store, pause, Connection(base), sleep, 0

    def ask(self, page, path, month, local, read, form=None):
        """Asks up to 3 times. Returns what `read` got from the page, or None when no good answer came."""
        for attempt in range(3):
            wait = 5 * 3 ** attempt
            start = time.monotonic()
            try:
                status, headers, body = self.connection.send(path, form)
            except (OSError, http.client.HTTPException) as e:  # refused, dropped or timed out
                status, headers, problem = None, {}, f"{type(e).__name__}: {e}"
            seconds = time.monotonic() - start
            if status in (401, 403):
                raise Stop(f"the site refused the question (HTTP {status}). Nothing here works around that.")
            if status == 200:
                try:
                    result = read(body)
                except BadAnswer as e:
                    problem = str(e)
                    self.store.add(page, month, local, seconds, problem, body)
                else:
                    self.store.add(page, month, local, seconds, None, body)
                    self.failures = 0
                    self.sleep(self.pause)
                    return result
            elif status:
                problem = f"HTTP {status}"
                if (headers.get("Retry-After") or "").isdigit():
                    wait = max(wait, int(headers["Retry-After"]))
            if attempt < 2:
                self.sleep(wait)
        print(f"  no good answer: {local} {month}: {problem}")
        self.failures += 1
        if self.failures >= MAX_FAILURES:
            raise Stop(f"{MAX_FAILURES} questions in a row without a good answer. Run the same command later: it continues from here.")
        return None

    def top20(self, place, month):
        year, number = month.split("-")
        params = {"UF": without_accents(place["state"]), "cap": without_accents(place["city"]), "segmento": CARS,
                  "periodo": f"{int(number)},{year}"}
        return self.ask(TOP20, with_query(TOP20, params), month, place["local"], lambda body: read_top20(body, place, month))

    def regional(self, place, month):
        params = {"id": without_accents(place["state"]), "cap": without_accents(place["city"])}
        return self.ask(REGIONAL, with_query(REGIONAL, params), month, place["local"], lambda body: read_regional(body, place))

    def bulletin(self, month):
        names = self.ask(BULLETINS, BULLETINS, month[:4], "BR", read_bulletin_names, form={"ano": month[:4]})
        if names is None:
            return None
        if month not in names:
            print(f"  no good answer: the bulletin of {month} is not on the site's list")
            return None
        return self.ask(BULLETIN, BULLETIN + urllib.parse.quote(names[month]), month, "BR", check_pdf)


def with_query(page, params):
    return page + "?" + urllib.parse.urlencode(params, quote_via=urllib.parse.quote)


def without_accents(text):
    return "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn")


# ---------------------------------------------------------------- commands

def missing(store, places, first, last, refresh=False):
    """Questions declared in locais.csv, up to `last`, that have no good answer yet."""
    done = set() if refresh else store.answered(TOP20, places)
    return [(m, p) for m in month_range(max(first, min(p["desde"] for p in places)), last) for p in places
            if m >= p["desde"] and (m, p["local"]) not in done]


def closed_month(site, places, today):
    """Latest closed month. The ranking page also answers for the current month, with partial numbers, so it can't tell."""
    state = next(p for p in places if p["local"] == "SP")
    totals = site.regional(state, today)
    if totals is None:
        raise Stop("the regional page did not say which month is closed")
    return max(totals[0])


def collect(store, site, places, chosen, today, first=FIRST, last=None, refresh=False):
    """Returns the number of questions left without a good answer."""
    latest = closed_month(site, places, today)
    last = last or latest
    if last > latest:
        raise Stop(f"{last} is not closed yet: Fenabrave's last closed month is {latest}")
    todo = missing(store, chosen, first, last, refresh)
    print(f"{len(todo)} questions, about {estimate(store, site.pause, len(todo))}; last closed month: {latest}")
    failed, previous = 0, None
    for i, (month, place) in enumerate(todo, 1):
        if month != previous:
            print(f"{month} ({i} of {len(todo)})", flush=True)
            previous = month
        failed += site.top20(place, month) is None
    if last == latest:
        # Official totals exist only for the latest month, for states and capitals.
        done = set() if refresh else store.answered(REGIONAL, chosen)
        for place in chosen:
            if (place["nivel"] == "estado" or place["capital"] == "True") and (latest, place["local"]) not in done:
                failed += site.regional(place, latest) is None
        if chosen[0]["nivel"] == "pais":
            # A bulletin (3 MB) has the country's total of its month and of the month before, and the regions' shares of every
            # month of its year so far. Every other bulletin is enough.
            done = set() if refresh else store.answered(BULLETIN)
            for month in month_range(chosen[0]["desde"], latest):
                if (month == latest or int(month[5:]) % 2 == 0) and (month, "BR") not in done:
                    failed += site.bulletin(month) is None
    print(f"done; {failed} without a good answer")
    return failed


def estimate(store, pause, n):
    minutes = n * (store.pace() + pause) / 60
    return f"{minutes / 60:.1f} hours" if minutes >= 90 else f"{max(minutes, 1):.0f} min"


def build(store, bronze, reference, accept=False):
    """Rebuilds the bronze files from the kept answers. Places and months that were never collected here stay as they are.

    A number already in bronze that changed is a revision by Fenabrave. All of them are recorded in revisoes.csv. A few cars
    are routine; a bigger change stops the build until somebody looks at it and runs it again with --accept-revisions.
    """
    places = {p["local"]: p for p in load_places(reference)}
    new, seen = {}, {}
    for month, local, when, body in store.latest(TOP20):
        if local not in places:
            continue
        try:
            rows = read_top20(body, places[local], month)
        except OtherPlace:
            continue  # asked before the spelling was corrected: `collect` asks again
        new.setdefault(month, {})[local] = [
            {"mes": f"{month}-01", "local": local, "posicao": i, "modelo": m, "emplacamentos": n} for i, (m, n) in enumerate(rows, 1)]
        seen.setdefault(month, {})[local] = {"mes": f"{month}-01", "local": local, "modelos": len(rows), "coletado_em": when}

    revisions, files = [], []
    for month, by_place in new.items():
        path = bronze / "top20" / f"{month}.csv"
        old = {}
        for r in read_csv(path):
            old.setdefault(r["local"], []).append(r)
        for local, rows in by_place.items():
            before = {r["modelo"]: int(r["emplacamentos"]) for r in old.get(local, [])}
            after = {r["modelo"]: r["emplacamentos"] for r in rows}
            if before and before != after:
                # Who enters or leaves the list is compared with its last place.
                edges = min(before.values()), min(after.values(), default=0)
                revisions += [(month, local, m, before.get(m), after.get(m), is_big(before.get(m, edges[0]), after.get(m, edges[1])))
                              for m in sorted(before.keys() | after.keys()) if before.get(m) != after.get(m)]
        merged = old | by_place
        files.append((path, ["mes", "local", "posicao", "modelo", "emplacamentos"], [r for k in sorted(merged) for r in merged[k]]))
        log = bronze / "coletas" / f"{month}.csv"
        kept = {r["local"]: r for r in read_csv(log)} | seen[month]
        files.append((log, ["mes", "local", "modelos", "coletado_em"], [kept[k] for k in sorted(kept)]))

    totals, years, regions, brands_seen = {}, {}, {}, {}
    for _, local, _, body in store.latest(REGIONAL):  # oldest edition first, so the latest one has the last word
        if local in places:
            in_month, in_year = read_regional(body, places[local])
            totals |= {(m, local): n for m, n in in_month.items()}
            years |= {(m, local): n for m, n in in_year.items()}
    for month, _, _, body in store.latest(BULLETIN):
        edition = read_bulletin(body, month)
        totals |= {(m, "BR"): n for m, n in edition["totals"].items()}
        regions |= {(m, region): share for m, by in edition["regions"].items() for region, share in by.items()}
        brands_seen |= edition["brands"]
    for name, column, key, fresh, convert in (("totais", "total", "local", totals, int), ("acumulados", "total", "local", years, int),
                                              ("regioes", "participacao", "regiao", regions, float)):
        old = {(r["mes"][:7], r[key]): convert(r[column]) for r in read_csv(bronze / f"{name}.csv")}
        revisions += [(m, k, name, old[m, k], n, is_big(old[m, k], n)) for (m, k), n in sorted(fresh.items()) if old.get((m, k), n) != n]
        files.append((bronze / f"{name}.csv", ["mes", key, column],
                      [{"mes": f"{m}-01", key: k, column: n} for (m, k), n in sorted((old | fresh).items())]))

    listed = {k for m in new.values() for k, rows in m.items() if rows}
    never = sorted({k for m in new.values() for k in m} - listed)
    if never:
        print(f"no car in any month, so the site may spell it another way (column nome_no_site): {', '.join(never)}")
    big = [v for v in revisions if v[-1]]
    for month, local, what, before, after, _ in (big or revisions)[:20]:
        print(f"  revised: {month} {local} {what}: {before} -> {after}")
    if big and not accept:
        raise Stop(f"{len(big)} numbers changed too much since they entered bronze. Nothing was written; "
                   "check them and run again with --accept-revisions.")
    if revisions:
        columns, now = ["visto_em", "mes", "local", "item", "antes", "depois"], datetime.now(timezone.utc).isoformat(timespec="seconds")
        files.append((bronze / "revisoes.csv", columns,
                      read_csv(bronze / "revisoes.csv") + [dict(zip(columns, (now, *v))) for v in revisions]))
    for path, columns, rows in files:
        write_csv(path, columns, rows)

    listed_models = {r["modelo"] for by in new.values() for rows in by.values() for r in rows}
    unknown = add_brands(reference, listed_models, brands_seen)
    print(f"{len(new)} months and {sum(map(len, new.values()))} lists written, {len(revisions)} numbers revised")
    if unknown:
        print(f"brand missing in modelos.csv for {len(unknown)} models that the bulletin does not list: {', '.join(unknown)}")
    return {"revisions": revisions, "unknown": unknown, "never": never}


def is_big(before, after):
    """More than 5 cars and more than 1% (regions, in % of the country: always the 5, so the bulletin's shares never stop it)."""
    return abs(after - before) > max(5, before / 100)


def read_bulletin(body, month):
    try:
        import bulletin
        return bulletin.read(body, month)
    except ImportError as e:
        raise Stop("the monthly bulletin is a PDF: pip install pypdf") from e


def add_brands(reference, models, seen):
    """Fills modelos.csv for new models with the brand the bulletin gives them. Returns the ones it could not fill.

    The bulletin writes 'GM' and 'CITROEN' where modelos.csv has 'Chevrolet' and 'Citroën'; the models already in the file
    show which is which. A brand that belongs to another name in the bulletin is an error in the file, and stops the run.
    """
    known = {r["modelo"]: r for r in read_csv(reference / "modelos.csv")}
    votes = {}
    for model, name in seen.items():
        if model in known:
            votes.setdefault(name, []).append((known[model]["montadora"], known[model]["chinesa"]))
    brand_of = {name: max(v, key=v.count) for name, v in votes.items()}
    owner = {brand: name for name, (brand, _) in brand_of.items()}
    wrong = [f"{m}: {known[m]['montadora']} in modelos.csv, {name} in the bulletin" for m, name in sorted(seen.items())
             if m in known and owner.get(known[m]["montadora"], name) != name]
    if wrong:
        raise Stop("brand to fix in modelos.csv. " + "; ".join(wrong))
    new = {m: brand_of[seen[m]] for m in sorted(models - known.keys()) if seen.get(m) in brand_of}
    if new:
        rows = [*known.values(), *({"modelo": m, "montadora": b, "chinesa": c} for m, (b, c) in new.items())]
        write_csv(reference / "modelos.csv", ["modelo", "montadora", "chinesa"], sorted(rows, key=lambda r: r["modelo"]))
        print("new in modelos.csv: " + ", ".join(f"{m} ({b})" for m, (b, _) in new.items()))
    return sorted(models - known.keys() - new.keys())


def add_cities(reference, census, centers, since, uf=None, min_population=0, top=None):
    """Declares in locais.csv the cities of the census that fit the filters. The ones already there only get their point on the map."""
    places = read_csv(reference / "locais.csv")
    regions = {r["uf"]: r["regiao"] for r in places if r["nivel"] == "estado"}
    have = {(r["uf"], plain(r["nome"])): r for r in places if r["nivel"] == "cidade"}
    points = {c["id"]: c["centroide"] for c in centers}
    cities = []
    for s in census[0]["resultados"][0]["series"]:
        name, state = re.fullmatch(r"(.+?)(?: - | \()(\w\w)\)?", s["localidade"]["nome"]).groups()  # "Santos - SP", once "Santos (SP)"
        point = points[s["localidade"]["id"]]
        cities.append((int(s["serie"]["2022"]), state, name, point))
        if (state, plain(name)) in have:
            have[state, plain(name)].update(point)
    cities.sort(key=lambda c: (-c[0], c[1], c[2]))
    fit = [c for c in cities if (not uf or c[1] == uf) and c[0] >= min_population][:top]
    added = [{"local": f"{state}-{name}", "nivel": "cidade", "nome": name, "capital": "False", "uf": state,
              "regiao": regions[state], "populacao_2022": n, "desde": since, **point} for n, state, name, point in fit if (state, plain(name)) not in have]
    write_csv(reference / "locais.csv", list(places[0]), places + added)
    print(f"{len(fit)} cities fit, {len(added)} added")
    return added


def set_since(reference, month, scope, only):
    chosen = {p["local"] for p in choose(load_places(reference), scope, only)}
    rows = read_csv(reference / "locais.csv")
    write_csv(reference / "locais.csv", list(rows[0]), [{**r, "desde": month} if r["local"] in chosen else r for r in rows])
    print(f"{len(chosen)} places followed since {month}")


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--data", type=Path, default=ROOT / "data", help="folder with raw/ and bronze/ (default: data)")
    p.add_argument("--reference", type=Path, default=ROOT / "reference", help="folder with locais.csv and modelos.csv")
    which = argparse.ArgumentParser(add_help=False)
    which.add_argument("--scope", choices=SCOPES, default="all")
    which.add_argument("--places", help="only these, as in locais.csv: SP,MG-Belo Horizonte")
    sub = p.add_subparsers(dest="command", required=True)
    for name in ("collect", "plan"):
        c = sub.add_parser(name, parents=[which])
        c.add_argument("--from", dest="first", type=valid_month, default=FIRST, metavar="YYYY-MM", help="only from this month on")
        c.add_argument("--to", dest="last", type=valid_month, metavar="YYYY-MM", help="only up to this month")
        c.add_argument("--refresh", action="store_true", help="ask again for what was already answered (needs --from)")
        c.add_argument("--pause", type=float, default=PAUSE, help="seconds between questions")
    sub.add_parser("build").add_argument("--accept-revisions", action="store_true")
    c = sub.add_parser("add-cities")
    c.add_argument("--uf")
    c.add_argument("--min-population", type=int, default=0)
    c.add_argument("--top", type=int)
    c.add_argument("--since", type=valid_month, default="2025-01", metavar="YYYY-MM")
    sub.add_parser("since", parents=[which]).add_argument("month", type=valid_month, metavar="YYYY-MM")
    a = p.parse_args(argv)

    try:
        if a.command == "add-cities":
            if not (a.uf or a.min_population or a.top):
                raise Stop("choose at least one of --uf, --min-population and --top "
                           "(all the cities of Brazil take about 2.5 hours per month collected)")
            answers = []
            for address in (IBGE, CENTERS):
                with urllib.request.urlopen(urllib.request.Request(address, headers=HEADERS), timeout=120) as r:
                    answers.append(json.load(r))
            add_cities(a.reference, *answers, a.since, a.uf, a.min_population, a.top)
            return 0
        if a.command == "since":
            set_since(a.reference, a.month, a.scope, a.places)
            return 0
        store = Store(a.data / "raw" / "fenabrave.sqlite")
        if a.command == "build":
            build(store, a.data / "bronze", a.reference, a.accept_revisions)
            return 0
        if a.refresh and a.first == FIRST:
            raise Stop("--refresh asks again for everything: say from which month with --from")
        places = load_places(a.reference)
        chosen, today = choose(places, a.scope, a.places), datetime.now(BRASILIA).strftime("%Y-%m")
        if a.command == "plan":
            last = a.last or shift(today, -1)
            todo = missing(store, chosen, a.first, last, a.refresh)
            print(f"{len(chosen)} places up to {last}: {len(todo)} questions missing, about {estimate(store, a.pause, len(todo))}")
            return 0
        return 1 if collect(store, Site(store, a.pause), places, chosen, today, a.first, a.last, a.refresh) else 0
    except Stop as e:
        print(f"stopped: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
