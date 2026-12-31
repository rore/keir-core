import json
import sys
from pathlib import Path
import runpy


checker = Path(__file__).resolve().parents[2] / "scripts/check-keir-contracts.py"
validator = runpy.run_path(str(checker))["validators"]()["scenario"]
json.dump([validator.is_valid(document) for document in json.load(sys.stdin.buffer)], sys.stdout)
