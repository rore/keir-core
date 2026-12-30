"""Sequential schema checks for ScenarioHostTest, using the normal CLI validators."""
from pathlib import Path
from runpy import run_path
from struct import unpack
import json
import sys


checker = run_path(str(Path("scripts/check-keir-contracts.py")))
validators = {}
while header := sys.stdin.buffer.read(8):
    revision, length = unpack(">II", header)
    if not 0 < length <= 1_048_576 or revision not in checker["REVISIONS"]:
        raise ValueError("Invalid schema request")
    document = sys.stdin.buffer.read(length)
    if len(document) != length:
        raise ValueError("Incomplete schema request")
    if revision not in validators:
        validators[revision] = checker["validators"](revision)["scenario"]
    report = checker["document_report"](validators[revision], lambda: json.loads(document))
    sys.stdout.buffer.write(b"Y\n" if report["valid"] else b"N\n")
    sys.stdout.buffer.flush()
