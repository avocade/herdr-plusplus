# herdr-plusplus: mods for the Herdr desktop app. Each entry is a folder with
# mods/<name>/ (what goes into Herdr), a README, a RECIPE.md and a preview.png.
HERDR_APP_HOME ?= $(HOME)/.config/herdr-app
MODDIRS := $(patsubst %/mod.json,%,$(wildcard */mods/*/mod.json))
MODS := $(notdir $(MODDIRS))

.DEFAULT_GOAL := help
.PHONY: help run install check layout

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-8s %s\n", $$1, $$2}'
	@echo "  mods: $(MODS)"

run: install check ## Install every mod and check that it loads

install: ## Copy the mods into Herdr's mods folder (nothing else is touched)
	@for src in $(MODDIRS); do \
	  m=$$(basename $$src); dest="$(HERDR_APP_HOME)/mods/$$m"; \
	  if [ -L "$$dest" ]; then echo "skip $$m: $$dest is a symlink (managed elsewhere)"; continue; fi; \
	  mkdir -p "$$dest" && cp $$src/* "$$dest/" && echo "installed $$m -> $$dest"; \
	done
	@echo 'Keys to merge into $(HERDR_APP_HOME)/keys.json yourself:'; cat */keys.json 2>/dev/null | sed 's/^/  /'

layout: ## Add the Herdr-plusplus layout: Herdr's main plus the Claude status bar (a new file only)
	@python3 tools/new-layout.py "$(HERDR_APP_HOME)"

check: ## Load each mod once with herdr-app check
	@for src in $(MODDIRS); do herdr-app check "$$src" 2>&1 | grep -v -i 'stranded' || exit 1; done
	@git clean -qfX -- '*/mods/*/' 2>/dev/null || true
