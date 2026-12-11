// Claude status: a status bar for Herdr with the focused Claude Code session's
// context left and cost, Claude's 5-hour and weekly limits, what all live
// sessions have cost, and how many agents are working or need you.
//
// Numbers come from statusline-tap.sh (beside this file), which saves Claude
// Code's own status JSON per Herdr terminal in ~/.cache/herdr-plusplus/agents/
// <terminal>.json: the same numbers the terminal's status line shows. Read-only
// here. Agents on other machines and non-Claude agents have no file, so they
// show no numbers.
import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, focused, theme, home, readTextFile, watchFolder, checking, run } from "herdr";

const dir = () => `${home()}/.cache/herdr-plusplus/agents`;
const money = (n) => (n >= 100 ? `$${Math.round(n)}` : `$${n.toFixed(2)}`);
const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);

function left(at) {
  const s = Math.max(0, Math.round(at - Date.now() / 1000));
  const m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return d >= 1 ? `${d}d ${h % 24}h` : h >= 1 ? `${h}h ${m % 60}m` : `${m}m`;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

export default class ClaudeStatus extends View {
  init(_props, cx) {
    this.info = {};
    if (checking()) return;
    cx.spawn(async (cx) => {
      await this.loadAll();
      cx.notify();
      for (;;) {
        let changed;
        try {
          this.watch = watchFolder(dir());
          changed = await this.watch;
        } catch (_) {
          // No folder yet, or the watch was reclaimed: look again in a while.
          await cx.sleep(10000);
          changed = [dir()];
        }
        if (changed.some((p) => p === dir() || p === `${dir()}/`)) await this.loadAll();
        else for (const p of changed) await this.load(p.split("/").pop().replace(/\.json$/, ""));
        cx.notify();
      }
    });
    // Reset times and "x min ago" move on their own.
    cx.timer.every(60000, (cx) => cx.notify());
  }

  async close() {
    this.watch?.cancel?.();
  }

  async load(address) {
    if (!/^t[0-9a-z]+$/.test(address)) return;
    const text = await readTextFile(`${dir()}/${address}.json`).catch(() => null);
    try {
      this.info[address] = text ? JSON.parse(text) : undefined;
    } catch (_) {}
  }

  async loadAll() {
    for (const a of agents()) if (!a.address.includes("/")) await this.load(a.address);
  }

  // The newest limits any session has seen (each status line carries them).
  limits() {
    let best = null;
    for (const v of Object.values(this.info)) if (v?.rate_limits && (!best || (v.herdr_at ?? 0) > (best.herdr_at ?? 0))) best = v;
    return best?.rate_limits ?? null;
  }

  chip(t, label, pct, resets) {
    const color = pct >= 90 ? t.blocked : pct >= 70 ? t.ansi3 : t.muted;
    return h_flex().gap(5).items_center().flex_none()
      .child(div().text_color(t.dim).child(label))
      .child(div().w(34).h(5).rounded(3).bg(t.border).child(div().h_full().rounded(3).bg(color).w(Math.max(2, Math.min(34, (34 * pct) / 100)))))
      .child(div().text_color(color).child(`${Math.round(pct)}%`))
      .when(num(resets) != null && pct >= 70, (el) => el.child(div().text_color(t.dim).child(`· ${left(resets)}`)));
  }

  render() {
    const t = theme();
    const list = agents();
    const f = focused();
    const me = list.find((a) => a.address === (f?.agent ?? f?.terminal)) ?? list.find((a) => a.focused);
    const v = me ? this.info[me.address] : null;
    const used = num(v?.context_window?.used_percentage);
    const leftPct = num(v?.context_window?.remaining_percentage) ?? (used != null ? 100 - used : null);
    const cost = num(v?.cost?.total_cost_usd);
    const ctxColor = used == null ? t.muted : used >= 95 ? t.blocked : used >= 80 ? t.ansi3 : t.ansi2;

    const live = list.filter((a) => this.info[a.address]);
    const total = live.reduce((s, a) => s + (num(this.info[a.address]?.cost?.total_cost_usd) ?? 0), 0);
    const lim = this.limits();
    const five = num(lim?.five_hour?.used_percentage), week = num(lim?.seven_day?.used_percentage);
    const needs = list.filter((a) => a.status === "blocked").length;
    const working = list.filter((a) => a.status === "working").length;

    const sep = () => div().w(1).h(12).bg(t.border).flex_none();
    return h_flex().id("root").size_full().px(14).gap(12).items_center().bg(t.chrome).border_t(1).border_color(t.border)
      .text_size(11.8).text_color(t.muted).whitespace_nowrap()
      // The focused session.
      .when(Boolean(me), (el) => el
        .child(h_flex().gap(6).items_center().flex_none().min_w(0)
          .when(Boolean(icon(me.program, 13, t.foreground)), (x) => x.child(icon(me.program, 13, t.foreground)))
          .child(div().text_color(t.foreground).child(v?.model?.display_name ?? me.program?.name ?? "Agent")))
        .when(leftPct != null, (x) => x.child(h_flex().gap(6).items_center().flex_none()
          .child(div().w(56).h(5).rounded(3).bg(t.border).child(div().h_full().rounded(3).bg(ctxColor).w(Math.max(2, (56 * (used ?? 0)) / 100))))
          .child(div().text_color(ctxColor).child(`${Math.round(leftPct)}% context left`))))
        .when(cost != null, (x) => x.child(div().text_color(t.foreground).child(money(cost))))
        .when(!v, (x) => x.child(div().text_color(t.dim).child(me.address.includes("/") ? "numbers stay on its machine" : "no numbers yet"))))
      .child(div().flex_1())
      // Claude's plan limits, then the whole herd.
      .when(five != null, (el) => el.child(this.chip(t, "5h", five, lim.five_hour?.resets_at)))
      .when(week != null, (el) => el.child(this.chip(t, "week", week, lim.seven_day?.resets_at)))
      .when(five != null || week != null, (el) => el.child(sep()))
      .when(live.length > 0, (el) => el.child(div().flex_none().child(`${money(total)} in ${live.length} live ${live.length === 1 ? "session" : "sessions"}`)))
      .child(sep())
      .child(h_flex().gap(6).items_center().flex_none()
        .child(div().child(`${list.length} ${list.length === 1 ? "agent" : "agents"}`))
        .when(working > 0, (x) => x.child(div().text_color(t.working).child(`${working} working`)))
        .when(needs > 0, (x) => x.child(div().id("needs").text_color(t.blocked).cursor_pointer()
          .on_click(() => { const b = list.find((a) => a.status === "blocked"); if (b) run("agent.focus", { terminal: b.address }); })
          .child(`${needs} ${needs === 1 ? "needs" : "need"} you`))));
  }
}
