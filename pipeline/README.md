# Data preparation pipeline

This independent Python pipeline prepares the official MahaDBT 2.0 data for SaySo.

1. `collect/`: collect official source documents and source metadata.
2. `extract/`: extract structured information.
3. `clean/`: normalize records without changing the meaning of official rules.
4. `validate/`: validate structure, completeness, and source references.
5. `review/`: human verification of extracted data against official sources.
6. `publish/`: publish only verified records to `../data/schemes/`.

Use `work/` for raw and intermediate files (ignored by Git). Never publish raw or unverified records. Keep all scheme facts traceable to official sources.

The directories are reserved for implementation. No scraping, data extraction, Python dependencies, or scheme schema is configured yet.
