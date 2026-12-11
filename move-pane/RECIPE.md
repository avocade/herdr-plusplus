# Move pane

A popup for moving the focused terminal pane to another space or tab on the same computer,
with its program still running. Press `cmd-shift-m`, type a few letters of a space, press
Enter: the pane leaves its tab and appears beside the panes of that space's selected tab, mid
whatever it was doing.

![Move pane](preview.png)

## What you see

- A popup at the top of the window (offset 40, width 520, 60% of the window's height) on the
  theme's `popover` color, 18px padding.
- Header: "Move pane to…" (15px, semibold) and the terminal's address (`t7`, 12px, `dim`),
  an "Esc" chip on the right.
- A filter field (36px high, 9px radius, `accent` border, `background` fill) with the
  workspace-chrome search icon and the placeholder "Move to a space or tab…".
- A list of rows (13px title, 11px `dim` note on the right, 8px radius, the highlighted row on
  `raised`), in space order:
  - **a space** by name: note "beside its panes", or "into tab N" when it has several tabs;
  - **space › tab** for each of its other tabs (muted): note "into this tab";
  - **space › New tab** (muted): note "this space" for the pane's own space, "new tab" otherwise;
  - **New space** last: note "named after its folder".
- While moving, the list gives way to "Moving…" (`muted`). Errors show above the list in
  `blocked` red.

## How it behaves

- Opens on `cmd-shift-m` or the palette entry "Move this pane to another space".
- The source is the focused pane's terminal. A mod pane, a pane showing another terminal for now,
  or a space on another machine shows a one-line reason instead of a list.
- Typing filters by space name, tab name and the space's folder; every word must match. The pane's
  own tab is never listed. "› New tab" rows for other spaces appear only when the filter matches
  them (type "new").
- Up and down move the highlight (wrapping), Enter or a click moves to the highlighted row,
  Esc closes.
- A move: the pane disappears, then appears in its new place a moment later and takes focus; a
  toast says "Moved t7" with the target. Into an existing tab it lands as a split beside the
  panes there. A space left without panes closes.
- Agent status needs nothing special: the agent keeps running and keeps reporting.

## Built from

- One mod, `mods/move-pane`: `mod.json` with `"place": "none"`, `"focusable": true`, a popup
  `overlay`, and a `palette` entry running `mod.open {name: "move-pane"}`. `keys.json` binds
  `cmd-shift-m` to `mod.open:move-pane` in `global`.
- `herdr` functions: `focused`, `panes`, `spaces`, `hc`, `exec`, `run`, `notify`, `props`,
  `closeOverlay`, `theme`. gpui-base `InputState` / `Input` for the filter (`change`, `submit`).
- The move, since Herdr has no move command:
  1. `run("terminal.park", {terminal})`: the pane goes, the program keeps running, keep turns off.
  2. Poll `hc get <t> --json` until its `herdr.space` label is gone.
  3. `hc label <t> herdr.space=<space id> herdr.tab=<tab id>`; a new tab or space gets a fresh id
     (`tb` / `sp` + 32 hex characters), which Herdr turns into a new tab or space.
  4. Poll `panes()` until the terminal has a pane again (Herdr adopts it and turns keep back on),
     then `pane.focus {terminal}` and a success toast.
- Props for agents and tests: `{ terminal }` moves that terminal instead of the focused one,
  `{ filter }` starts filtered, `{ go: { space, tab } }` moves at once.

## Watch out

- Relabelling a terminal that still has a pane does nothing: park first.
- Mods have no `setTimeout`; the polls wait with `exec("sleep", ["0.15"])`, at most 40 tries each.
- Start the async work from a `cx.spawn` in `init` (a worker that waits for a picked target);
  clicks and Enter only hand it the target.
- If anything fails after the park, label the terminal out of Herdr (`herdr.space=`,
  `herdr.tab=`) and `terminal.keep {terminal, place: "tab"}`, so it is never left without a pane.
- A mod only runs while it is on screen; a mod tab in the background never starts.
- It moves the focused pane. With an agent's pane focused, the agent moves.

## Done when

- `cmd-shift-m` on a shell opens the popup with the shell's address in the header.
- Picking another space puts the shell beside that space's panes; `hc get <t>` shows the same
  `pid` and `keep: true`, and its scrollback is intact.
- Picking "› New tab" in the pane's own space moves it to a new tab there.
- "New space" makes a space named after the shell's folder.
- Typing filters the list; Enter moves to the top row.
