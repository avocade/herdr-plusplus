#!/usr/bin/env bash
# statusline-tap.sh: feeds Herdr's Claude status bar. Use it as Claude Code's
# status line command, in front of your own (or alone):
#   "statusLine": {"type": "command", "command": "~/.config/herdr-app/mods/claude-status/statusline-tap.sh ~/.claude/statusline.sh"}
# Inside a Herdr terminal it saves Claude Code's status JSON (context, cost, limits)
# to ~/.cache/herdr-plusplus/agents/<terminal>.json, then hands the same input to
# the command you gave, whose output becomes the status line. Outside Herdr it only
# hands it on. Silent on failure; never blocks the line. Needs jq.
input=$(cat)
if [ -n "${HC_TERMINAL_ID:-}" ] && command -v jq >/dev/null 2>&1; then
  d="$HOME/.cache/herdr-plusplus/agents"
  tmp="$d/.$HC_TERMINAL_ID.$$"
  mkdir -p "$d" 2>/dev/null \
    && printf '%s' "$input" | jq -c --argjson at "$(date +%s)" '. + {herdr_at: $at}' > "$tmp" 2>/dev/null \
    && mv -f "$tmp" "$d/$HC_TERMINAL_ID.json" 2>/dev/null || rm -f "$tmp" 2>/dev/null
fi
[ $# -gt 0 ] && printf '%s' "$input" | "$@"
exit 0
