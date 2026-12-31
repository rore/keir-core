"""Sequential schema checks for ScenarioHostTest, using the normal CLI validators."""
from pathlib import Path
from runpy import run_path
from struct import unpack
import json
import sys


checker = run_path(str(Path("scripts/check-keir-contracts.py")))
validator = checker["validators"]()["scenario"]
while header := sys.stdin.buffer.read(4):
    length, = unpack(">I", header)
    if not 0 < length <= 1_048_576:
        raise ValueError("Invalid schema request")
    document = sys.stdin.buffer.read(length)
    if len(document) != length:
        raise ValueError("Incomplete schema request")
    report = checker["document_report"](validator, lambda: json.loads(document))
    sys.stdout.buffer.write(b"Y\n" if report["valid"] else b"N\n")
    sys.stdout.buffer.flush()
