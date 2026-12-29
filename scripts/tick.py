"""Tick checklist rows and record their proof: tick.py ID "evidence" [ID "evidence" ...]"""
import sys
from pathlib import Path

DOCS = Path(__file__).resolve().parents[1] / "docs"


def tick(slices, evidence, rows):
    for key, proof in rows:
        if f"| ☐ {key} |" not in slices:
            raise SystemExit(f"{key} is not an open row")
        if "|" in proof or not proof.strip():
            raise SystemExit(f"{key} needs evidence without a table bar")
        slices = slices.replace(f"| ☐ {key} |", f"| ☑ {key} |")
        evidence += f"| {key} | {proof} |\n"
    return slices, evidence


def main():
    args = sys.argv[1:]
    if not args or len(args) % 2:
        raise SystemExit(__doc__)
    paths = [DOCS / "slices.md", DOCS / "evidence.md"]
    texts = tick(*(p.read_text() for p in paths), list(zip(args[::2], args[1::2])))
    for path, text in zip(paths, texts):
        path.write_text(text)


if __name__ == "__main__":
    main()
