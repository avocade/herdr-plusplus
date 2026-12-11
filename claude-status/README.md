# claude-status

A status bar along the bottom of Herdr, for a herd of Claude Code sessions:

- **the focused session**: its model, how much context is left, what it has cost
- **Claude's plan limits**: the 5-hour and weekly windows, with the reset time once you pass 70%
- **the herd**: what all live sessions have cost together, how many agents are working,
  and how many need you (click to jump to one)

The numbers are Claude Code's own, the same ones its status line gets. Agents on other
machines and other agents than Claude show no numbers.

## Install

Three steps, all by hand or with `make`; nothing edits your settings for you.

1. **The mod**: `make install` (or copy `mods/claude-status` to `~/.config/herdr-app/mods/claude-status`).

2. **The tap**: Claude Code hands its status JSON only to its status line command, so put
   `statusline-tap.sh` in front of yours in `~/.claude/settings.json`:

   ```json
   "statusLine": {
     "type": "command",
     "command": "~/.config/herdr-app/mods/claude-status/statusline-tap.sh ~/.claude/statusline.sh"
   }
   ```

   Inside a Herdr terminal it saves a copy to `~/.cache/herdr-plusplus/agents/<terminal>.json`,
   then passes the same input on to your command, whose output stays your status line.
   With no command after it, the status line is empty. Needs `jq`.

3. **A place in a layout**: `make layout` writes a new layout, `herdr-plusplus`: Herdr's own
   `main` with the bar at the bottom. It creates that one file and changes nothing else.
   Then `herdr-app do layout.switch --name herdr-plusplus`.

   For a layout of your own, add this block at the bottom of a column:

   ```json
   { "id": "status", "type": "block", "size": { "px": 28 }, "content": { "mod": "claude-status" } }
   ```

Sessions show numbers from their next turn on.
