# Claude status

A 28px status bar along the bottom of the work area for a herd of Claude Code sessions: the
focused session's model, context left and cost on the left; Claude's 5-hour and weekly limits,
what all live sessions have cost, and how many agents are working or need you on the right.

![Claude status](preview.png)

## What you see

- One row, 28px high, 14px side padding, the theme's `chrome` color with a 1px `border` line on
  top, 11.8px type in `muted`, nothing wrapping.
- Left, for the focused agent: its program icon (13px) and model name (`foreground`, e.g.
  "Opus 5.5"); a 56×5px bar filled by context used plus "N% context left", green (`ansi2`) under
  80% used, yellow (`ansi3`) from 80%, red (`blocked`) from 95%; the session's cost ("$4.20").
  A remote agent says "numbers stay on its machine"; a Claude session before its first turn,
  "no numbers yet".
- Right: "5h" and "week" chips, each a 34×5px bar and a percentage (`muted`, `ansi3` from 70%,
  `blocked` from 90%), with "· 2h 10m" to the reset once at 70% or more; a 1×12px divider;
  "$12.50 in 3 live sessions"; a divider; "5 agents", "2 working" (`working`), "1 needs you"
  (`blocked`).

## How it behaves

- Follows focus: the left side always describes the focused agent.
- Updates as Claude Code writes new numbers, at every turn; the reset times tick every minute.
- "N need you" is clickable: `agent.focus` on the first blocked agent.
- Limits come from whichever session saw them last.

## Built from

- One mod, `mods/claude-status` (`"place": "none"`), placed in a layout as a block:
  `{ "id": "status", "type": "block", "size": { "px": 28 }, "content": { "mod": "claude-status" } }`
  at the bottom of `main`'s `work` column (where `work-bottom` is).
- `statusline-tap.sh`, chained in front of the person's own Claude Code status line command:
  inside a Herdr terminal (`HC_TERMINAL_ID` set) it writes Claude Code's status JSON plus
  `herdr_at` to `~/.cache/herdr-plusplus/agents/<terminal>.json` (write a temp file, then `mv`),
  then pipes the same input to the command after it. Needs `jq`.
- `herdr` functions: `agents`, `focused`, `watchFolder`, `readTextFile`, `home`, `theme`,
  `checking`, `run`. Fields read: `context_window.used_percentage`,
  `context_window.remaining_percentage`, `cost.total_cost_usd`, `model.display_name`,
  `rate_limits.five_hour` / `seven_day` (`used_percentage`, `resets_at`).

## Watch out

- Claude Code hands its status JSON only to the status line command, so the tap is required;
  never edit the person's settings for them, show the line to add.
- `watchFolder` rejects while the folder doesn't exist: retry with `cx.sleep(10000)`.
- Only load files for addresses that look like `t…` (no `/`): remote agents have no file.
- Return early from `init` under `checking()`, or `herdr-app check` waits on the watch.

## Done when

- With the tap in place, a Claude Code turn in a Herdr pane makes its context and cost appear
  when that pane is focused.
- Focusing another Claude pane switches the left side to its numbers.
- The 5h and week chips show the plan's usage; the total counts every live session.
- A blocked agent shows "1 needs you", and clicking it focuses that agent.
