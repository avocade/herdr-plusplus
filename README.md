# herdr-plusplus

Mods for the [Herdr](https://herdr.dev) desktop app, for running a herd of coding agents.
Small things we wanted every day and Herdr doesn't have yet.

```sh
make            # list the targets
make run        # install every mod and check that it loads
```

| Mod | What it does |
| --- | --- |
| [move-pane](move-pane/) | Move a pane to another space or tab, with its program still running (`cmd-shift-m`) |

More to come: a status bar with the focused session's context, cost and Claude limits.

## Install

`make install` copies each mod folder into `~/.config/herdr-app/mods/` and prints the
key binding to add yourself. It changes nothing else: no `keys.json` edits, no settings,
no hooks, no files outside that folder. It refuses to write through a symlinked mod folder.

By hand: copy a folder into `~/.config/herdr-app/mods/`, then follow its README.

Tested with herdr-app 0.1.21 and herdr-core 0.1.23 on macOS.

## Credits

By Oskar Boëthius Lissheim ([@avocade](https://github.com/avocade)).

MIT licence.
