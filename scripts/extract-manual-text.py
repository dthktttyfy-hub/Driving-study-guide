#!/usr/bin/env python3
"""Regenerate src/curriculum/manual-source.txt from the pinned manual PDF.

The pinned PDF (public/manual/driver-license-manual-2025-english.pdf) is the
byte-identical DPS download; its SHA-256 is recorded in content.json
(source.sha256) and enforced by scripts/validate-content.mjs and
tests/evidence.test.mjs. This script is the reproducible extraction step for
the checked text derivative the quote checks run against.

Output format: one `===== PAGE n =====` marker line per printed page, then the
page text extracted by PyMuPDF, pages joined by a newline. Normalization strips
the marker lines, so a quotation must occur on the page its passage cites.

Usage:
  python scripts/extract-manual-text.py           rewrite the derivative
  python scripts/extract-manual-text.py --check   verify the file matches
"""
import hashlib
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PDF = ROOT / "public" / "manual" / "driver-license-manual-2025-english.pdf"
TEXT = ROOT / "src" / "curriculum" / "manual-source.txt"
MARKER = "===== PAGE %d =====\n"


def extract() -> str:
    import fitz  # PyMuPDF

    document = fitz.open(PDF)
    pages = [document[i].get_text() for i in range(document.page_count)]
    return "\n".join(MARKER % (i + 1) + page for i, page in enumerate(pages))


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> int:
    if not PDF.exists():
        print("missing pinned PDF:", PDF)
        return 1
    expected = extract()
    if "--check" in sys.argv:
        actual = TEXT.read_text(encoding="utf-8")
        if actual != expected:
            print("manual-source.txt is stale; run: python scripts/extract-manual-text.py")
            return 1
        print("manual-source.txt matches the pinned PDF extraction")
    else:
        TEXT.write_text(expected, encoding="utf-8", newline="\n")
        print("wrote", TEXT, len(expected), "chars")
    print("pdf sha256   ", sha256(PDF.read_bytes()))
    print("text sha256  ", sha256(TEXT.read_bytes()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
