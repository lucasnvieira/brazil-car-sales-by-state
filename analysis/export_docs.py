"""Writes app/base/index.html: dbt's own documentation of the tables, with the lineage graph, in a single static file.

Leaves out what only changes from run to run and dbt's 500 internal macros, so the file is lighter and the same base always
gives the same file.

Usage: python analysis/export_docs.py [path/to/fenabrave.duckdb]
"""
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
env = {**os.environ, "DBT_SEND_ANONYMOUS_USAGE_STATS": "false"}
if len(sys.argv) > 1:
    env["DUCKDB_PATH"] = str(Path(sys.argv[1]).resolve())
dbt = [sys.executable, "-c", "from dbt.cli.main import cli; cli()", "--quiet"]
subprocess.run([*dbt, "docs", "generate", "--profiles-dir", "."], cwd=ROOT / "dbt", env=env, check=True)

target = ROOT / "dbt" / "target"
manifest, catalog = (json.loads((target / f"{name}.json").read_text(encoding="utf-8")) for name in ("manifest", "catalog"))
manifest["macros"] = {}
for part in (manifest, catalog):
    for key in ("generated_at", "invocation_id", "invocation_started_at", "run_started_at", "user_id", "project_id"):
        part["metadata"].pop(key, None)
for node in [*manifest["nodes"].values(), *manifest["sources"].values()]:
    for key in ("created_at", "build_path", "compiled_path"):
        node.pop(key, None)
    node["root_path"] = ""
    if "depends_on" in node:
        node["depends_on"]["macros"] = []

page = (target / "index.html").read_text(encoding="utf-8")
place = 'n=[o("manifest","manifest.json"+t),o("catalog","catalog.json"+t)]'
assert page.count(place) == 1, "dbt changed its documentation page: review this script"
data = [{"label": "manifest", "data": manifest}, {"label": "catalog", "data": catalog}]
text = json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True).replace("</", "<\\/")
page = page.replace(place, "n=" + text)
out = ROOT / "app" / "base" / "index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(page, encoding="utf-8")
print(out.relative_to(ROOT), out.stat().st_size, "bytes")
