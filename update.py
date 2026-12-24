"""The monthly routine in one command: from Fenabrave's site to the files that the report and the dashboard read.

    python update.py             asks the site for what is missing, rebuilds everything and checks it
    python update.py --offline   the same, without going to the site
    python update.py --accept-revisions   when the build stopped because Fenabrave revised numbers by a lot

Every step is a fixed rule and stops the run when something does not add up. Judgment comes only at the end, with the
sentences of the report that no longer match the numbers.
"""
import argparse
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PY = sys.executable


def steps(offline=False, accept=False):
    collector = [PY, "collect/fenabrave.py"]
    if not offline:
        yield "collect: ask the site for what is missing", [*collector, "collect"], ROOT
    yield "bronze: rebuild the files from the kept answers", [*collector, "build", *(["--accept-revisions"] if accept else [])], ROOT
    yield "dbt: silver and gold tables, with their checks", [PY, "-c", "from dbt.cli.main import cli; cli()", "--quiet", "build", "--profiles-dir", "."], ROOT / "dbt"
    yield "report: app/data.js", [PY, "analysis/build_data.py"], ROOT
    yield "dashboard: app/explorar/*.json", [PY, "analysis/export_panel.py"], ROOT
    yield "documentation of the tables: app/base", [PY, "analysis/export_docs.py"], ROOT


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--offline", action="store_true")
    p.add_argument("--accept-revisions", action="store_true")
    a = p.parse_args(argv)
    env = {**os.environ, "DBT_SEND_ANONYMOUS_USAGE_STATS": "false"}
    for name, command, folder in steps(a.offline, a.accept_revisions):
        print(f"== {name}", flush=True)
        start = time.monotonic()
        if subprocess.run(command, cwd=folder, env=env).returncode:
            print(f"stopped at: {name}. The files of the steps after it did not change.", file=sys.stderr)
            return 1
        print(f"   {time.monotonic() - start:.0f} s", flush=True)
    print("== report: do its sentences still match the numbers?", flush=True)
    if subprocess.run([PY, "-m", "pytest", "-q", "--tb=line", "tests/test_relatorio.py", "tests/test_explorar.py"], cwd=ROOT).returncode:
        print("the data is ready; the tests above name what still needs a person (text or images)", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
