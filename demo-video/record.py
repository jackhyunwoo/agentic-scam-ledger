#!/usr/bin/env python3
"""Record the AgentShield 2-minute demo against the live site with Playwright.

Timeline is driven from the word timestamps of the user's own voice recording
(105.05 s). The recording browser renders the live page at a native 1920x1080
viewport with CSS zoom 1.2 (so the 1120px layout fills the frame), injects a
small cursor pointer, and stretches only the simulator log reveal cadence
(window.setTimeout with 320 ms) so the terminal lines land on the narration.
Page content and logic are untouched.
"""
import json
import os
import sys
import time

os.environ.setdefault(
    "LD_LIBRARY_PATH",
    "/workspace/tmp/chromelibs/usr/lib/x86_64-linux-gnu:/workspace/tmp/chromelibs/lib/x86_64-linux-gnu",
)

from playwright.sync_api import sync_playwright  # noqa: E402

URL = "https://jackhyunwoo.github.io/agentic-scam-ledger/"
BASE = "/workspace/work/hackathons/open-agentic-web/demo-video"
RUN = sys.argv[1] if len(sys.argv) > 1 else "run2"
OUT = os.path.join(BASE, RUN)
os.makedirs(os.path.join(OUT, "video"), exist_ok=True)

VIEW_W, VIEW_H = 1920, 1080
ZOOM = 1.2
HEADER = 78  # 65 css px * 1.2 zoom

CHECK_TEXT = "국민은행입니다. 계정이 정지되었습니다. 지금 바로 kb-secure-login.example 에서 확인하세요."
REPORT_TARGET = "courier-fee-check.example"
REPORT_SUMMARY = "A text said my parcel was held at customs and asked me to pay 12,000 won by card."
REPORT_INDICATORS = "customs fee, asks for card details"

# The simulator for https://kb-secure-login.example/pay/verify emits 9 lines
# (cmd, policy, manifest, tool call, risk score, ledger match, +26, +16, BLOCK)
# then the verdict banner. Delays between reveals are chosen so each line lands
# on the narration:
#   click 45.36 -> pay 480,000 | 49.50 manifest | 54.20 check_target |
#   56.53 risk score 100 BLOCK | 57.33 ledger match | 57.73 +26 | 58.13 +16 |
#   59.63 BLOCK halted | 60.43 verdict banner
SIM_DELAYS = [2040, 2100, 4700, 2330, 800, 400, 400, 1500, 800]

INIT_SCRIPT = """
(() => {
  const orig = window.setTimeout.bind(window);
  window.__simDelays = null;
  window.__simIdx = 0;
  window.setTimeout = function (fn, delay, ...args) {
    if (delay === 320 && window.__simDelays) {
      const arr = window.__simDelays;
      const d = arr[Math.min(window.__simIdx, arr.length - 1)];
      window.__simIdx += 1;
      return orig(fn, d, ...args);
    }
    return orig(fn, delay, ...args);
  };
})();
"""

CURSOR_JS = r"""
() => {
  document.documentElement.style.zoom = '1.2';
  document.documentElement.style.scrollBehavior = 'auto';
  const st = document.createElement('style');
  st.textContent = `
    #__cur { position: fixed; left: 0; top: 0; width: 15px; height: 15px; margin: -7.5px 0 0 -7.5px;
      border-radius: 50%; background: rgba(255,255,255,.95); z-index: 2147483647; pointer-events: none;
      opacity: 0; zoom: 0.8333333;
      box-shadow: 0 0 0 2.5px #22d3ee, 0 0 14px 3px rgba(34,211,238,.8); }
    #__rip { position: fixed; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%;
      border: 3px solid rgba(34,211,238,.95); z-index: 2147483646; pointer-events: none; opacity: 0;
      zoom: 0.8333333; }
  `;
  document.head.appendChild(st);
  const c = document.createElement('div');
  c.id = '__cur';
  document.body.appendChild(c);
  document.addEventListener('mousedown', (e) => {
    const r = document.createElement('div');
    r.id = '__rip';
    r.style.left = e.clientX + 'px';
    r.style.top = e.clientY + 'px';
    r.style.transition = 'transform .45s ease-out, opacity .45s ease-out';
    document.body.appendChild(r);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      r.style.transform = 'scale(3.4)';
      r.style.opacity = '1';
      r.style.opacity = '0';
    }));
    setTimeout(() => r.remove(), 600);
  }, true);
  window.__setCur = (x, y, op) => {
    c.style.left = x + 'px'; c.style.top = y + 'px';
    if (op !== undefined) c.style.opacity = String(op);
  };
  window.__centerOf = (sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  };
  window.__fracOf = (sel, fx, fy) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return { x: r.left + r.width * fx, y: r.top + r.height * fy, w: r.width, h: r.height };
  };
  window.__textRect = (sel, phrase) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const i = node.textContent.indexOf(phrase);
      if (i >= 0) {
        const r = document.createRange();
        r.setStart(node, i);
        r.setEnd(node, i + phrase.length);
        const b = r.getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + b.height / 2, l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height };
      }
    }
    const b = el.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2, l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height };
  };
  window.__absTop = (sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    return e.getBoundingClientRect().top + window.scrollY;
  };
  window.__absBottom = (sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    return e.getBoundingClientRect().bottom + window.scrollY;
  };
}
"""


def main() -> int:
    events = []
    event_log = []

    with sync_playwright() as p:
        browser = p.chromium.launch()
        t_ctx = time.monotonic()
        context = browser.new_context(
            viewport={"width": VIEW_W, "height": VIEW_H},
            device_scale_factor=1,
            record_video_dir=os.path.join(OUT, "video"),
            record_video_size={"width": VIEW_W, "height": VIEW_H},
            reduced_motion="no-preference",
        )
        context.add_init_script(INIT_SCRIPT)
        page = context.new_page()
        page.goto(URL, wait_until="load")
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(1500)
        page.evaluate(CURSOR_JS)
        for _ in range(40):
            st = page.evaluate("document.getElementById('assistant-status')?.textContent || ''")
            if "Connecting" not in st:
                break
            page.wait_for_timeout(250)
        print("assistant status:", page.evaluate("document.getElementById('assistant-status')?.textContent"))
        print("doc height:", page.evaluate("document.documentElement.scrollHeight"))

        state = {"x": 0.0, "y": 0.0, "shown": False}
        t0 = [0.0]

        def log(msg):
            print(f"[{time.monotonic() - t0[0]:7.2f}] {msg}", flush=True)

        def cur_set(x, y, dur=0.35, steps=14):
            if not state["shown"]:
                page.evaluate("(p) => window.__setCur(p.x, p.y, 1)", {"x": x, "y": y})
                state.update(x=x, y=y, shown=True)
                return
            x0, y0 = state["x"], state["y"]
            t_start = time.monotonic()
            for i in range(1, steps + 1):
                pr = i / steps
                e = pr * pr * (3 - 2 * pr)
                page.evaluate(
                    "(p) => window.__setCur(p.x, p.y)",
                    {"x": x0 + (x - x0) * e, "y": y0 + (y - y0) * e},
                )
                dt = t_start + dur * i / steps - time.monotonic()
                if dt > 0:
                    time.sleep(dt)
            state.update(x=x, y=y)

        def cur_to(sel, dur=0.35, fx=None, fy=None):
            if fx is None:
                c = page.evaluate("(s) => window.__centerOf(s)", sel)
            else:
                c = page.evaluate("([s, x, y]) => window.__fracOf(s, x, y)", [sel, fx, fy])
            if not c:
                log(f"!! cursor target missing: {sel}")
                return None
            cur_set(c["x"], c["y"], dur)
            return c

        def cur_to_text(sel, phrase, dur=0.35, side=None):
            c = page.evaluate("([s, t]) => window.__textRect(s, t)", [sel, phrase])
            if not c:
                log(f"!! text target missing: {sel} / {phrase}")
                return None
            x, y = c["x"], c["y"]
            if side == "left":
                x = c["l"] + 4
            elif side == "right":
                x = c["r"] + 12
            cur_set(x, y, dur)
            return c

        def click_center(x, y):
            page.wait_for_timeout(50)
            page.mouse.click(x, y)

        def click_sel(sel):
            c = page.evaluate("(s) => window.__centerOf(s)", sel)
            if not c:
                log(f"!! click target missing: {sel}")
                return
            click_center(c["x"], c["y"])

        def scroll_to_y(target, dur=0.5, steps=24):
            start = page.evaluate("window.scrollY")
            target = float(target)
            if abs(target - start) < 1:
                return
            t_start = time.monotonic()
            for i in range(1, steps + 1):
                pr = i / steps
                e = pr * pr * (3 - 2 * pr)
                page.evaluate("(y) => window.scrollTo(0, y)", start + (target - start) * e)
                dt = t_start + dur * i / steps - time.monotonic()
                if dt > 0:
                    time.sleep(dt)

        def scroll_to_el(sel, offset=-HEADER, dur=0.6):
            top = page.evaluate("(s) => window.__absTop(s)", sel)
            if top is None:
                log(f"!! scroll target missing: {sel}")
                return
            scroll_to_y(top + offset, dur)

        def scroll_to_result(offset, dur=0.45):
            top = page.evaluate("(s) => window.__absTop(s)", "#check-result")
            scroll_to_y(top + offset, dur)

        def scroll_bridge():
            bottom = page.evaluate("(s) => window.__absBottom(s)", "#agents")
            scroll_to_y(bottom - VIEW_H + 105, 0.55)

        def ev(t, name, fn):
            events.append({"t": float(t), "name": name, "fn": fn})

        # -------- schedule -----------------------------------------------------
        ev(0.80, "cursor_show_idle", lambda: cur_set(1300, 640, 0.01))
        ev(5.90, "cursor_brand", lambda: cur_to(".brand-mark", 0.45))
        ev(9.40, "cursor_hero_lead", lambda: cur_to_text(".hero .lead", "first page an AI agent reads", 0.4, side="left"))
        ev(12.45, "cursor_stat1", lambda: cur_to(".stat-card:nth-child(1)", 0.4, fx=0.87, fy=0.24))
        ev(14.30, "cursor_stat2", lambda: cur_to(".stat-card:nth-child(2)", 0.35, fx=0.87, fy=0.24))
        ev(15.65, "cursor_stat3", lambda: cur_to(".stat-card:nth-child(3)", 0.35, fx=0.9, fy=0.24))

        # --- check section + Korean toggle
        ev(18.35, "scroll_check", lambda: scroll_to_el("#check", -HEADER, 0.6))
        ev(19.10, "cursor_ko", lambda: cur_to("#lang-ko", 0.3))
        ev(19.55, "click_ko", lambda: click_sel("#lang-ko"))
        ev(20.35, "cursor_check_h2_ko", lambda: cur_to("#check h2", 0.35))
        ev(21.45, "cursor_en", lambda: cur_to("#lang-en", 0.25))
        ev(21.80, "click_en", lambda: click_sel("#lang-en"))
        ev(22.30, "cursor_textarea", lambda: cur_to("#check-input", 0.35))
        ev(23.45, "paste_message", lambda: page.fill("#check-input", CHECK_TEXT))
        ev(26.20, "cursor_check_btn", lambda: cur_to("#check-run", 0.35))
        ev(29.85, "click_check", lambda: (click_sel("#check-run"), log("check clicked")))
        ev(30.00, "scroll_result", lambda: scroll_to_result(-96, 0.5))
        ev(30.90, "cursor_ring", lambda: cur_to(".score-ring", 0.35))
        ev(33.00, "cursor_block_pill", lambda: cur_to(".verdict-line .pill", 0.3))
        ev(34.20, "cursor_sign_1", lambda: cur_to(".signal-list .signal-item:nth-child(1)", 0.35, fx=0.06, fy=0.5))
        ev(35.90, "cursor_sign_4", lambda: cur_to(".signal-list .signal-item:nth-child(4)", 0.3, fx=0.06, fy=0.5))
        ev(36.65, "scroll_similar", lambda: scroll_to_result(115, 0.35))
        ev(37.10, "cursor_similar_1", lambda: cur_to_text(".similar-list .similar-item:nth-child(1) .similar-id", "AS-2026-0001", 0.35, side="right"))
        ev(41.55, "cursor_similar_3", lambda: cur_to(".similar-list .similar-item:nth-child(3)", 0.35, fx=0.06, fy=0.3))

        # --- simulator
        ev(43.55, "scroll_sim", lambda: scroll_to_el("#simulator", -HEADER, 0.6))
        ev(44.35, "cursor_run", lambda: cur_to("#sim-run", 0.3))
        ev(45.20, "arm_sim_delays", lambda: page.evaluate("(d) => { window.__simIdx = 0; window.__simDelays = d; }", SIM_DELAYS))
        ev(45.36, "click_sim_run", lambda: (click_sel("#sim-run"), log("sim clicked")))
        ev(46.70, "cursor_sim_line1", lambda: cur_to("#sim-log li:nth-child(1)", 0.4, fx=0.06, fy=0.5))
        ev(49.60, "cursor_sim_line3", lambda: cur_to("#sim-log li:nth-child(3)", 0.3, fx=0.06, fy=0.5))
        ev(54.35, "cursor_sim_line4", lambda: cur_to("#sim-log li:nth-child(4)", 0.3, fx=0.06, fy=0.5))
        ev(56.65, "cursor_sim_line5", lambda: cur_to("#sim-log li:nth-child(5)", 0.3, fx=0.06, fy=0.5))
        ev(60.75, "cursor_sim_verdict", lambda: cur_to("#sim-verdict", 0.4, fx=0.55, fy=0.5))

        # --- agent access
        ev(63.00, "scroll_agents", lambda: scroll_to_el("#agents", -HEADER, 0.6))
        ev(64.85, "cursor_card1", lambda: cur_to(".file-card:nth-child(1)", 0.35, fx=0.88, fy=0.16))
        ev(66.35, "cursor_card2", lambda: cur_to(".file-card:nth-child(2)", 0.35, fx=0.88, fy=0.16))
        ev(68.05, "cursor_card3", lambda: cur_to(".file-card:nth-child(3)", 0.35, fx=0.88, fy=0.16))
        ev(69.65, "cursor_card4", lambda: cur_to(".file-card:nth-child(4)", 0.35, fx=0.88, fy=0.16))

        # --- assistant / BYOK
        ev(71.30, "scroll_assistant", lambda: scroll_to_el("#assistant", -HEADER, 0.6))
        ev(73.40, "cursor_assistant_status", lambda: cur_to("#assistant-status", 0.4))
        ev(76.20, "cursor_assistant_lead", lambda: cur_to_text("#assistant .section-lead", "this site does not pay for model calls", 0.4))

        # --- action bridge note (bottom of agents section)
        ev(79.30, "scroll_bridge", scroll_bridge)
        ev(80.20, "cursor_bridge_text", lambda: cur_to_text("#agents .hint", "Other agentic websites", 0.35, side="left"))
        ev(82.00, "cursor_bridge_link", lambda: cur_to_text("#agents .hint", "bridge/action-bridge.html", 0.35))

        # --- report form + ledger filter
        ev(84.05, "scroll_report", lambda: scroll_to_el("#report", -HEADER, 0.55))
        ev(84.62, "cursor_report_target", lambda: cur_to("#report-target", 0.25))
        ev(84.90, "click_report_target", lambda: click_sel("#report-target"))
        ev(84.93, "type_target", lambda: page.keyboard.type(REPORT_TARGET, delay=10))
        ev(85.38, "pick_category", lambda: page.select_option("#report-category", "smishing"))
        ev(85.40, "cursor_report_summary", lambda: cur_to("#report-summary", 0.25))
        ev(85.66, "click_report_summary", lambda: click_sel("#report-summary"))
        ev(85.68, "type_summary", lambda: page.keyboard.type(REPORT_SUMMARY, delay=8))
        ev(86.72, "cursor_report_indicators", lambda: cur_to("#report-indicators", 0.25))
        ev(86.98, "click_report_indicators", lambda: click_sel("#report-indicators"))
        ev(87.00, "type_indicators", lambda: page.keyboard.type(REPORT_INDICATORS, delay=8))
        ev(87.44, "cursor_report_submit", lambda: cur_to("#report-submit", 0.28))
        ev(87.74, "click_report_submit", lambda: (click_sel("#report-submit"), log("report submitted")))
        ev(87.84, "scroll_ledger", lambda: scroll_to_el("#ledger", -HEADER, 0.4))
        ev(88.28, "cursor_ledger_search", lambda: cur_to("#ledger-search", 0.25))
        ev(88.56, "click_ledger_search", lambda: click_sel("#ledger-search"))
        ev(88.60, "type_filter", lambda: page.keyboard.type("courier-fee", delay=18))
        ev(88.92, "cursor_local_row", lambda: cur_to("#ledger-body tr:first-child", 0.25, fx=0.85, fy=0.5))

        # --- back to assistant, then the two-agent network card, then the hero
        ev(90.05, "scroll_assistant2", lambda: scroll_to_el("#assistant", -HEADER, 0.65))
        ev(90.85, "cursor_chat_panel", lambda: cur_to("[data-ns-slot='chat']", 0.35))
        ev(92.05, "scroll_agents2", lambda: scroll_to_el("#agents", -HEADER, 0.5))
        ev(92.75, "cursor_card2_again", lambda: cur_to(".file-card:nth-child(2)", 0.35, fx=0.88, fy=0.16))
        ev(95.20, "cursor_card2_para", lambda: cur_to(".file-card:nth-child(2) p", 0.35, fx=0.12, fy=0.5))
        ev(96.30, "scroll_top", lambda: scroll_to_y(0, 0.75, 28))
        ev(97.40, "cursor_10years", lambda: cur_to_text(".hero h1", "10 years", 0.4))
        ev(100.15, "cursor_10minutes", lambda: cur_to_text(".hero h1", "10 minutes", 0.4))
        ev(102.30, "cursor_brand_end", lambda: cur_to(".brand-mark", 0.45))

        events.sort(key=lambda e: e["t"])

        # -------- run ----------------------------------------------------------
        t0[0] = time.monotonic()
        t_timeline = t0[0]
        print(f"timeline start; preroll = {t_timeline - t_ctx:.2f}s", flush=True)

        for e in events:
            dt = e["t"] - (time.monotonic() - t0[0])
            if dt > 0:
                time.sleep(dt)
            start = time.monotonic() - t0[0]
            entry = {"name": e["name"], "sched": e["t"], "start": round(start, 3)}
            event_log.append(entry)
            try:
                e["fn"]()
            except Exception as exc:  # noqa: BLE001
                entry["error"] = str(exc)
                log(f"!! {e['name']}: {exc}")
            entry["end"] = round(time.monotonic() - t0[0], 3)
            if entry["end"] - e["t"] > 0.5:
                log(f"note: {e['name']} sched {e['t']:.2f} start {start:.2f} end {entry['end']:.2f}")

        end_target = 105.05
        remain = end_target - (time.monotonic() - t0[0])
        if remain > 0:
            time.sleep(remain)
        page.screenshot(path=os.path.join(OUT, "last_frame.png"))
        t_record_end = time.monotonic() - t0[0]
        video = page.video
        context.close()
        video_path = video.path() if video else ""
        browser.close()

    meta = {
        "url": URL,
        "run": RUN,
        "viewport": [VIEW_W, VIEW_H],
        "zoom": ZOOM,
        "header_px": HEADER,
        "t_ctx": t_ctx,
        "timeline_start_wall": t_timeline,
        "preroll_wall": round(t_timeline - t_ctx, 3),
        "record_end_wall_offset": round(t_record_end, 3),
        "video_path": str(video_path),
        "events": event_log,
        "sim_delays": SIM_DELAYS,
        "check_text": CHECK_TEXT,
        "report": {"target": REPORT_TARGET, "summary": REPORT_SUMMARY, "indicators": REPORT_INDICATORS},
    }
    with open(os.path.join(OUT, "events.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=1)
    print("video:", video_path)
    print("record end:", round(t_record_end, 2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
