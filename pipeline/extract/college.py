"""Compatibility entry point for the original college pilot."""

import sys
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from pipeline.extract.tables import SOURCES, extract, extract_pages, main

URL = SOURCES["college"]

if __name__ == "__main__":
    main("college")
