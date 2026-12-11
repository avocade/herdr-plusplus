# move-pane

Move the focused terminal pane to another space or tab on the same computer. The program
in it keeps running: an agent stays mid-conversation, a server keeps serving.

Press `cmd-shift-m` (or pick "Move this pane to another space" in the command palette),
type to filter, then Enter:

- **a space**: the pane joins that space's selected tab, beside the panes already there
- **space › tab**: another tab of that space, including tabs in the pane's own space
- **space › New tab**: a new tab there (always listed for the pane's own space; type
  "new" to see it for others)
- **New space**: a new space, named after the terminal's folder

It moves the *focused* pane. If an agent's pane has focus, the agent moves.

## Install

Copy `mods/move-pane` to `~/.config/herdr-app/mods/move-pane` (or run `make install`),
then add the key from `keys.json` to the `global` section of `~/.config/herdr-app/keys.json`:

```json
"cmd-shift-m": "mod.open:move-pane"
```

The palette entry works without the key.

## How it works

Herdr has no move command yet, so this uses what herdr-core already offers:

1. `terminal.park`: the pane goes away, the program keeps running.
2. `hc label <terminal> herdr.space=<id> herdr.tab=<id>`: Herdr adopts the terminal
   there (as a split in an existing tab; an id it doesn't know becomes a new space or
   tab) and turns keep back on, so it still comes back after a crash or reboot.

If anything fails after the park, the terminal is brought back as a tab in the current
space, so it never ends up running without a pane.

The pane disappears for a moment during the move. A space left with no panes closes.
Only spaces on this computer are listed.

We asked Herdr for a built-in `pane.move`; retire this mod when it ships.
