"""Reads Fenabrave's monthly bulletin (PDF): national totals, share of each region and the brand of the best-selling models.

These numbers exist only there. Reading them by script replaces typing them, and the brand comes from the source instead of
from memory. Needs pypdf.
"""
import io
import re

REGIONS = ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"]
SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
LONG = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]


class Unreadable(Exception):
    """The bulletin does not have the layout this script knows."""


def pages(body):
    from pypdf import PdfReader
    return [p.extract_text() for p in PdfReader(io.BytesIO(body)).pages[:10]]


def find(texts, title):
    for t in texts:
        if title.lower() in t.lower():
            return t
    raise Unreadable(f"page {title!r} not found")


def number(text):
    return int(text.replace(".", ""))


def shift(month, n):
    total = int(month[:4]) * 12 + int(month[5:]) - 1 + n
    return f"{total // 12}-{total % 12 + 1:02d}"


def read(body, month):
    """{"totals": {month: cars}, "regions": {month: {region: %}}, "brands": {model: brand}}"""
    texts = pages(body)
    return {"totals": totals(texts, month), "regions": regions(texts, month), "brands": brands(texts, month)}


def totals(texts, month):
    """Cars registered in the month, in the one before and in the same month a year before."""
    page = find(texts, f"Resumo Mensal {LONG[int(month[5:]) - 1]} de {month[:4]}")
    row = re.search(r"A\) Autos ([\d.]+) ([\d.]+) [\d.]+ ([\d.]+) [\d.]+", page)
    if not row:
        raise Unreadable("row 'A) Autos' not found")
    return dict(zip((month, shift(month, -1), shift(month, -12)), map(number, row.groups())))


def regions(texts, month):
    """Share of each region in the country, for every month of the year so far. Each month has to add up to 100."""
    last = int(month[5:])
    page = find(texts, f"Emplacamento / Regiões até {LONG[last - 1]}/{month[:4]}")
    chart, after = page.split("AUTOMÓVEIS")[:2]
    # The chart is stacked. In the text, the shares come above each month's label, from the Northeast to the South. The North,
    # at the bottom, comes with them when its label fits (April 2020); if not, after the axis, one for each month left out.
    share = r"\d{1,2},\d{2}"
    columns = [(m[1].split(), m[2].lower()) for m in re.finditer(rf"((?:{share}\s+)+)([A-Z][a-z]{{2}})\b", chart)]
    axis = re.search(rf"\n0 *\n((?:{share} *)+)\n", after)
    north = axis[1].split() if axis else []
    if [m for _, m in columns] != SHORT[:last] or len(north) != sum(len(v) == 4 for v, _ in columns):
        raise Unreadable("chart of the regions not understood")
    out = {}
    for i, (values, name) in enumerate(columns):
        values = [float(v.replace(",", ".")) for v in ([north.pop(0)] if len(values) == 4 else []) + values]
        if len(values) != 5 or abs(sum(values) - 100) > 0.05:
            raise Unreadable(f"regions add up to {sum(values):.2f}% in {name}")
        out[f"{month[:4]}-{i + 1:02d}"] = dict(zip(REGIONS, values))
    return out


def brands(texts, month):
    """Brand of the 50 best sellers of the month and of the year, as written by Fenabrave ('GM', 'CAOA CHERY')."""
    out = {}
    name = f"{LONG[int(month[5:]) - 1]}/{month[:4]}"
    for title in (f"Ranking dos emplacamentos em {name}", f"Ranking dos emplacamentos acumulados até {name}"):
        cars = find(texts, title).split("AUTOMÓVEIS")[1].split("COMERCIAIS LEVES")[0]
        rows = re.findall(r"(\d+)º\s+([^/\n]+)/(.+?)\s+([\d.]+)\s*(?:\n|$)", cars)
        if [int(r[0]) for r in rows] != list(range(1, len(rows) + 1)) or len(rows) < 20:
            raise Unreadable("ranking of the models not understood")
        out |= {model.strip(): brand.strip() for _, brand, model, _ in rows}
    return out
