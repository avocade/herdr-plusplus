// Move pane: send the focused terminal pane to another space or tab on this
// computer, with its program still running (cmd-shift-m, or the palette).
// Picking a space puts the pane beside the others in that space's selected tab;
// "<space> › <tab>" picks another tab; "› New tab" and "New space" make one.
// Herdr has no move command yet (requested 2026-12-11), so this is the tested
// workaround: terminal.park (pane goes, program keeps running, keep turns off),
// then label the terminal with the target space and tab; Herdr adopts it there
// (as a split in an existing tab) and turns keep back on. If anything fails after
// the park, the terminal is kept again as a tab where you are, never left hidden.
// Props (for agents and tests): { terminal } moves that terminal instead of the
// focused one; { filter } starts the list filtered; { go: { space, tab } } moves
// at once (tab null: a new tab).
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { exec, hc, run, focused, spaces, panes, props, closeOverlay, notify, theme } from "herdr";

const hex = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
const pause = () => exec("sleep", ["0.15"]).catch(() => null);

async function record(t) {
  const r = await hc(["get", t, "--json"]);
  if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim() || `hc get ${t} failed`);
  return JSON.parse(r.stdout);
}

// Polls `test` about every 150 ms until it returns true, at most `tries` times.
async function until(test, tries) {
  for (let i = 0; i < tries; i++) {
    if (await test()) return true;
    await pause();
  }
  return false;
}

export default class MovePane extends View {
  init(_props, cx) {
    const p = props() ?? {};
    const f = focused();
    const terminal = p.terminal ?? (f?.shown ? null : f?.terminal ?? null);
    const pane = terminal ? panes().find((x) => x.terminal === terminal) : null;
    const here = spaces().find((s) => s.tabs.some((t) => t.id === pane?.tab));
    this.why = !terminal ? (f?.shown ? "This pane is showing another terminal for now." : "The focused pane is not a terminal.") :
      !pane ? `${terminal} has no pane to move.` :
      here?.machine ? "Only spaces on this computer for now." : null;
    this.source = this.why ? null : { terminal, tab: pane.tab, space: here?.id };
    this.filter = p.filter ?? "";
    this.at = 0;
    this.busy = false;
    this.error = null;
    this.input = InputState.new({ placeholder: "Move to a space or tab…", value: this.filter });
    this.input.on("change", (_e, cx) => { this.filter = this.input.value(); this.at = 0; cx.notify(); });
    this.input.on("submit", (_e, cx) => { this.pick(this.rows()[this.at]); cx.notify(); });
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
    this.handle = cx.focus_handle();
    // One worker, started here: clicks and Enter only hand it a target.
    this.next = null;
    cx.spawn(async (cx) => {
      for (;;) {
        const target = await new Promise((resolve) => { this.next = resolve; });
        await this.moveNow(target, cx);
      }
    });
    if (p.go && this.source) cx.timer.after(50, () => this.pick({ space: p.go.space, tab: p.go.tab ?? null, title: "test" }));
  }

  close() { if (props()?.overlay) closeOverlay(props().overlay); }

  pick(row) {
    if (!row || !this.source || this.busy || !this.next) return;
    this.busy = true;
    this.error = null;
    this.next(row);
  }

  // Rows in space order: a space's row targets its selected tab; its other tabs
  // follow; "› New tab" shows for the pane's own space, or when the filter asks.
  rows() {
    if (!this.source) return [];
    const words = this.filter.toLowerCase().split(/\s+/).filter(Boolean);
    const match = (text) => words.every((w) => text.toLowerCase().includes(w));
    const out = [];
    for (const s of spaces().filter((s) => !s.machine)) {
      const selected = s.tabs.find((t) => t.active) ?? s.tabs[0];
      const many = s.tabs.length > 1;
      if (selected && selected.id !== this.source.tab) {
        out.push({ space: s.id, tab: selected.id, title: s.name, sub: many ? `into tab ${selected.name}` : "beside its panes", key: `${s.name} ${s.folder}` });
      }
      for (const t of s.tabs) {
        if (t.id === selected?.id || t.id === this.source.tab) continue;
        out.push({ space: s.id, tab: t.id, title: `${s.name} › ${t.name}`, sub: "into this tab", key: `${s.name} ${t.name} ${s.folder}`, dim: true });
      }
      const own = s.id === this.source.space;
      const nt = { space: s.id, tab: null, title: `${s.name} › New tab`, sub: own ? "this space" : "new tab", key: `${s.name} new tab ${s.folder}`, dim: true };
      if (own || (words.length && match(nt.key))) out.push(nt);
    }
    out.push({ space: null, tab: null, title: "New space", sub: "named after its folder", key: "new space" });
    return words.length ? out.filter((r) => match(r.key)) : out;
  }

  async moveNow(target, cx) {
    const { terminal } = this.source;
    cx.notify();
    const space = target.space ?? `sp${hex(32)}`;
    const tab = target.tab ?? `tb${hex(32)}`;
    let parked = false;
    try {
      run("terminal.park", { terminal });
      parked = await until(async () => !(await record(terminal)).labels?.["herdr.space"], 40);
      if (!parked) throw new Error("Herdr did not let go of the pane in time.");
      const r = await hc(["label", terminal, `herdr.space=${space}`, `herdr.tab=${tab}`]);
      if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim() || "hc label failed");
      const adopted = await until(async () => panes().some((p) => p.terminal === terminal), 40);
      if (!adopted) throw new Error("Herdr did not pick the terminal up in its new place.");
      const rec = await record(terminal);
      if (!props()?.go) run("pane.focus", { terminal });
      notify({ title: `Moved ${terminal}`, body: `${target.title}${rec.keep ? "" : ` (keep is off: hc keep ${terminal})`}`, level: rec.keep ? "success" : "warning", timeout: 4000 });
      this.busy = false;
      this.close();
    } catch (e) {
      this.error = String(e?.message ?? e);
      if (parked && !panes().some((p) => p.terminal === terminal)) {
        await hc(["label", terminal, "herdr.space=", "herdr.tab="]).catch(() => null);
        run("terminal.keep", { terminal, place: "tab" });
        this.error += " It is back as a tab here.";
      }
      notify({ title: `Could not move ${terminal}`, body: this.error, level: "error", timeout: 8000 });
      this.busy = false;
    }
    cx.notify();
  }

  render(cx) {
    const t = theme();
    const rows = this.rows();
    if (this.at >= rows.length) this.at = Math.max(0, rows.length - 1);
    return v_flex().id("move-pane").track_focus(this.handle)
      .size_full().min_h(0).p(18).gap(10).bg(t.popover).text_size(13)
      .on_key_down((e, cx) => {
        const k = e.key;
        if (k === "escape") return this.close();
        if (k === "down" && rows.length) this.at = (this.at + 1) % rows.length;
        else if (k === "up" && rows.length) this.at = (this.at + rows.length - 1) % rows.length;
        else return;
        cx.stop_propagation();
        cx.notify();
      })
      .child(h_flex().items_center().gap(10)
        .child(div().text_size(15).font_semibold().text_color(t.foreground).child("Move pane to…"))
        .child(div().text_size(12).text_color(t.dim).child(this.source?.terminal ?? ""))
        .child(div().flex_1())
        .child(div().id("mp-esc").px(6).py(2).rounded(5).text_size(11).text_color(t.dim).cursor_pointer()
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(() => this.close()).child("Esc")))
      .child(h_flex().h(36).flex_none().px(10).gap(8).items_center().rounded(9).border_1().border_color(t.accent).bg(t.background)
        .child(svg("mods/workspace-chrome/search.svg").size(15).text_color(t.dim))
        .child(Input.new(this.input).flex_1().h_full().text_size(12.8).text_color(t.foreground)))
      .when(Boolean(this.why), (el) => el.child(div().text_size(12.5).text_color(t.accent).child(this.why)))
      .when(Boolean(this.error), (el) => el.child(div().text_size(12.5).text_color(t.blocked).child(this.error)))
      .when(this.busy, (el) => el.child(div().text_size(12).text_color(t.muted).child("Moving…")))
      .child(v_flex().flex_1().min_h(0).overflow_y_scrollbar().gap(2)
        .children(this.busy ? [] : rows.map((r, i) => h_flex().id(`mp-${i}`).flex_none().px(12).py(8).gap(10).items_center().rounded(8)
          .cursor_pointer().bg(i === this.at ? t.raised : t.popover).hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => { this.at = i; this.pick(r); cx.notify(); })
          .child(div().flex_1().min_w(0).truncate().text_size(13).text_color(r.dim ? t.muted : t.foreground).child(r.title))
          .child(div().flex_none().text_size(11).text_color(t.dim).child(r.sub)))));
  }
}
