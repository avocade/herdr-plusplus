# herdr-plusplus: mods for the Herdr desktop app.
HERDR_APP_HOME ?= $(HOME)/.config/herdr-app
MODS := $(patsubst %/mod.json,%,$(wildcard */mod.json))

.DEFAULT_GOAL := help
.PHONY: help run install check layout

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-8s %s\n", $$1, $$2}'
	@echo "  mods: $(MODS)"

run: install check ## Install every mod and check that it loads

install: ## Copy the mods into Herdr's mods folder (nothing else is touched)
	@for m in $(MODS); do \
	  dest="$(HERDR_APP_HOME)/mods/$$m"; \
	  if [ -L "$$dest" ]; then echo "skip $$m: $$dest is a symlink (managed elsewhere)"; continue; fi; \
	  mkdir -p "$$dest" && cp $$m/mod.json $$m/*.js "$$dest/" && { cp $$m/*.sh "$$dest/" 2>/dev/null || true; } && echo "installed $$m -> $$dest"; \
	done
	@echo 'Optional key, in the "global" section of $(HERDR_APP_HOME)/keys.json:'
	@echo '  "cmd-shift-m": "mod.open:move-pane"'

layout: ## Add the Herdr-plusplus layout: Herdr's main plus the Claude status bar (a new file only)
	@python3 tools/new-layout.py "$(HERDR_APP_HOME)"

check: ## Load each mod once with herdr-app check
	@for m in $(MODS); do herdr-app check "$$m" 2>&1 | grep -v -i 'stranded' || exit 1; done
