"""Compatibility entry point for previously documented student commands."""

import sys
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from pipeline.extract.tables import SOURCES, extract, extract_pages, main

if __name__ == "__main__":
    main()
