# Run from the repository root with your Quarto environment active.
.DEFAULT_GOAL := help
.PHONY: help all notes report slides preview-notes preview-report preview-slides

# The notes and report profiles share Quarto's project cache.
.NOTPARALLEL:

QUARTO ?= quarto
PREVIEW_FLAGS ?=
REPORT_PREVIEW ?= html

help:
	@echo "make notes          Render the notes as HTML and PDF"
	@echo "make report         Render the report as PDF"
	@echo "make slides         Render the Reveal.js presentation as HTML"
	@echo "make all            Render all three in sequence"
	@echo "make preview-notes  Preview the HTML notes on port 4200"
	@echo "make preview-report Preview the PDF report on port 4400 (default HTML)"
	@echo "make preview-slides Preview the slides on port 4300"

all: notes report slides

notes:
	$(QUARTO) render --profile notes

report:
	$(QUARTO) render --profile report --to pdf

slides:
	$(QUARTO) render presentation

preview-notes:
	$(QUARTO) preview --profile notes --to html --port 4200 $(PREVIEW_FLAGS)

preview-report:
	$(QUARTO) preview --profile report --to $(REPORT_PREVIEW) --no-clean --port 4400 $(PREVIEW_FLAGS)

preview-slides:
	$(QUARTO) preview presentation --port 4300 $(PREVIEW_FLAGS)

.PHONY: macros

macros:
	python scripts/generate_macros.py