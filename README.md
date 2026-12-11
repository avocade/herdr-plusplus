# herdr-plusplus

Mods for the [Herdr](https://herdr.dev) desktop app, for running a herd of coding agents.
Small things we wanted every day and Herdr doesn't have yet.

```sh
make            # list the targets
make run        # install every mod and check that it loads
make layout     # add the herdr-plusplus layout (one new file)
```

| Mod | What it does |
| --- | --- |
| [move-pane](move-pane/) | Move a pane to another space or tab, with its program still running (`cmd-shift-m`) |
| [claude-status](claude-status/) | A status bar: the focused Claude session's context and cost, Claude's limits, the whole herd |

`make layout` adds a `herdr-plusplus` layout: Herdr's own `main` with the status bar.

## Install

`make install` copies each mod folder into `~/.config/herdr-app/mods/` and prints the
key binding to add yourself. It changes nothing else: no `keys.json` edits, no settings,
no hooks, no files outside that folder. It refuses to write through a symlinked mod folder.
The status bar needs one line in Claude Code's settings, which you add yourself: see
[claude-status](claude-status/).

By hand: copy a mod's `mods/<name>/` folder into `~/.config/herdr-app/mods/`, then follow its README.

Tested with herdr-app 0.1.21 and herdr-core 0.1.23 on macOS.

## Credits

By Oskar Boëthius Lissheim ([@avocade](https://github.com/avocade)).

MIT licence.
